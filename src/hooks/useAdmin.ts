import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useToast } from '@/hooks/use-toast';

export type AdminOrder = {
  id: string;
  status: string;
  buyer_id: string;
  seller_organization_id: string;
  listing_id?: string;
  total_amount: number;
  quantity?: number;
  created_at: string;
  updated_at: string;
  delivered_at?: string;
  received_at?: string;
  listing_title?: string;
  stock_available?: number;
  stock_initial?: number;
  seller_name?: string;
  buyer_name?: string;
  buyer_username?: string;
  potential_issue?: string;
};

export type AdminCorrection = {
  id: string;
  admin_id: string;
  order_id: string;
  correction_type: string;
  previous_values: any;
  new_values: any;
  reason: string;
  internal_comment?: string;
  created_at: string;
};

export const useAdmin = () => {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [corrections, setCorrections] = useState<AdminCorrection[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchAdminOrders = async () => {
    if (!user) return;

    try {
      // Récupérer les commandes d'abord
      const { data: ordersData, error: ordersError } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });

      if (ordersError) throw ordersError;

      if (!ordersData) {
        setOrders([]);
        return;
      }

      // Récupérer les données liées séparément
      const listingIds = ordersData.map(o => o.listing_id).filter(Boolean);
      const orgIds = ordersData.map(o => o.seller_organization_id).filter(Boolean);
      const buyerIds = ordersData.map(o => o.buyer_id).filter(Boolean);

      const [listingsRes, orgsRes] = await Promise.all([
        listingIds.length > 0 ? supabase.from('listings').select('id, title, stock_available, stock_initial').in('id', listingIds) : { data: [] },
        orgIds.length > 0 ? supabase.from('organizations').select('id, name').in('id', orgIds) : { data: [] }
      ]);

      // Créer des maps pour un accès rapide
      const listingsMap = new Map((listingsRes.data || []).map(l => [l.id, l]));
      const orgsMap = new Map((orgsRes.data || []).map(o => [o.id, o]));

      const formattedOrders = ordersData.map(order => {
        const listing = order.listing_id ? listingsMap.get(order.listing_id) : null;
        const org = orgsMap.get(order.seller_organization_id);

        return {
          ...order,
          listing_title: listing?.title,
          stock_available: listing?.stock_available,
          stock_initial: listing?.stock_initial,
          seller_name: org?.name,
          buyer_name: `Acheteur-${order.buyer_id.slice(0, 8)}`, // Anonymized for privacy
          buyer_username: `user-${order.buyer_id.slice(0, 8)}`, // Anonymized for privacy
          potential_issue: getPotentialIssue({ ...order, listings: listing })
        };
      });

      setOrders(formattedOrders);
    } catch (error: any) {
      console.error('Error fetching admin orders:', error);
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const fetchCorrections = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('admin_corrections')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCorrections(data || []);
    } catch (error: any) {
      console.error('Error fetching corrections:', error);
    }
  };

  const getPotentialIssue = (order: any): string | null => {
    if (order.status === 'received' && !order.delivered_at) {
      return 'missing_delivery_date';
    }
    if (order.status === 'delivered' && order.received_at) {
      return 'early_confirmation';
    }
    if (order.listings && order.listings.stock_available < 0) {
      return 'negative_stock';
    }
    return null;
  };

  const correctOrder = async (
    orderId: string,
    correctionType: 'stock_reinject' | 'status_correction',
    reason: string,
    internalComment?: string,
    newStatus?: 'pending' | 'accepted' | 'delivered' | 'received' | 'cancelled',
    stockAdjustment?: number
  ) => {
    try {
      const { data, error } = await supabase.rpc('admin_correct_order', {
        p_order_id: orderId,
        p_correction_type: correctionType,
        p_reason: reason,
        p_internal_comment: internalComment,
        p_new_status: newStatus,
        p_stock_adjustment: stockAdjustment
      });

      if (error) throw error;

      const response = data as { success: boolean; message?: string; error?: string };

      if (response.success) {
        toast({
          title: "Correction appliquée",
          description: response.message || "La correction a été appliquée avec succès"
        });
        
        // Rafraîchir les données
        await Promise.all([fetchAdminOrders(), fetchCorrections()]);
        
        return { success: true, data: response };
      } else {
        toast({
          title: "Erreur",
          description: response.error || "Une erreur est survenue",
          variant: "destructive"
        });
        return { success: false, error: response.error };
      }
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive"
      });
      return { success: false, error: error.message };
    }
  };

  useEffect(() => {
    if (user) {
      Promise.all([fetchAdminOrders(), fetchCorrections()]).finally(() => {
        setLoading(false);
      });
    } else {
      setLoading(false);
    }
  }, [user]);

  const exportData = async () => {
    try {
      // Fetch comprehensive data for export
      const [ordersRes, usersRes, listingsRes, orgsRes, correctionsRes] = await Promise.all([
        supabase.from('orders').select('*'),
        supabase.rpc('admin_list_users', { limit_count: 1000 }),
        supabase.from('listings').select('*'),
        supabase.from('organizations').select('*'),
        supabase.from('admin_corrections').select('*')
      ]);

      if (ordersRes.error) throw ordersRes.error;
      if (usersRes.error) throw usersRes.error;
      if (listingsRes.error) throw listingsRes.error;
      if (orgsRes.error) throw orgsRes.error;
      if (correctionsRes.error) throw correctionsRes.error;

      // Convert data to CSV
      const convertToCSV = (data: any[], filename: string) => {
        if (!data.length) return null;
        
        const headers = Object.keys(data[0]).join(',');
        const rows = data.map(row => 
          Object.values(row).map(value => 
            typeof value === 'string' && value.includes(',') ? `"${value}"` : value
          ).join(',')
        );
        
        return {
          filename: `${filename}_${new Date().toISOString().split('T')[0]}.csv`,
          content: [headers, ...rows].join('\n')
        };
      };

      // Generate CSV files
      const files = [
        convertToCSV(ordersRes.data || [], 'orders'),
        convertToCSV(usersRes.data || [], 'users'),
        convertToCSV(listingsRes.data || [], 'listings'),
        convertToCSV(orgsRes.data || [], 'organizations'),
        convertToCSV(correctionsRes.data || [], 'corrections')
      ].filter(Boolean);

      // Create and download ZIP file
      const JSZip = await import('jszip');
      const zip = new JSZip.default();
      
      files.forEach(file => {
        if (file) {
          zip.file(file.filename, file.content);
        }
      });

      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = `admin_export_${new Date().toISOString().split('T')[0]}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: "Export réussi",
        description: "Les données ont été exportées avec succès"
      });

      return { success: true };
    } catch (error: any) {
      console.error('Export error:', error);
      toast({
        title: "Erreur d'export",
        description: error.message || "Impossible d'exporter les données",
        variant: "destructive"
      });
      return { success: false, error: error.message };
    }
  };

  return {
    orders,
    corrections,
    loading,
    correctOrder,
    exportData,
    refetch: () => Promise.all([fetchAdminOrders(), fetchCorrections()])
  };
};