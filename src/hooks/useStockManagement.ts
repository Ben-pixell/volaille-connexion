import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface StockAction {
  action: 'correct' | 'increase' | 'decrease' | 'reset' | 'update_initial';
  listing_id: string;
  quantity?: number;
  reason?: string;
}

interface StockMovement {
  id: string;
  listing_id: string;
  movement_type: string;
  quantity_change: number;
  previous_quantity: number;
  new_quantity: number;
  reason: string | null;
  created_at: string;
  created_by: string | null;
  order_id: string | null;
}

export const useStockManagement = () => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const performStockAction = async (actionData: StockAction) => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase.functions.invoke('stock-management', {
        body: actionData
      });

      if (error) {
        throw new Error(error.message);
      }

      if (!data.success) {
        throw new Error(data.error || 'Action failed');
      }

      toast({
        title: 'Action réussie',
        description: data.message,
      });

      return data;
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: error.message || 'Impossible d\'effectuer l\'action',
        variant: 'destructive'
      });
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const correctStock = async (listing_id: string, reason?: string) => {
    return performStockAction({
      action: 'correct',
      listing_id,
      reason
    });
  };

  const increaseStock = async (listing_id: string, quantity: number, reason?: string) => {
    return performStockAction({
      action: 'increase',
      listing_id,
      quantity,
      reason
    });
  };

  const decreaseStock = async (listing_id: string, quantity: number, reason?: string) => {
    return performStockAction({
      action: 'decrease',
      listing_id,
      quantity,
      reason
    });
  };

  const resetStock = async (listing_id: string, reason?: string) => {
    return performStockAction({
      action: 'reset',
      listing_id,
      reason
    });
  };

  const updateInitialStock = async (listing_id: string, quantity: number, reason?: string) => {
    return performStockAction({
      action: 'update_initial',
      listing_id,
      quantity,
      reason
    });
  };

  const getStockMovements = async (listing_id: string): Promise<StockMovement[]> => {
    try {
      const { data, error } = await supabase
        .from('stock_movements')
        .select('*')
        .eq('listing_id', listing_id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) {
        throw new Error(error.message);
      }

      return data || [];
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: 'Impossible de charger l\'historique des mouvements',
        variant: 'destructive'
      });
      return [];
    }
  };

  return {
    loading,
    correctStock,
    increaseStock,
    decreaseStock,
    resetStock,
    updateInitialStock,
    getStockMovements
  };
};