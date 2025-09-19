import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { User, Package, Calendar, CreditCard, MapPin, Phone, Mail } from 'lucide-react';
import type { AdminOrder } from '@/hooks/useAdmin';

interface OrderDetailsModalProps {
  order: AdminOrder | null;
  isOpen: boolean;
  onClose: () => void;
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

export const OrderDetailsModal = ({ order, isOpen, onClose }: OrderDetailsModalProps) => {
  if (!order) return null;

  const statusBadge = getStatusBadge(order.status);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Détails de la Commande
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Informations générales */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">ID Commande</p>
              <p className="font-mono text-sm">{order.id}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Statut</p>
              <Badge variant={statusBadge.variant} className="mt-1">
                {statusBadge.label}
              </Badge>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Date de création</p>
              <p className="flex items-center gap-1 text-sm">
                <Calendar className="h-4 w-4" />
                {format(new Date(order.created_at), 'dd MMMM yyyy à HH:mm', { locale: fr })}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Montant total</p>
              <p className="flex items-center gap-1 text-lg font-semibold">
                <CreditCard className="h-4 w-4" />
                {order.total_amount.toLocaleString()} FCFA
              </p>
            </div>
          </div>

          <Separator />

          {/* Informations produit */}
          <div>
            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
              <Package className="h-5 w-5" />
              Produit
            </h3>
            <div className="bg-muted/50 rounded-lg p-4 space-y-2">
              <p className="font-medium text-lg">{order.listing_title || 'N/A'}</p>
              {order.quantity && (
                <p className="text-sm text-muted-foreground">
                  Quantité commandée: <span className="font-medium">{order.quantity}</span>
                </p>
              )}
              {order.stock_available !== undefined && (
                <p className="text-sm text-muted-foreground">
                  Stock disponible: <span className={`font-medium ${order.stock_available < 0 ? 'text-red-600' : ''}`}>
                    {order.stock_available}
                  </span>
                  {order.stock_initial && (
                    <span className="text-muted-foreground">
                      /{order.stock_initial}
                    </span>
                  )}
                </p>
              )}
            </div>
          </div>

          <Separator />

          {/* Informations acheteur */}
          <div>
            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
              <User className="h-5 w-5" />
              Acheteur
            </h3>
            <div className="bg-muted/50 rounded-lg p-4 space-y-2">
              <p className="font-medium">{order.buyer_name || order.buyer_username}</p>
              {order.buyer_username && order.buyer_name && (
                <p className="text-sm text-muted-foreground">@{order.buyer_username}</p>
              )}
            </div>
          </div>

          <Separator />

          {/* Informations vendeur */}
          <div>
            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
              <User className="h-5 w-5" />
              Vendeur
            </h3>
            <div className="bg-muted/50 rounded-lg p-4 space-y-2">
              <p className="font-medium">{order.seller_name}</p>
            </div>
          </div>

          {/* Problème détecté */}
          {order.potential_issue && (
            <>
              <Separator />
              <div>
                <h3 className="text-lg font-semibold mb-3 text-red-600">Problème détecté</h3>
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <Badge variant="destructive" className="mb-2">
                    {order.potential_issue === 'missing_delivery_date' && 'Date de livraison manquante'}
                    {order.potential_issue === 'early_confirmation' && 'Confirmation précoce'}
                    {order.potential_issue === 'negative_stock' && 'Stock négatif'}
                  </Badge>
                  <p className="text-sm text-red-700 mt-2">
                    {order.potential_issue === 'missing_delivery_date' && 
                      'Cette commande n\'a pas de date de livraison définie.'}
                    {order.potential_issue === 'early_confirmation' && 
                      'Cette commande a été confirmée trop rapidement après sa création.'}
                    {order.potential_issue === 'negative_stock' && 
                      'Le stock de ce produit est devenu négatif suite à cette commande.'}
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};