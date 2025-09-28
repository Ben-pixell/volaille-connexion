import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from './useAuth';
import { useBilling } from './useBilling';
import { useStockRealtime } from './useStockRealtime';
import type { Tables } from '@/integrations/supabase/types';

type Listing = Tables<'listings'>;

export const useListings = () => {
  const [listings, setListings] = useState<Listing[]>([]);
  const [userListings, setUserListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();
  const { canCreateListings } = useBilling();
  const { subscribeToStockUpdates } = useStockRealtime();

  // Subscribe to real-time stock updates
  useEffect(() => {
    const unsubscribe = subscribeToStockUpdates((event) => {
      if (event.type === 'stock_changed') {
        // Update listings in real-time
        setListings(prevListings => 
          prevListings.map(listing => 
            listing.id === event.listing.id 
              ? { ...listing, stock_available: event.listing.stock_available }
              : listing
          )
        );
        
        setUserListings(prevListings => 
          prevListings.map(listing => 
            listing.id === event.listing.id 
              ? { ...listing, stock_available: event.listing.stock_available }
              : listing
          )
        );
      }
    });

    return unsubscribe;
  }, [subscribeToStockUpdates]);

  const fetchListings = async (filters?: { 
    city?: string; 
    product_type?: string; 
    organization_id?: string; 
  }) => {
    try {
      setLoading(true);
      console.log('Fetching listings with filters:', filters);
      
      let query = supabase
        .from('listings')
        .select('*')
        .eq('availability', true)
        .order('created_at', { ascending: false });

      if (filters?.organization_id) {
        query = query.eq('organization_id', filters.organization_id);
      }

      if (filters?.product_type) {
        query = query.ilike('product_type', `%${filters.product_type}%`);
      }

      const { data, error } = await query;
      
      console.log('Listings query result:', { data, error, count: data?.length });

      if (error) {
        console.error('Listings query error:', error);
        // If it's a network error in development, try to continue with cached data
        if (error.message?.includes('Failed to fetch')) {
          console.warn('Network error detected, continuing with existing data');
          return;
        }
        throw error;
      }

      setListings(data || []);
      
      if (data && data.length > 0) {
        console.log('Successfully loaded', data.length, 'listings');
      } else {
        console.warn('No listings found or empty result');
      }
    } catch (error: any) {
      console.error('Error fetching listings:', error);
      
      // Don't clear listings if it's just a network error (keep existing data)
      if (!error.message?.includes('Failed to fetch')) {
        setListings([]);
      }
      
      // Only show toast for non-network errors
      if (!error.message?.includes('Failed to fetch')) {
        toast({
          title: "Erreur",
          description: `Impossible de charger les annonces: ${error.message}`,
          variant: "destructive"
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchUserListings = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('listings')
        .select('*')
        .eq('created_by', user.id);

      if (error) throw error;

      setUserListings(data || []);
    } catch (error: any) {
      console.error('Error fetching user listings:', error);
    }
  };

  const createListing = async (listingData: {
    organization_id: string;
    title: string;
    description: string;
    product_type: string;
    quantity: number;
    price: number;
    unit: string;
    stock_initial: number;
    sale_date?: string;
    images?: string[];
  }) => {
    if (!user) return { error: 'No user logged in' };

    // Check if organization is still active
    try {
      const { data: orgData, error: orgError } = await supabase
        .from('organizations')
        .select('status, name')
        .eq('id', listingData.organization_id)
        .maybeSingle();

      if (orgError) throw orgError;

      if (!orgData) {
        toast({
          title: "❌ Organisation introuvable",
          description: "L'organisation sélectionnée n'existe plus",
          variant: "destructive"
        });
        return { error: 'Organization not found' };
      }

      if (orgData.status !== 'active') {
        let message = '';
        switch (orgData.status) {
          case 'suspended':
            message = `Votre organisation "${orgData.name}" est actuellement suspendue. Vous ne pouvez pas créer de nouvelles annonces.`;
            break;
          case 'pending':
            message = `Votre organisation "${orgData.name}" est en attente d'approbation. Vous ne pouvez pas encore créer d'annonces.`;
            break;
          default:
            message = `Votre organisation "${orgData.name}" n'est pas active. Contact l'administration pour plus d'informations.`;
        }
        
        toast({
          title: "❌ Organisation non active",
          description: message,
          variant: "destructive",
          duration: 8000
        });
        return { error: 'Organization not active' };
      }
    } catch (error: any) {
      console.error('Error checking organization status:', error);
      toast({
        title: "❌ Erreur de vérification",
        description: "Impossible de vérifier le statut de votre organisation",
        variant: "destructive"
      });
      return { error: 'Failed to check organization status' };
    }

    // Check if user can create more listings
    const limitCheck = await canCreateListings();
    
    // Handle different scenarios
    if (!limitCheck.canCreate && !limitCheck.isGracePeriod) {
      // Show suggestions if available
      if (limitCheck.suggestedActions) {
        toast({
          title: "❌ Limite atteinte",
          description: `${limitCheck.reason}\n\n💡 Suggestions :\n• ${limitCheck.suggestedActions.join('\n• ')}`,
          variant: "destructive",
          duration: 10000
        });
      } else {
        toast({
          title: "❌ Limite atteinte",
          description: limitCheck.reason,
          variant: "destructive"
        });
      }
      return { error: limitCheck.reason };
    }

    // Show grace period warning
    if (limitCheck.isGracePeriod) {
      toast({
        title: "⚠️ Période de grâce",
        description: `${limitCheck.reason}\n\n💡 ${limitCheck.suggestedActions?.[0] || 'Souscrivez rapidement à un plan'}`,
        variant: "destructive",
        duration: 8000
      });
    }

    // Show warning if near limit
    if (limitCheck.isNearLimit && limitCheck.warningMessage) {
      toast({
        title: "⚠️ Approche de la limite",
        description: `${limitCheck.warningMessage}\n\n💡 ${limitCheck.suggestedActions?.[0] || 'Considérez une mise à niveau'}`,
        variant: "default",
        duration: 6000
      });
    }

    try {
      console.log('Creating listing with data:', { ...listingData, created_by: user.id });
      
      const { data, error } = await supabase
        .from('listings')
        .insert({
          ...listingData,
          stock_available: listingData.stock_initial,
          created_by: user.id
        })
        .select()
        .single();

      console.log('Supabase response:', { data, error });

      if (error) {
        console.error('Supabase error details:', error);
        throw error;
      }

      toast({
        title: "Annonce créée",
        description: "Votre annonce a été publiée avec succès"
      });

      fetchUserListings();
      return { data, error: null };
    } catch (error: any) {
      console.error('Create listing error:', error);
      toast({
        title: "Erreur",
        description: error.message || 'Une erreur est survenue lors de la création',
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

      toast({
        title: "Annonce mise à jour",
        description: "Votre annonce a été modifiée"
      });

      fetchUserListings();
      return { data, error: null };
    } catch (error: any) {
      toast({
        title: "Erreur",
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
        .update({ availability: false })
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Annonce supprimée",
        description: "Votre annonce a été retirée"
      });

      fetchUserListings();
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