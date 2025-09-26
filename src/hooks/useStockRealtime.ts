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

interface StockForecast {
  listing_id: string;
  title: string;
  current_stock: number;
  predicted_stockout_date?: Date;
  daily_consumption_rate: number;
  recommended_reorder_quantity?: number;
  confidence_level: 'high' | 'medium' | 'low';
}

type StockRealtimeEvent = StockUpdate | StockAlertUpdate;

export const useStockRealtime = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [realtimeEvents, setRealtimeEvents] = useState<StockRealtimeEvent[]>([]);
  const [activeAlerts, setActiveAlerts] = useState<StockAlert[]>([]);
  const [stockForecasts, setStockForecasts] = useState<StockForecast[]>([]);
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

  const calculateStockForecast = useCallback(async () => {
    try {
      // Récupérer les données historiques des commandes des 30 derniers jours
      const { data: recentOrders } = await supabase
        .from('orders')
        .select('listing_id, quantity, created_at, status')
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
        .eq('status', 'received');

      // Récupérer les listings actuels avec stock
      const { data: listings } = await supabase
        .from('listings')
        .select('id, title, stock_available, stock_initial')
        .gt('stock_available', 0);

      if (!listings || !recentOrders) return;

      const forecasts: StockForecast[] = listings.map(listing => {
        // Calculer la consommation des 30 derniers jours pour ce listing
        const listingOrders = recentOrders.filter(order => order.listing_id === listing.id);
        const totalConsumed = listingOrders.reduce((sum, order) => sum + (order.quantity || 1), 0);
        const dailyRate = totalConsumed / 30;

        // Prédire la date d'épuisement
        let predictedStockoutDate: Date | undefined;
        let confidence: 'high' | 'medium' | 'low' = 'low';
        
        if (dailyRate > 0) {
          const daysRemaining = listing.stock_available / dailyRate;
          predictedStockoutDate = new Date(Date.now() + daysRemaining * 24 * 60 * 60 * 1000);
          
          // Déterminer le niveau de confiance basé sur le nombre de commandes
          if (listingOrders.length >= 10) confidence = 'high';
          else if (listingOrders.length >= 5) confidence = 'medium';
        }

        // Recommander une quantité de réapprovisionnement (3x la consommation hebdomadaire)
        const recommendedReorder = dailyRate > 0 ? Math.ceil(dailyRate * 21) : undefined;

        return {
          listing_id: listing.id,
          title: listing.title,
          current_stock: listing.stock_available,
          predicted_stockout_date: predictedStockoutDate,
          daily_consumption_rate: dailyRate,
          recommended_reorder_quantity: recommendedReorder,
          confidence_level: confidence,
        };
      });

      // Filtrer les prévisions pertinentes (stock qui s'épuise dans les 14 prochains jours)
      const criticalForecasts = forecasts.filter(forecast => 
        forecast.predicted_stockout_date && 
        forecast.predicted_stockout_date.getTime() - Date.now() < 14 * 24 * 60 * 60 * 1000
      );

      setStockForecasts(criticalForecasts);

      // Créer des alertes intelligentes pour les prévisions critiques
      criticalForecasts.forEach(forecast => {
        if (forecast.confidence_level === 'high' && forecast.predicted_stockout_date) {
          const daysUntilStockout = Math.ceil((forecast.predicted_stockout_date.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
          
          toast({
            title: "🔮 Prévision de stock",
            description: `${forecast.title} sera épuisé dans ${daysUntilStockout} jours selon les tendances actuelles`,
            duration: 8000,
          });
        }
      });

    } catch (error: any) {
      console.error('Error calculating forecast:', error);
    }
  }, [toast]);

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
    calculateStockForecast();

    // Recalculer les prévisions toutes les heures
    const forecastInterval = setInterval(calculateStockForecast, 60 * 60 * 1000);

    return () => {
      if (stockChannel) {
        supabase.removeChannel(stockChannel);
      }
      if (alertsChannel) {
        supabase.removeChannel(alertsChannel);
      }
      if (forecastInterval) {
        clearInterval(forecastInterval);
      }
      setIsConnected(false);
    };
  }, [stockUpdateCallbacks, showStockNotification, loadActiveAlerts, calculateStockForecast]);

  return {
    isConnected,
    realtimeEvents,
    activeAlerts,
    stockForecasts,
    subscribeToStockUpdates,
    resolveAlert,
    loadActiveAlerts,
    calculateStockForecast
  };
};