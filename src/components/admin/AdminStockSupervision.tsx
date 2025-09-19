import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Package, AlertTriangle, TrendingDown, MoreHorizontal, Plus, Minus, RefreshCw, History, Settings } from 'lucide-react';
import type { AdminOrder } from '@/hooks/useAdmin';

interface AdminStockSupervisionProps {
  orders: AdminOrder[];
}

export const AdminStockSupervision = ({ orders }: AdminStockSupervisionProps) => {
  // Grouper par annonce pour avoir une vue des stocks
  const stockData = orders.reduce((acc, order) => {
    if (!order.listing_id || !order.listing_title) return acc;

    const key = order.listing_id;
    if (!acc[key]) {
      acc[key] = {
        listing_id: order.listing_id,
        listing_title: order.listing_title,
        seller_name: order.seller_name,
        stock_available: order.stock_available || 0,
        stock_initial: order.stock_initial || 0,
        total_orders: 0,
        recent_orders: 0
      };
    }

    acc[key].total_orders += 1;
    
    // Commandes des 7 derniers jours
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    if (new Date(order.created_at) > weekAgo) {
      acc[key].recent_orders += 1;
    }

    return acc;
  }, {} as Record<string, any>);

  const stockItems = Object.values(stockData);
  const criticalStock = stockItems.filter(item => item.stock_available < 0);
  const lowStock = stockItems.filter(item => item.stock_available >= 0 && item.stock_available < 10);

  const getStockStatus = (available: number, initial: number) => {
    if (available < 0) return { label: 'Stock négatif', variant: 'destructive' as const };
    if (available === 0) return { label: 'Épuisé', variant: 'destructive' as const };
    if (available < initial * 0.1) return { label: 'Stock faible', variant: 'secondary' as const };
    return { label: 'Stock normal', variant: 'default' as const };
  };

  return (
    <div className="space-y-6">
      {/* Alertes de stock */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border-red-200">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-red-700">
              <AlertTriangle className="h-5 w-5" />
              Stocks Critiques
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-700">{criticalStock.length}</div>
            <p className="text-sm text-red-600">Stocks négatifs nécessitant une correction immédiate</p>
          </CardContent>
        </Card>

        <Card className="border-yellow-200">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-yellow-700">
              <TrendingDown className="h-5 w-5" />
              Stocks Faibles
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-700">{lowStock.length}</div>
            <p className="text-sm text-yellow-600">Produits avec moins de 10 unités disponibles</p>
          </CardContent>
        </Card>
      </div>

      {/* Tableau de supervision des stocks */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Supervision des Stocks
          </CardTitle>
          <CardDescription>
            Vue d'ensemble de tous les stocks par produit et vendeur
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produit</TableHead>
                <TableHead>Vendeur</TableHead>
                <TableHead>Stock Actuel</TableHead>
                <TableHead>Stock Initial</TableHead>
                <TableHead>% Restant</TableHead>
                <TableHead>Commandes Totales</TableHead>
                <TableHead>Commandes (7j)</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stockItems
                .sort((a, b) => a.stock_available - b.stock_available) // Stock critique en premier
                .map((item) => {
                  const percentage = item.stock_initial > 0 
                    ? Math.round((item.stock_available / item.stock_initial) * 100)
                    : 0;
                  const status = getStockStatus(item.stock_available, item.stock_initial);

                  return (
                    <TableRow 
                      key={item.listing_id}
                      className={item.stock_available < 0 ? 'bg-red-50' : ''}
                    >
                      <TableCell className="font-medium">{item.listing_title}</TableCell>
                      <TableCell>{item.seller_name}</TableCell>
                      <TableCell>
                        <div className={`font-bold ${item.stock_available < 0 ? 'text-red-600' : ''}`}>
                          {item.stock_available}
                        </div>
                      </TableCell>
                      <TableCell>{item.stock_initial}</TableCell>
                      <TableCell>
                        <div className={`font-medium ${percentage < 10 ? 'text-red-600' : percentage < 30 ? 'text-yellow-600' : 'text-green-600'}`}>
                          {percentage}%
                        </div>
                      </TableCell>
                      <TableCell>{item.total_orders}</TableCell>
                      <TableCell>
                        <Badge variant={item.recent_orders > 5 ? "default" : "secondary"}>
                          {item.recent_orders}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={status.variant}>
                          {status.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {item.stock_available < 0 && (
                            <Button
                              variant="destructive"
                              size="sm"
                            >
                              <Plus className="h-4 w-4 mr-1" />
                              Corriger
                            </Button>
                          )}
                          
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="outline" size="sm">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem>
                                <Plus className="h-4 w-4 mr-2" />
                                Augmenter stock
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <Minus className="h-4 w-4 mr-2" />
                                Réduire stock
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem>
                                <RefreshCw className="h-4 w-4 mr-2" />
                                Réinitialiser stock
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <Settings className="h-4 w-4 mr-2" />
                                Modifier stock initial
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem>
                                <History className="h-4 w-4 mr-2" />
                                Historique des mouvements
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
            </TableBody>
          </Table>

          {stockItems.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              Aucune donnée de stock disponible
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};