import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { AdminOrder } from './useAdmin';

export const useOrderManagement = () => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const updateOrderStatus = async (
    orderId: string, 
    newStatus: 'pending' | 'accepted' | 'delivered' | 'received' | 'cancelled',
    reason?: string
  ) => {
    setLoading(true);
    try {
      // Utiliser la fonction RPC pour le changement de statut avec validation
      const { data, error } = await supabase.rpc('update_order_status', {
        order_id: orderId,
        new_status: newStatus
      });

      if (error) throw error;

      // Si la réponse contient un message d'erreur
      if (data && typeof data === 'object' && 'success' in data && !data.success) {
        const errorData = data as { success: boolean; error?: string };
        throw new Error(errorData.error || 'Erreur lors de la mise à jour');
      }

      // Log pour l'audit
      await supabase.rpc('create_audit_log', {
        p_user_id: (await supabase.auth.getUser()).data.user?.id,
        p_action_type: 'admin_order_status_change',
        p_table_name: 'orders',
        p_record_id: orderId,
        p_old_values: null,
        p_new_values: { status: newStatus, reason },
        p_severity: 'info',
        p_metadata: { source: 'admin_quick_action' }
      });

      toast({
        title: 'Statut mis à jour',
        description: `La commande a été marquée comme "${getStatusLabel(newStatus)}"`,
      });

      return true;
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: error.message || 'Impossible de mettre à jour le statut',
        variant: 'destructive',
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  const getOrderHistory = async (orderId: string) => {
    try {
      // Récupérer l'historique depuis les logs d'audit
      const { data: auditLogs, error } = await supabase
        .from('audit_logs')
        .select('*')
        .eq('table_name', 'orders')
        .eq('record_id', orderId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Récupérer aussi les corrections admin
      const { data: corrections, error: correctionsError } = await supabase
        .from('admin_corrections')
        .select('*')
        .eq('order_id', orderId)
        .order('created_at', { ascending: false });

      if (correctionsError) console.warn('Erreur corrections:', correctionsError);

      return {
        auditLogs: auditLogs || [],
        corrections: corrections || []
      };
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: 'Impossible de récupérer l\'historique',
        variant: 'destructive',
      });
      return { auditLogs: [], corrections: [] };
    }
  };

  const getStatusLabel = (status: string) => {
    const labels = {
      pending: 'En attente',
      accepted: 'Acceptée',
      delivered: 'Livrée',
      received: 'Reçue',
      cancelled: 'Annulée'
    };
    return labels[status as keyof typeof labels] || status;
  };

  return {
    updateOrderStatus,
    getOrderHistory,
    loading
  };
};