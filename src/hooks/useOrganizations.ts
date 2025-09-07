import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from './useAuth';
import type { Tables } from '@/integrations/supabase/types';

type Organization = Tables<'organizations'>;

interface OrganizationMember extends Tables<'organization_members'> {
  profiles?: Pick<Tables<'profiles'>, 'full_name' | 'phone'>;
}

export const useOrganizations = () => {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [userOrganization, setUserOrganization] = useState<Organization | null>(null);
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchUserOrganizations = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      // Fetch organizations user is member of
      const { data: memberData, error: memberError } = await supabase
        .from('organization_members')
        .select(`
          *,
          organizations!inner (*)
        `)
        .eq('user_id', user.id);

      if (memberError) throw memberError;

      const orgs = memberData?.map(m => (m as any).organizations).filter(Boolean) || [];
      setOrganizations(orgs);

      // Set user's primary organization (first one they own or are member of)
      const ownedOrg = orgs.find(org => org.owner_id === user.id);
      setUserOrganization(ownedOrg || orgs[0] || null);
    } catch (error: any) {
      console.error('Error fetching organizations:', error);
      toast({
        title: "Erreur organisations",
        description: "Impossible de charger les organisations",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchOrganizationMembers = async (organizationId: string) => {
    try {
      const { data, error } = await supabase
        .from('organization_members')
        .select(`
          *,
          profiles!inner (full_name, phone)
        `)
        .eq('organization_id', organizationId);

      if (error) throw error;
      setMembers(data as any || []);
    } catch (error: any) {
      console.error('Error fetching members:', error);
      toast({
        title: "Erreur membres",
        description: "Impossible de charger les membres",
        variant: "destructive"
      });
    }
  };

  const createOrganization = async (orgData: {
    name: string;
    description?: string;
    slug: string;
  }) => {
    if (!user) return { error: 'No user logged in' };

    try {
      const { data, error } = await supabase
        .from('organizations')
        .insert([{
          ...orgData,
          owner_id: user.id
        }])
        .select()
        .single();

      if (error) throw error;

      // Add owner to members
      await supabase
        .from('organization_members')
        .insert([{
          organization_id: data.id,
          user_id: user.id,
          role: 'owner'
        }]);

      await fetchUserOrganizations();
      
      toast({
        title: "Organisation créée",
        description: `${orgData.name} a été créée avec succès`
      });

      return { data, error: null };
    } catch (error: any) {
      toast({
        title: "Erreur création",
        description: error.message,
        variant: "destructive"
      });
      return { data: null, error };
    }
  };

  const inviteMember = async (organizationId: string, email: string, role: 'admin' | 'member' | 'viewer' = 'member') => {
    try {
      // First get user by email
      const { data: userData, error: userError } = await supabase
        .from('profiles')
        .select('id')
        .ilike('full_name', `%${email}%`)
        .single();

      if (userError) throw new Error('Utilisateur non trouvé');

      const { data, error } = await supabase
        .from('organization_members')
        .insert([{
          organization_id: organizationId,
          user_id: userData.id,
          role: role,
          invited_by: user?.id
        }])
        .select()
        .single();

      if (error) throw error;

      await fetchOrganizationMembers(organizationId);
      
      toast({
        title: "Membre invité",
        description: "Le membre a été ajouté à l'organisation"
      });

      return { data, error: null };
    } catch (error: any) {
      toast({
        title: "Erreur invitation",
        description: error.message,
        variant: "destructive"
      });
      return { data: null, error };
    }
  };

  const updateMemberRole = async (memberId: string, role: 'admin' | 'member' | 'viewer') => {
    try {
      const { data, error } = await supabase
        .from('organization_members')
        .update({ role })
        .eq('id', memberId)
        .select()
        .single();

      if (error) throw error;

      setMembers(prev => 
        prev.map(m => m.id === memberId ? { ...m, role } : m)
      );

      toast({
        title: "Rôle mis à jour",
        description: "Le rôle du membre a été modifié"
      });

      return { data, error: null };
    } catch (error: any) {
      toast({
        title: "Erreur mise à jour",
        description: error.message,
        variant: "destructive"
      });
      return { data: null, error };
    }
  };

  const removeMember = async (memberId: string) => {
    try {
      const { error } = await supabase
        .from('organization_members')
        .delete()
        .eq('id', memberId);

      if (error) throw error;

      setMembers(prev => prev.filter(m => m.id !== memberId));
      
      toast({
        title: "Membre supprimé",
        description: "Le membre a été retiré de l'organisation"
      });
    } catch (error: any) {
      toast({
        title: "Erreur suppression",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  useEffect(() => {
    if (user) {
      fetchUserOrganizations();
    }
  }, [user]);

  return {
    organizations,
    userOrganization,
    members,
    loading,
    fetchUserOrganizations,
    fetchOrganizationMembers,
    createOrganization,
    inviteMember,
    updateMemberRole,
    removeMember
  };
};