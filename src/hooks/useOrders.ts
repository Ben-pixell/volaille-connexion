import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from './useAuth';
import type { Tables } from '@/integrations/supabase/types';

interface Order extends Tables<'orders'> {
  listings?: {
    title: string;
    unit: string;
    profiles?: {
      full_name: string;
      farm_name?: string;
      phone: string;
    };
  };
  profiles?: Pick<Tables<'profiles'>, 'full_name' | 'phone'>;
}

export const useOrders = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [buyerOrders, setBuyerOrders] = useState<Order[]>([]);
  const [sellerOrders, setSellerOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchBuyerOrders = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          listings!inner (
            title,
            unit,
            profiles!inner (full_name, farm_name, phone)
          )
        `)
        .eq('buyer_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBuyerOrders(data as Order[] || []);
    } catch (error: any) {
      console.error('Error fetching buyer orders:', error);
    }
  };

  const fetchSellerOrders = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          listings!inner (title, unit, breeder_id),
          profiles!inner (full_name, phone)
        `)
        .eq('listings.breeder_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSellerOrders(data as any || []);
    } catch (error: any) {
      console.error('Error fetching seller orders:', error);
    }
  };

  const fetchAllOrders = async () => {
    setLoading(true);
    try {
      await Promise.all([fetchBuyerOrders(), fetchSellerOrders()]);
    } finally {
      setLoading(false);
    }
  };

  const createOrder = async (orderData: {
    listing_id: string;
    quantity: number;
    unit_price: number;
    organization_id?: string;
    shipping_address?: any;
    notes?: string;
  }) => {
    if (!user) return { error: 'No user logged in' };

    try {
      const total_amount = orderData.quantity * orderData.unit_price;
      
      const { data, error } = await supabase
        .from('orders')
        .insert([{
          ...orderData,
          buyer_id: user.id,
          total_amount,
          status: 'pending'
        }])
        .select()
        .single();

      if (error) throw error;

      await fetchAllOrders();
      
      toast({
        title: "Commande créée",
        description: "Votre commande a été envoyée à l'éleveur"
      });

      return { data, error: null };
    } catch (error: any) {
      toast({
        title: "Erreur commande",
        description: error.message,
        variant: "destructive"
      });
      return { data: null, error };
    }
  };

  const updateOrderStatus = async (id: string, status: Order['status']) => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .update({ status })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      await fetchAllOrders();
      
      toast({
        title: "Statut mis à jour",
        description: `Commande marquée comme ${status}`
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

  const cancelOrder = async (id: string) => {
    return updateOrderStatus(id, 'cancelled');
  };

  const confirmOrder = async (id: string) => {
    return updateOrderStatus(id, 'confirmed');
  };

  useEffect(() => {
    if (user) {
      fetchAllOrders();
    }
  }, [user]);

  return {
    buyerOrders,
    sellerOrders,
    loading,
    fetchAllOrders,
    createOrder,
    updateOrderStatus,
    cancelOrder,
    confirmOrder
  };
};