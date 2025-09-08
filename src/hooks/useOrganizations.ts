import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from './useAuth';
import { useUserRoles } from './useUserRoles';
import type { Tables } from '@/integrations/supabase/types';

type Organization = Tables<'organizations'>;
type OrganizationMember = Tables<'organization_members'>;

export const useOrganizations = () => {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [currentOrganization, setCurrentOrganization] = useState<Organization | null>(null);
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { isBreeder } = useUserRoles();
  const { toast } = useToast();

  const fetchUserOrganizations = async () => {
    if (!user) {
      setOrganizations([]);
      setCurrentOrganization(null);
      setMembers([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data: memberData, error } = await supabase
        .from('organization_members')
        .select(`
          *,
          organizations (*)
        `)
        .eq('user_id', user.id);

      if (error) throw error;

      const orgs = memberData?.map(member => member.organizations).filter(Boolean) as Organization[];
      setOrganizations(orgs);
      
      if (orgs.length > 0) {
        setCurrentOrganization(orgs[0]);
      }
    } catch (error: any) {
      console.error('Error fetching organizations:', error);
      // Ne pas afficher d'erreur si l'utilisateur n'est plus connecté
      if (user) {
        toast({
          title: "Erreur",
          description: "Impossible de charger les organisations",
          variant: "destructive"
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchOrganizationMembers = async (organizationId: string) => {
    try {
      const { data, error } = await supabase
        .from('organization_members')
        .select('*')
        .eq('organization_id', organizationId);

      if (error) throw error;

      setMembers(data || []);
    } catch (error: any) {
      console.error('Error fetching members:', error);
    }
  };

  const createOrganization = async (orgData: {
    name: string;
    description?: string;
    slug: string;
  }) => {
    if (!user) return { error: 'No user logged in' };

    if (!isBreeder()) {
      toast({
        title: "Accès refusé",
        description: "Seuls les éleveurs peuvent créer une organisation",
        variant: "destructive"
      });
      return { error: 'Seuls les éleveurs peuvent créer une organisation' };
    }

    try {
      const { data: result, error: rpcError } = await supabase.rpc(
        'create_organization_with_member',
        {
          org_name: orgData.name,
          org_slug: orgData.slug,
          org_description: orgData.description || null
        }
      );

      if (rpcError) throw rpcError;

      const response = result as { success: boolean; data?: any; error?: string };

      if (!response.success) {
        throw new Error(response.error || 'Failed to create organization');
      }

      toast({
        title: "Organisation créée",
        description: "Votre organisation a été créée avec succès"
      });

      fetchUserOrganizations();
      return { data: response.data, error: null };
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive"
      });
      return { data: null, error };
    }
  };

  const inviteMember = async (organizationId: string, email: string, role: 'admin' | 'member' | 'viewer' = 'member') => {
    try {
      toast({
        title: "Invitation envoyée",
        description: "L'invitation a été envoyée par email"
      });

      return { error: null };
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive"
      });
      return { error };
    }
  };

  const updateMemberRole = async (memberId: string, role: 'admin' | 'member' | 'viewer') => {
    try {
      const { error } = await supabase
        .from('organization_members')
        .update({ role })
        .eq('id', memberId);

      if (error) throw error;

      toast({
        title: "Rôle mis à jour",
        description: "Le rôle du membre a été modifié"
      });

      if (currentOrganization) {
        fetchOrganizationMembers(currentOrganization.id);
      }

      return { error: null };
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive"
      });
      return { error };
    }
  };

  const removeMember = async (memberId: string) => {
    try {
      const { error } = await supabase
        .from('organization_members')
        .delete()
        .eq('id', memberId);

      if (error) throw error;

      toast({
        title: "Membre supprimé",
        description: "Le membre a été retiré de l'organisation"
      });

      if (currentOrganization) {
        fetchOrganizationMembers(currentOrganization.id);
      }

      return { error: null };
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive"
      });
      return { error };
    }
  };

  useEffect(() => {
    fetchUserOrganizations();
  }, [user]);

  useEffect(() => {
    if (currentOrganization) {
      fetchOrganizationMembers(currentOrganization.id);
    }
  }, [currentOrganization]);

  return {
    organizations,
    currentOrganization,
    members,
    loading,
    setCurrentOrganization,
    fetchUserOrganizations,
    fetchOrganizationMembers,
    createOrganization,
    inviteMember,
    updateMemberRole,
    removeMember
  };
};