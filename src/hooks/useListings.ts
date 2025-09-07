import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from './useAuth';
import type { Tables } from '@/integrations/supabase/types';

interface Listing extends Tables<'listings'> {
  poultry_types?: Pick<Tables<'poultry_types'>, 'name' | 'description'>;
  regions?: Pick<Tables<'regions'>, 'name'>;
  profiles?: Pick<Tables<'profiles'>, 'full_name' | 'farm_name' | 'phone'>;
}

export const useListings = () => {
  const [listings, setListings] = useState<Listing[]>([]);
  const [userListings, setUserListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchListings = async (filters?: {
    poultryType?: string;
    region?: string;
    organizationId?: string;
  }) => {
    try {
      setLoading(true);
      let query = supabase
        .from('listings')
        .select(`
          *,
          poultry_types (name, description),
          regions (name),
          profiles (full_name, farm_name, phone)
        `)
        .eq('is_active', true)
        .eq('status', 'available');

      if (filters?.poultryType) {
        query = query.eq('poultry_type_id', filters.poultryType);
      }
      if (filters?.region) {
        query = query.eq('region_id', filters.region);
      }
      if (filters?.organizationId) {
        query = query.eq('organization_id', filters.organizationId);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;
      setListings(data as Listing[] || []);
    } catch (error: any) {
      console.error('Error fetching listings:', error);
      toast({
        title: "Erreur annonces",
        description: "Impossible de charger les annonces",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchUserListings = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('listings')
        .select(`
          *,
          poultry_types (name, description),
          regions (name)
        `)
        .eq('breeder_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUserListings(data as Listing[] || []);
    } catch (error: any) {
      console.error('Error fetching user listings:', error);
    }
  };

  const createListing = async (listingData: {
    poultry_type_id: string;
    region_id: string;
    title: string;
    description?: string;
    quantity: number;
    price_per_unit: number;
    unit: string;
    age_weeks?: number;
    weight_kg?: number;
    available_from: string;
    organization_id?: string;
    images?: string[];
  }) => {
    if (!user) return { error: 'No user logged in' };

    try {
      const { data, error } = await supabase
        .from('listings')
        .insert([{
          ...listingData,
          breeder_id: user.id,
          status: 'available'
        }])
        .select()
        .single();

      if (error) throw error;

      await fetchUserListings();
      await fetchListings();
      
      toast({
        title: "Annonce créée",
        description: "Votre annonce a été publiée avec succès"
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

  const updateListing = async (id: string, updates: Partial<Listing>) => {
    try {
      const { data, error } = await supabase
        .from('listings')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      await fetchUserListings();
      await fetchListings();
      
      toast({
        title: "Annonce mise à jour",
        description: "Les modifications ont été sauvegardées"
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

  const deleteListing = async (id: string) => {
    try {
      const { error } = await supabase
        .from('listings')
        .update({ is_active: false })
        .eq('id', id);

      if (error) throw error;

      await fetchUserListings();
      await fetchListings();
      
      toast({
        title: "Annonce supprimée",
        description: "L'annonce a été désactivée"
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
    fetchListings();
    if (user) {
      fetchUserListings();
    }
  }, [user]);

  return {
    listings,
    userListings,
    loading,
    fetchListings,
    fetchUserListings,
    createListing,
    updateListing,
    deleteListing
  };
};