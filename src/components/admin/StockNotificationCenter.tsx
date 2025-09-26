import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { 
  Bell, 
  BellOff, 
  AlertTriangle, 
  Package, 
  TrendingDown, 
  CheckCircle,
  ChevronDown,
  Clock,
  Activity
} from "lucide-react";
import { useStockRealtime } from "@/hooks/useStockRealtime";
import { StockForecastPanel } from "./StockForecastPanel";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";

export const StockNotificationCenter = () => {
  const { 
    isConnected, 
    realtimeEvents, 
    activeAlerts, 
    resolveAlert 
  } = useStockRealtime();
  
  const [isExpanded, setIsExpanded] = useState(false);
  const [showRecentEvents, setShowRecentEvents] = useState(false);

  const getAlertIcon = (alertType: string) => {
    switch (alertType) {
      case 'negative_stock':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'out_of_stock':
        return <Package className="h-4 w-4 text-orange-500" />;
      case 'low_stock':
        return <TrendingDown className="h-4 w-4 text-yellow-500" />;
      default:
        return <Bell className="h-4 w-4" />;
    }
  };

  const getAlertVariant = (alertType: string) => {
    switch (alertType) {
      case 'negative_stock':
        return 'destructive' as const;
      case 'out_of_stock':
        return 'destructive' as const;
      case 'low_stock':
        return 'secondary' as const;
      default:
        return 'default' as const;
    }
  };

  const getAlertLabel = (alertType: string) => {
    switch (alertType) {
      case 'negative_stock':
        return 'Stock négatif';
      case 'out_of_stock':
        return 'Épuisé';
      case 'low_stock':
        return 'Stock faible';
      default:
        return alertType;
    }
  };

  return (
    <div className="space-y-4">
      {/* Panneau des prévisions intelligentes */}
      <StockForecastPanel />
      
      {/* Status de connexion */}
      <Card className="border-l-4 border-l-green-500">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              {isConnected ? (
                <>
                  <Activity className="h-4 w-4 text-green-500 animate-pulse" />
                  <span className="text-green-700">Synchronisation temps réel active</span>
                </>
              ) : (
                <>
                  <BellOff className="h-4 w-4 text-gray-500" />
                  <span className="text-gray-700">Connexion temps réel...</span>
                </>
              )}
            </div>
            <Badge variant={isConnected ? "default" : "secondary"}>
              {activeAlerts.length} alerte{activeAlerts.length > 1 ? 's' : ''}
            </Badge>
          </CardTitle>
        </CardHeader>
      </Card>

      {/* Alertes actives */}
      {activeAlerts.length > 0 && (
        <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
          <CollapsibleTrigger asChild>
            <Card className="cursor-pointer hover:bg-muted/50 transition-colors">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-red-500" />
                    <span>Alertes de stock actives</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="destructive">{activeAlerts.length}</Badge>
                    <ChevronDown className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                  </div>
                </CardTitle>
              </CardHeader>
            </Card>
          </CollapsibleTrigger>
          
          <CollapsibleContent className="space-y-2">
            {activeAlerts.map((alert) => (
              <Card key={alert.id} className="border-l-4 border-l-red-500">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {getAlertIcon(alert.alert_type)}
                      <div>
                        <div className="font-medium text-sm">
                          Listing ID: {alert.listing_id}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {getAlertLabel(alert.alert_type)} - Stock: {alert.current_value}
                          {alert.threshold_value && ` (Seuil: ${alert.threshold_value})`}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          <Clock className="h-3 w-3 inline mr-1" />
                          {formatDistanceToNow(new Date(alert.created_at), { 
                            addSuffix: true, 
                            locale: fr 
                          })}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={getAlertVariant(alert.alert_type)}>
                        {getAlertLabel(alert.alert_type)}
                      </Badge>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => resolveAlert(alert.id)}
                      >
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Résoudre
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </CollapsibleContent>
        </Collapsible>
      )}

      {/* Événements récents */}
      <Collapsible open={showRecentEvents} onOpenChange={setShowRecentEvents}>
        <CollapsibleTrigger asChild>
          <Card className="cursor-pointer hover:bg-muted/50 transition-colors">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4" />
                  <span>Événements récents</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{realtimeEvents.length}</Badge>
                  <ChevronDown className={`h-4 w-4 transition-transform ${showRecentEvents ? 'rotate-180' : ''}`} />
                </div>
              </CardTitle>
            </CardHeader>
          </Card>
        </CollapsibleTrigger>
        
        <CollapsibleContent>
          <Card>
            <CardContent className="p-0">
              {realtimeEvents.length > 0 ? (
                <div className="max-h-64 overflow-y-auto">
                  {realtimeEvents.slice(0, 10).map((event, index) => (
                    <div 
                      key={index}
                      className="border-b last:border-b-0 p-3 hover:bg-muted/30"
                    >
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          {event.type === 'stock_changed' ? (
                            <Package className="h-3 w-3 text-blue-500" />
                          ) : event.type === 'alert_created' ? (
                            <AlertTriangle className="h-3 w-3 text-red-500" />
                          ) : (
                            <CheckCircle className="h-3 w-3 text-green-500" />
                          )}
                          
                          <span className="font-medium">
                            {event.type === 'stock_changed' && 'listing' in event && (
                              <>Stock modifié: {event.listing.title}</>
                            )}
                            {event.type === 'alert_created' && (
                              <>Nouvelle alerte créée</>
                            )}
                            {event.type === 'alert_resolved' && (
                              <>Alerte résolue</>
                            )}
                          </span>
                        </div>
                        
                        <div className="text-xs text-muted-foreground">
                          {event.type === 'stock_changed' && 'change' in event && (
                            <Badge 
                              variant={event.change > 0 ? "default" : "destructive"}
                              className="text-xs"
                            >
                              {event.change > 0 ? '+' : ''}{event.change}
                            </Badge>
                          )}
                        </div>
                      </div>
                      
                      <div className="text-xs text-muted-foreground mt-1">
                        {event.type === 'stock_changed' && 'listing' in event && (
                          <>Stock actuel: {event.listing.stock_available}</>
                        )}
                        {(event.type === 'alert_created' || event.type === 'alert_resolved') && 'alert' in event && (
                          <>Type: {getAlertLabel(event.alert.alert_type)}</>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 text-center text-muted-foreground text-sm">
                  Aucun événement récent
                </div>
              )}
            </CardContent>
          </Card>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
};