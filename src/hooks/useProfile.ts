import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from './useAuth';
import type { Tables } from '@/integrations/supabase/types';

type Profile = Tables<'profiles'>;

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
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      setProfile(data);
    } catch (error: any) {
      console.error('Error fetching profile:', error);
      // Ne pas afficher d'erreur si l'utilisateur n'est plus connecté
      if (user) {
        toast({
          title: "Erreur de profil",
          description: "Impossible de charger le profil",
          variant: "destructive"
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!user) return { error: 'No user logged in' };

    try {
      // Synchronisation automatique : le nom d'utilisateur suit toujours le nom complet
      const syncedUpdates = { ...updates };
      
      // Si full_name est fourni et non vide, synchroniser username
      if (updates.full_name && updates.full_name.trim() !== '') {
        syncedUpdates.username = updates.full_name.trim();
      }
      // Si full_name est vidé, utiliser le profil actuel ou un fallback
      else if (updates.full_name === '' && profile?.full_name) {
        syncedUpdates.username = profile.full_name;
      }

      const { data, error } = await supabase
        .from('profiles')
        .update(syncedUpdates)
        .eq('user_id', user.id)
        .select()
        .single();

      if (error) throw error;

      setProfile(data);
      toast({
        title: "Profil mis à jour",
        description: "Vos informations ont été sauvegardées"
      });

      return { data, error: null };
    } catch (error: any) {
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