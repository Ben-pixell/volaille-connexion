import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import type { Tables } from '@/integrations/supabase/types';

type Organization = Tables<'organizations'>;

interface OrganizationWithReviewStatus extends Organization {
  canReview: boolean;
}

export const usePublicOrganizations = () => {
  const [organizations, setOrganizations] = useState<OrganizationWithReviewStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const fetchPublicOrganizations = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('organizations')
        .select('*')
        .eq('status', 'active')
        .order('name');

      if (error) throw error;

      if (user && data) {
        // Pour chaque organisation, vérifier si l'utilisateur peut l'évaluer
        const orgsWithReviewStatus = await Promise.all(
          data.map(async (org) => {
            const { data: canReviewData, error: canReviewError } = await supabase
              .rpc('can_user_review_organization', {
                user_id_param: user.id,
                org_id_param: org.id
              });

            if (canReviewError) {
              console.error('Error checking review permission:', canReviewError);
              return { ...org, canReview: false };
            }

            return { ...org, canReview: canReviewData || false };
          })
        );

        setOrganizations(orgsWithReviewStatus);
      } else if (data) {
        // Si l'utilisateur n'est pas connecté, marquer toutes les organisations comme non évaluables
        setOrganizations(data.map(org => ({ ...org, canReview: false })));
      }
    } catch (error) {
      console.error('Error fetching public organizations:', error);
      setOrganizations([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPublicOrganizations();
  }, [user]);

  return {
    organizations,
    loading,
    refetch: fetchPublicOrganizations
  };
};