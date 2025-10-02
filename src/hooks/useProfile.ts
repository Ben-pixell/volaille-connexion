import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from './useAuth';
import type { Tables } from '@/integrations/supabase/types';
import { z } from 'zod';

type Profile = Tables<'profiles'>;

// Validation schema for profile updates
const profileUpdateSchema = z.object({
  username: z.string()
    .min(3, 'Le nom d\'utilisateur doit contenir au moins 3 caractères')
    .max(50, 'Le nom d\'utilisateur ne peut pas dépasser 50 caractères')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Le nom d\'utilisateur ne peut contenir que des lettres, chiffres, tirets et underscores')
    .optional(),
  full_name: z.string()
    .min(2, 'Le nom complet doit contenir au moins 2 caractères')
    .max(100, 'Le nom complet ne peut pas dépasser 100 caractères')
    .optional(),
  city: z.string()
    .min(2, 'La ville doit contenir au moins 2 caractères')
    .max(100, 'La ville ne peut pas dépasser 100 caractères')
    .optional(),
  whatsapp_phone: z.string()
    .regex(/^\+?[0-9]{8,15}$/, 'Numéro de téléphone invalide')
    .optional()
    .or(z.literal('')),
  avatar_url: z.string()
    .url('URL d\'avatar invalide')
    .optional()
    .or(z.literal('')),
}).partial();

export const useProfile = () => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchProfile = async () => {
    if (!user) {
      setProfile(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) {
        console.error('Error fetching profile:', error);
        return;
      }

      setProfile(data);
    } catch (error: any) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!user) return { error: 'No user logged in' };

    try {
      // Validate input using zod schema
      const validationResult = profileUpdateSchema.safeParse(updates);
      
      if (!validationResult.success) {
        const firstError = validationResult.error.errors[0];
        toast({
          title: "Données invalides",
          description: firstError.message,
          variant: "destructive"
        });
        return { data: null, error: firstError.message };
      }

      // Sanitize inputs (trim strings)
      const sanitizedUpdates = Object.entries(validationResult.data).reduce((acc, [key, value]) => {
        if (typeof value === 'string') {
          acc[key] = value.trim();
        } else {
          acc[key] = value;
        }
        return acc;
      }, {} as any);

      const { data, error } = await supabase
        .from('profiles')
        .update(sanitizedUpdates)
        .eq('user_id', user.id)
        .select()
        .single();

      if (error) throw error;

      setProfile(data);
      
      // Audit trail for profile updates
      const { error: auditError } = await supabase.rpc('create_audit_log', {
        p_user_id: user.id,
        p_action_type: 'profile_updated',
        p_table_name: 'profiles',
        p_record_id: data.id,
        p_severity: 'info',
        p_new_values: sanitizedUpdates
      });
      if (auditError) console.error('Audit log error:', auditError);

      toast({
        title: "Profil mis à jour",
        description: "Vos informations ont été sauvegardées"
      });

      return { data, error: null };
    } catch (error: any) {
      console.error('Profile update error:', error);
      toast({
        title: "Erreur de mise à jour",
        description: error.message,
        variant: "destructive"
      });
      return { data: null, error };
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [user]);

  return {
    profile,
    loading,
    fetchProfile,
    updateProfile
  };
};