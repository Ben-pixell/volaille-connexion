import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { Tables } from '@/integrations/supabase/types';

interface PublicProfile {
  user_id: string;
  username: string;
  avatar_url: string | null;
}

interface SearchResult {
  organization: Tables<'organizations'>;
  profile: PublicProfile;
  listingsCount: number;
}

export const useSearch = () => {
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const searchByCity = async (city: string) => {
    if (!city.trim()) {
      setResults([]);
      return;
    }

    try {
      setLoading(true);

      // Search for profiles in the specified city
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, username, avatar_url')
        .ilike('city', `%${city}%`);

      if (profilesError) throw profilesError;

      if (!profiles || profiles.length === 0) {
        setResults([]);
        return;
      }

      // For each profile, get their organizations and listing counts
      const searchResults: SearchResult[] = [];

      for (const profile of profiles) {
        // Get organizations for this user
        const { data: orgMembers, error: orgError } = await supabase
          .from('organization_members')
          .select(`
            organizations (*)
          `)
          .eq('user_id', profile.user_id);

        if (orgError) continue;

        for (const member of orgMembers || []) {
          if (member.organizations) {
            // Get listings count for this organization
            const { count, error: countError } = await supabase
              .from('listings')
              .select('*', { count: 'exact', head: true })
              .eq('organization_id', member.organizations.id)
              .eq('availability', true);

            if (countError) continue;

            searchResults.push({
              organization: member.organizations,
              profile: profile as PublicProfile,
              listingsCount: count || 0
            });
          }
        }
      }

      setResults(searchResults);

    } catch (error: any) {
      console.error('Error searching:', error);
      toast({
        title: "Erreur de recherche",
        description: "Impossible d'effectuer la recherche",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const searchByProductType = async (productType: string) => {
    if (!productType.trim()) {
      setResults([]);
      return;
    }

    try {
      setLoading(true);

      // Search for listings with the specified product type
      const { data: listings, error: listingsError } = await supabase
        .from('listings')
        .select('*')
        .ilike('product_type', `%${productType}%`)
        .eq('availability', true);

      if (listingsError) throw listingsError;

      // Group by organization
      const orgMap = new Map<string, SearchResult>();

      for (const listing of listings || []) {
        // Get organization info
        const { data: org, error: orgError } = await supabase
          .from('organizations')
          .select('*')
          .eq('id', listing.organization_id)
          .single();

        if (orgError) continue;

        // Get profile info for the organization creator
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('user_id, username, avatar_url')
          .eq('user_id', org.created_by)
          .single();

        if (profileError) continue;

        const key = org.id;
        
        if (orgMap.has(key)) {
          orgMap.get(key)!.listingsCount += 1;
        } else {
          orgMap.set(key, {
            organization: org,
            profile: profile as PublicProfile,
            listingsCount: 1
          });
        }
      }

      setResults(Array.from(orgMap.values()));

    } catch (error: any) {
      console.error('Error searching:', error);
      toast({
        title: "Erreur de recherche",
        description: "Impossible d'effectuer la recherche",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const clearResults = () => {
    setResults([]);
  };

  return {
    results,
    loading,
    searchByCity,
    searchByProductType,
    clearResults
  };
};