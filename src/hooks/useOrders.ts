import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from './useAuth';
import { useBilling } from './useBilling';
import type { Tables } from '@/integrations/supabase/types';

type Order = Tables<'orders'>;

export const useOrders = () => {
  const [buyerOrders, setBuyerOrders] = useState<Order[]>([]);
  const [sellerOrders, setSellerOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewRequestModal, setReviewRequestModal] = useState<{
    isOpen: boolean;
    orderId: string;
    organizationId: string;
    organizationName: string;
  }>({
    isOpen: false,
    orderId: '',
    organizationId: '',
    organizationName: ''
  });
  const { user } = useAuth();
  const { toast } = useToast();
  const { canCreateOrders } = useBilling();

  const fetchBuyerOrders = async () => {
    if (!user) {
      console.log('No user in fetchBuyerOrders');
      return;
    }

    try {
      console.log('Fetching buyer orders for user:', user.id);
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('buyer_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error in buyer orders query:', error);
        throw error;
      }

      console.log('Buyer orders fetched:', data);
      setBuyerOrders(data || []);
    } catch (error: any) {
      console.error('Error fetching buyer orders:', error);
      toast({
        title: "Erreur",
        description: "Impossible de récupérer vos commandes",
        variant: "destructive"
      });
    }
  };

  const fetchSellerOrders = async () => {
    if (!user) return;

    try {
      // Get user's organizations first
      const { data: orgMembers, error: orgError } = await supabase
        .from('organization_members')
        .select('organization_id')
        .eq('user_id', user.id);

      if (orgError) throw orgError;

      if (!orgMembers || orgMembers.length === 0) {
        setSellerOrders([]);
        return;
      }

      const orgIds = orgMembers.map(m => m.organization_id);

      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .in('seller_organization_id', orgIds)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setSellerOrders(data || []);
    } catch (error: any) {
      console.error('Error fetching seller orders:', error);
    }
  };

  const fetchAllOrders = async () => {
    setLoading(true);
    await Promise.all([
      fetchBuyerOrders(),
      fetchSellerOrders()
    ]);
    setLoading(false);
  };

  const createOrder = async (orderData: {
    inquiry_id?: string;
    listing_id?: string;
    seller_organization_id: string;
    total_amount: number;
    quantity?: number;
    unit_price?: number;
    delivery_address?: string;
    notes?: string;
  }) => {
    if (!user) return { error: 'No user logged in' };

    // Check if user can create more orders
    const limitCheck = await canCreateOrders();
    
    // Handle different scenarios
    if (!limitCheck.canCreate && !limitCheck.isGracePeriod) {
      // Show suggestions if available
      if (limitCheck.suggestedActions) {
        toast({
          title: "❌ Limite de commandes atteinte",
          description: `${limitCheck.reason}\n\n💡 Suggestions :\n• ${limitCheck.suggestedActions.join('\n• ')}`,
          variant: "destructive",
          duration: 10000
        });
      } else {
        toast({
          title: "❌ Limite de commandes atteinte",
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

    // Show limited mode info
    if (limitCheck.isLimitedMode) {
      toast({
        title: "ℹ️ Mode limité",
        description: `${limitCheck.reason}\n\n💡 ${limitCheck.suggestedActions?.[0] || 'Souscrivez pour plus de fonctionnalités'}`,
        variant: "default",
        duration: 6000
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
      // Préparer les données pour Supabase en filtrant les propriétés non reconnues
      const supabaseData = {
        buyer_id: user.id,
        seller_organization_id: orderData.seller_organization_id,
        total_amount: orderData.total_amount,
        ...(orderData.inquiry_id && { inquiry_id: orderData.inquiry_id }),
        ...(orderData.listing_id && { listing_id: orderData.listing_id }),
        ...(orderData.quantity && { quantity: orderData.quantity }),
        ...(orderData.unit_price && { unit_price: orderData.unit_price }),
        ...(orderData.delivery_address && { delivery_address: orderData.delivery_address }),
        ...(orderData.notes && { notes: orderData.notes })
      };

      const { data, error } = await supabase
        .from('orders')
        .insert(supabaseData)
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Commande créée",
        description: "Votre commande a été enregistrée"
      });

      fetchAllOrders();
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

  const updateOrderStatus = async (id: string, status: 'pending' | 'accepted' | 'delivered' | 'received' | 'cancelled') => {
    try {
      // Utiliser la fonction RPC sécurisée avec validations
      const { data, error } = await supabase.rpc('update_order_status', {
        order_id: id,
        new_status: status
      });

      if (error) throw error;

      // Vérifier si l'opération a réussi
      if (data && typeof data === 'object' && 'success' in data) {
        const result = data as { success: boolean; error?: string; message?: string };
        if (!result.success) {
          throw new Error(result.error || 'Échec de la mise à jour');
        }
      }

      // Si c'est une confirmation de réception, récupérer les infos pour la modal d'avis
      if (status === 'received') {
        try {
          const { data: allOrders } = await supabase.rpc('get_orders_detailed');
          const orderData = allOrders?.find(order => order.id === id);

          if (orderData) {
            setReviewRequestModal({
              isOpen: true,
              orderId: id,
              organizationId: orderData.seller_organization_id,
              organizationName: orderData.seller_name
            });
          }
        } catch (error) {
          console.error('Error fetching order details:', error);
        }
      }

      toast({
        title: "Commande mise à jour",
        description: `Statut changé avec succès`
      });

      fetchAllOrders();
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

  const cancelOrder = (id: string) => updateOrderStatus(id, 'cancelled');
  const confirmOrder = (id: string) => updateOrderStatus(id, 'accepted');

  useEffect(() => {
    if (user) {
      console.log('User changed, fetching orders for user:', user.id);
      fetchAllOrders();
    } else {
      console.log('No user, clearing orders');
      setBuyerOrders([]);
      setSellerOrders([]);
    }
  }, [user]);

  const closeReviewRequestModal = () => {
    setReviewRequestModal(prev => ({ ...prev, isOpen: false }));
  };

  return {
    buyerOrders,
    sellerOrders,
    loading,
    reviewRequestModal,
    closeReviewRequestModal,
    fetchAllOrders,
    createOrder,
    updateOrderStatus,
    cancelOrder,
    confirmOrder
  };
};