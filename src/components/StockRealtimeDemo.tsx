import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, Package, Zap, AlertTriangle } from "lucide-react";
import { useStockRealtime } from "@/hooks/useStockRealtime";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export const StockRealtimeDemo = () => {
  const { isConnected, realtimeEvents, activeAlerts } = useStockRealtime();
  const { toast } = useToast();
  const [demoMode, setDemoMode] = useState(false);

  const simulateStockChange = async () => {
    try {
      // Simulate a stock update by randomly selecting a listing and updating its stock
      const { data: listings } = await supabase
        .from('listings')
        .select('id, title, stock_available')
        .limit(5);

      if (listings && listings.length > 0) {
        const randomListing = listings[Math.floor(Math.random() * listings.length)];
        const newStock = Math.max(0, randomListing.stock_available + Math.floor(Math.random() * 10) - 5);

        const { error } = await supabase
          .from('listings')
          .update({ stock_available: newStock })
          .eq('id', randomListing.id);

        if (error) throw error;

        toast({
          title: "🧪 Simulation déclenchée",
          description: `Stock modifié pour "${randomListing.title}": ${newStock}`,
        });
      }
    } catch (error: any) {
      console.error('Demo error:', error);
      toast({
        title: "Erreur de simulation",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  return (
    <Card className="border-l-4 border-l-blue-500">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-blue-500" />
            <span>Démo Temps Réel</span>
            {isConnected && (
              <Badge variant="default" className="gap-1">
                <Activity className="h-3 w-3 animate-pulse" />
                Connecté
              </Badge>
            )}
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold text-blue-600">
              {isConnected ? '✅' : '⏳'}
            </div>
            <div className="text-xs text-muted-foreground">Connexion</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-green-600">
              {realtimeEvents.length}
            </div>
            <div className="text-xs text-muted-foreground">Événements</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-red-600">
              {activeAlerts.length}
            </div>
            <div className="text-xs text-muted-foreground">Alertes actives</div>
          </div>
        </div>

        <div className="space-y-2">
          <Button
            onClick={simulateStockChange}
            disabled={!isConnected || demoMode}
            className="w-full"
            variant="outline"
          >
            <Package className="h-4 w-4 mr-2" />
            Simuler un changement de stock
          </Button>

          <div className="text-xs text-muted-foreground text-center">
            🔄 Les changements apparaîtront en temps réel dans l'interface Admin
          </div>
        </div>

        {realtimeEvents.length > 0 && (
          <div className="space-y-2">
            <div className="text-sm font-medium flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Derniers événements:
            </div>
            <div className="max-h-32 overflow-y-auto space-y-1">
              {realtimeEvents.slice(0, 3).map((event, index) => (
                <div 
                  key={index}
                  className="text-xs p-2 bg-muted rounded border-l-2 border-l-blue-400"
                >
                  {event.type === 'stock_changed' && 'listing' in event && (
                    <div>
                      📦 <strong>{event.listing.title}</strong>
                      <br />
                      Stock: {event.listing.stock_available} 
                      {'change' in event && (
                        <Badge 
                          variant={event.change > 0 ? "default" : "destructive"}
                          className="ml-2 text-xs"
                        >
                          {event.change > 0 ? '+' : ''}{event.change}
                        </Badge>
                      )}
                    </div>
                  )}
                  {event.type === 'alert_created' && 'alert' in event && (
                    <div className="flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3 text-red-500" />
                      <span>Nouvelle alerte: {event.alert.alert_type}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};