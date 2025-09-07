import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { Tables } from '@/integrations/supabase/types';

interface SearchResult {
  organization: Tables<'organizations'>;
  profile: Tables<'profiles'>;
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
        .select('*')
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
              profile,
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
        .select(`
          *,
          organizations (*),
          profiles (*)
        `)
        .ilike('product_type', `%${productType}%`)
        .eq('availability', true);

      if (listingsError) throw listingsError;

      // Group by organization and profile
      const searchMap = new Map<string, SearchResult>();

      for (const listing of listings || []) {
        if (listing.organizations && listing.profiles) {
          const key = `${listing.organizations.id}-${listing.profiles.user_id}`;
          
          if (searchMap.has(key)) {
            searchMap.get(key)!.listingsCount += 1;
          } else {
            searchMap.set(key, {
              organization: listing.organizations,
              profile: listing.profiles,
              listingsCount: 1
            });
          }
        }
      }

      setResults(Array.from(searchMap.values()));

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