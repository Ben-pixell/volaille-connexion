import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { Tables } from '@/integrations/supabase/types';

type Listing = Tables<'listings'>;
type StockAlert = Tables<'stock_alerts'>;

interface StockUpdate {
  type: 'stock_changed';
  listing: Listing;
  previousStock?: number;
  change: number;
}

interface StockAlertUpdate {
  type: 'alert_created' | 'alert_resolved';
  alert: StockAlert;
}

type StockRealtimeEvent = StockUpdate | StockAlertUpdate;

export const useStockRealtime = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [realtimeEvents, setRealtimeEvents] = useState<StockRealtimeEvent[]>([]);
  const [activeAlerts, setActiveAlerts] = useState<StockAlert[]>([]);
  const { toast } = useToast();

  // Store callbacks for stock updates
  const [stockUpdateCallbacks, setStockUpdateCallbacks] = useState<
    ((event: StockRealtimeEvent) => void)[]
  >([]);

  const showStockNotification = useCallback((event: StockRealtimeEvent) => {
    if (event.type === 'stock_changed') {
      const { listing, change } = event;
      const changeText = change > 0 ? `+${change}` : `${change}`;
      
      toast({
        title: "🔄 Stock mis à jour",
        description: `${listing.title}: ${changeText} (Stock: ${listing.stock_available})`,
        duration: 3000,
      });
    } else if (event.type === 'alert_created') {
      const { alert } = event;
      let title = "";
      let variant: "default" | "destructive" = "default";
      
      switch (alert.alert_type) {
        case 'negative_stock':
          title = "🚨 Stock négatif !";
          variant = "destructive";
          break;
        case 'out_of_stock':
          title = "⚠️ Stock épuisé";
          variant = "destructive";
          break;
        case 'low_stock':
          title = "📉 Stock faible";
          break;
      }
      
      toast({
        title,
        description: `Produit nécessitant attention (Stock: ${alert.current_value})`,
        variant,
        duration: 5000,
      });
    }
  }, [toast]);

  const subscribeToStockUpdates = useCallback((callback: (event: StockRealtimeEvent) => void) => {
    setStockUpdateCallbacks(prev => [...prev, callback]);
    
    return () => {
      setStockUpdateCallbacks(prev => prev.filter(cb => cb !== callback));
    };
  }, []);

  const loadActiveAlerts = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('stock_alerts')
        .select(`
          *,
          listings!inner(title, seller_name:organizations!inner(name))
        `)
        .eq('is_resolved', false)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      setActiveAlerts(data || []);
    } catch (error: any) {
      console.error('Error loading active alerts:', error);
    }
  }, []);

  const resolveAlert = useCallback(async (alertId: string) => {
    try {
      const { error } = await supabase
        .from('stock_alerts')
        .update({ is_resolved: true, resolved_at: new Date().toISOString() })
        .eq('id', alertId);

      if (error) throw error;

      toast({
        title: "✅ Alerte résolue",
        description: "L'alerte de stock a été marquée comme résolue",
      });
    } catch (error: any) {
      console.error('Error resolving alert:', error);
      toast({
        title: "Erreur",
        description: "Impossible de résoudre l'alerte",
        variant: "destructive",
      });
    }
  }, [toast]);

  useEffect(() => {
    let stockChannel: any = null;
    let alertsChannel: any = null;

    const setupRealtimeConnections = async () => {
      // Subscribe to stock changes (listings table)
      stockChannel = supabase
        .channel('stock-updates')
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'listings',
            filter: 'stock_available=neq.null'
          },
          (payload) => {
            console.log('📦 Stock update received:', payload);
            
            const newListing = payload.new as Listing;
            const oldListing = payload.old as Listing;
            const change = (newListing.stock_available || 0) - (oldListing?.stock_available || 0);
            
            const stockEvent: StockUpdate = {
              type: 'stock_changed',
              listing: newListing,
              previousStock: oldListing?.stock_available,
              change
            };
            
            // Add to events history
            setRealtimeEvents(prev => [stockEvent, ...prev.slice(0, 49)]);
            
            // Notify all callbacks
            stockUpdateCallbacks.forEach(callback => callback(stockEvent));
            
            // Show notification
            showStockNotification(stockEvent);
          }
        )
        .subscribe((status) => {
          console.log('Stock channel status:', status);
          if (status === 'SUBSCRIBED') {
            setIsConnected(true);
          }
        });

      // Subscribe to stock alerts
      alertsChannel = supabase
        .channel('stock-alerts')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'stock_alerts'
          },
          (payload) => {
            console.log('🚨 New stock alert:', payload);
            
            const newAlert = payload.new as StockAlert;
            const alertEvent: StockAlertUpdate = {
              type: 'alert_created',
              alert: newAlert
            };
            
            setRealtimeEvents(prev => [alertEvent, ...prev.slice(0, 49)]);
            setActiveAlerts(prev => [newAlert, ...prev]);
            
            stockUpdateCallbacks.forEach(callback => callback(alertEvent));
            showStockNotification(alertEvent);
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'stock_alerts'
          },
          (payload) => {
            const updatedAlert = payload.new as StockAlert;
            
            if (updatedAlert.is_resolved) {
              console.log('✅ Alert resolved:', updatedAlert);
              
              const resolveEvent: StockAlertUpdate = {
                type: 'alert_resolved',
                alert: updatedAlert
              };
              
              setRealtimeEvents(prev => [resolveEvent, ...prev.slice(0, 49)]);
              setActiveAlerts(prev => prev.filter(alert => alert.id !== updatedAlert.id));
              
              stockUpdateCallbacks.forEach(callback => callback(resolveEvent));
            }
          }
        )
        .subscribe((status) => {
          console.log('Alerts channel status:', status);
        });
    };

    setupRealtimeConnections();
    loadActiveAlerts();

    return () => {
      if (stockChannel) {
        supabase.removeChannel(stockChannel);
      }
      if (alertsChannel) {
        supabase.removeChannel(alertsChannel);
      }
      setIsConnected(false);
    };
  }, [stockUpdateCallbacks, showStockNotification, loadActiveAlerts]);

  return {
    isConnected,
    realtimeEvents,
    activeAlerts,
    subscribeToStockUpdates,
    resolveAlert,
    loadActiveAlerts
  };
};