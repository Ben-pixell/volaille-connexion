import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useToast } from '@/hooks/use-toast';

type AppRole = 'eleveur' | 'acheteur' | 'admin';

export const useUserRoles = () => {
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchUserRoles = async () => {
    if (!user) {
      setRoles([]);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id);

      if (error) throw error;
      
      setRoles(data?.map(r => r.role as AppRole) || []);
    } catch (error: any) {
      console.error('Error fetching user roles:', error);
    } finally {
      setLoading(false);
    }
  };

  const hasRole = (role: AppRole): boolean => {
    return roles.includes(role);
  };

  const isBreeder = (): boolean => {
    return hasRole('eleveur');
  };

  const isBuyer = (): boolean => {
    return hasRole('acheteur');
  };

  const isAdmin = (): boolean => {
    return hasRole('admin');
  };

  const promoteToBreeder = async (userEmail: string) => {
    if (!isAdmin()) {
      toast({
        title: "Accès refusé",
        description: "Seuls les administrateurs peuvent promouvoir des utilisateurs",
        variant: "destructive"
      });
      return { error: 'Insufficient permissions' };
    }

    try {
      const { data, error } = await supabase.rpc('promote_to_breeder', {
        user_email: userEmail
      });

      if (error) throw error;

      const response = data as { success: boolean; message?: string; error?: string };

      if (response.success) {
        toast({
          title: "Succès",
          description: response.message || 'Utilisateur promu avec succès'
        });
      } else {
        toast({
          title: "Erreur",
          description: response.error || 'Une erreur est survenue',
          variant: "destructive"
        });
      }

      return { data: response, error: null };
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive"  
      });
      return { data: null, error };
    }
  };

  useEffect(() => {
    if (user) {
      fetchUserRoles();
    } else {
      setRoles([]);
      setLoading(false);
    }
  }, [user]);

  return {
    roles,
    loading,
    hasRole,
    isBreeder,
    isBuyer,
    isAdmin,
    promoteToBreeder,
    refetch: fetchUserRoles
  };
};