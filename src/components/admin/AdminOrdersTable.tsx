import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { AlertTriangle, Settings } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import type { AdminOrder } from '@/hooks/useAdmin';

interface AdminOrdersTableProps {
  orders: AdminOrder[];
  onCorrectOrder: (order: AdminOrder) => void;
}

const getStatusBadge = (status: string) => {
  const statusConfig = {
    pending: { label: 'En attente', variant: 'secondary' as const },
    accepted: { label: 'Acceptée', variant: 'default' as const },
    delivered: { label: 'Livrée', variant: 'default' as const },
    received: { label: 'Reçue', variant: 'default' as const },
    cancelled: { label: 'Annulée', variant: 'destructive' as const },
  };

  return statusConfig[status as keyof typeof statusConfig] || { 
    label: status, 
    variant: 'secondary' as const 
  };
};

const getIssueBadge = (issue: string | null) => {
  if (!issue) return null;

  const issueConfig = {
    missing_delivery_date: { 
      label: 'Date de livraison manquante', 
      variant: 'destructive' as const 
    },
    early_confirmation: { 
      label: 'Confirmation précoce', 
      variant: 'destructive' as const 
    },
    negative_stock: { 
      label: 'Stock négatif', 
      variant: 'destructive' as const 
    },
  };

  const config = issueConfig[issue as keyof typeof issueConfig];
  if (!config) return null;

  return <Badge variant={config.variant}>{config.label}</Badge>;
};

export const AdminOrdersTable = ({ orders, onCorrectOrder }: AdminOrdersTableProps) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Supervision des Commandes
        </CardTitle>
        <CardDescription>
          Vue d'ensemble de toutes les commandes avec détection automatique des problèmes
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Commande</TableHead>
              <TableHead>Produit</TableHead>
              <TableHead>Acheteur</TableHead>
              <TableHead>Vendeur</TableHead>
              <TableHead>Montant</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead>Problème</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => {
              const statusBadge = getStatusBadge(order.status);
              const issueBadge = getIssueBadge(order.potential_issue);
              const hasIssue = !!order.potential_issue;

              return (
                <TableRow key={order.id} className={hasIssue ? 'bg-red-50' : ''}>
                  <TableCell className="font-mono text-xs">
                    {order.id.slice(0, 8)}...
                    <div className="text-xs text-muted-foreground mt-1">
                      {format(new Date(order.created_at), 'dd MMM yyyy', { locale: fr })}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">{order.listing_title || 'N/A'}</div>
                    {order.quantity && (
                      <div className="text-sm text-muted-foreground">
                        Qté: {order.quantity}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">{order.buyer_name || order.buyer_username}</div>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">{order.seller_name}</div>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">{order.total_amount.toLocaleString()} FCFA</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusBadge.variant}>
                      {statusBadge.label}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {order.stock_available !== undefined ? (
                      <div className={`font-medium ${order.stock_available < 0 ? 'text-red-600' : ''}`}>
                        {order.stock_available}
                        {order.stock_initial && (
                          <span className="text-muted-foreground">
                            /{order.stock_initial}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-muted-foreground">N/A</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {issueBadge || <span className="text-muted-foreground text-sm">Aucun</span>}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant={hasIssue ? "destructive" : "outline"}
                      size="sm"
                      onClick={() => onCorrectOrder(order)}
                    >
                      {hasIssue ? (
                        <>
                          <AlertTriangle className="h-4 w-4 mr-1" />
                          Corriger
                        </>
                      ) : (
                        <>
                          <Settings className="h-4 w-4 mr-1" />
                          Modifier
                        </>
                      )}
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        {orders.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            Aucune commande trouvée
          </div>
        )}
      </CardContent>
    </Card>
  );
};