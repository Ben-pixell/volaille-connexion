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

    setLoading(true);
    try {
      // Get all listings first
      const { data: listings, error: listingsError } = await supabase
        .from('listings')
        .select('*')
        .eq('availability', true);

      if (listingsError) throw listingsError;

      // Group by organization and filter by breeder city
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
        const { data: profileData, error: profileError } = await supabase
          .rpc('get_user_minimal_info')
          .eq('user_id', org.created_by)
          .single();

        if (profileError) continue;

        // Get full profile to access city information
        const { data: fullProfile, error: fullProfileError } = await supabase
          .from('profiles')
          .select('city')
          .eq('user_id', org.created_by)
          .single();

        if (fullProfileError) continue;

        // Filter by city (case insensitive)
        if (!fullProfile.city || !fullProfile.city.toLowerCase().includes(city.toLowerCase())) {
          continue;
        }

        const profile = profileData as PublicProfile;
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
      console.error('Error searching by city:', error);
      toast({
        title: "Erreur de recherche",
        description: "Impossible d'effectuer la recherche par ville",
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

        // Get profile info for the organization creator using secure function
        const { data: profileData, error: profileError } = await supabase
          .rpc('get_user_minimal_info')
          .eq('user_id', org.created_by)
          .single();

        if (profileError) continue;

        const profile = profileData as PublicProfile;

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