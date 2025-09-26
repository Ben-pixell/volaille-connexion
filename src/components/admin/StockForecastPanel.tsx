import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  TrendingUp, 
  Calendar, 
  Package, 
  AlertTriangle,
  BarChart3,
  RefreshCw
} from "lucide-react";
import { useStockRealtime } from "@/hooks/useStockRealtime";
import { formatDistanceToNow, format } from "date-fns";
import { fr } from "date-fns/locale";

export const StockForecastPanel = () => {
  const { stockForecasts, calculateStockForecast } = useStockRealtime();

  const getConfidenceBadge = (confidence: 'high' | 'medium' | 'low') => {
    const variants = {
      high: 'default' as const,
      medium: 'secondary' as const,
      low: 'outline' as const,
    };
    
    const labels = {
      high: 'Haute confiance',
      medium: 'Confiance moyenne',
      low: 'Faible confiance',
    };
    
    return <Badge variant={variants[confidence]}>{labels[confidence]}</Badge>;
  };

  const getUrgencyColor = (daysRemaining: number) => {
    if (daysRemaining <= 3) return 'text-red-600 bg-red-50';
    if (daysRemaining <= 7) return 'text-orange-600 bg-orange-50';
    return 'text-yellow-600 bg-yellow-50';
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            <span>Prévisions de Stock</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={calculateStockForecast}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Actualiser
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {stockForecasts.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Aucune prévision critique détectée</p>
            <p className="text-sm">Vos stocks semblent être en bonne santé</p>
          </div>
        ) : (
          <div className="space-y-4">
            {stockForecasts.map((forecast) => {
              const daysRemaining = forecast.predicted_stockout_date 
                ? Math.ceil((forecast.predicted_stockout_date.getTime() - Date.now()) / (24 * 60 * 60 * 1000))
                : null;

              return (
                <Card key={forecast.listing_id} className="border-l-4 border-l-orange-500">
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-semibold">{forecast.title}</h4>
                          <p className="text-sm text-muted-foreground">
                            Stock actuel: {forecast.current_stock} unités
                          </p>
                        </div>
                        {getConfidenceBadge(forecast.confidence_level)}
                      </div>

                      {daysRemaining && (
                        <div className={`p-3 rounded-lg ${getUrgencyColor(daysRemaining)}`}>
                          <div className="flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4" />
                            <span className="font-medium">
                              Épuisement prévu dans {daysRemaining} jour{daysRemaining > 1 ? 's' : ''}
                            </span>
                          </div>
                          <p className="text-sm mt-1">
                            <Calendar className="h-3 w-3 inline mr-1" />
                            {format(forecast.predicted_stockout_date, 'dd/MM/yyyy', { locale: fr })}
                          </p>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-muted-foreground">Consommation/jour</p>
                          <p className="font-medium">
                            {forecast.daily_consumption_rate.toFixed(1)} unités
                          </p>
                        </div>
                        {forecast.recommended_reorder_quantity && (
                          <div>
                            <p className="text-muted-foreground">Recommandé</p>
                            <p className="font-medium flex items-center gap-1">
                              <Package className="h-3 w-3" />
                              {forecast.recommended_reorder_quantity} unités
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};