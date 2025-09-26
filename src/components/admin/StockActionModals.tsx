import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useStockManagement } from '@/hooks/useStockManagement';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

interface StockActionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  action: 'increase' | 'decrease' | 'update_initial';
  listing: {
    id: string;
    title: string;
    stock_available: number;
    stock_initial: number;
  };
  onSuccess?: () => void;
}

export const StockActionModal = ({ 
  open, 
  onOpenChange, 
  action, 
  listing,
  onSuccess 
}: StockActionModalProps) => {
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');
  const { loading, increaseStock, decreaseStock, updateInitialStock } = useStockManagement();

  const getTitle = () => {
    switch (action) {
      case 'increase':
        return 'Augmenter le stock';
      case 'decrease':
        return 'Réduire le stock';
      case 'update_initial':
        return 'Modifier le stock initial';
      default:
        return 'Action de stock';
    }
  };

  const getDescription = () => {
    switch (action) {
      case 'increase':
        return `Ajouter des unités au stock actuel (${listing.stock_available})`;
      case 'decrease':
        return `Retirer des unités du stock actuel (${listing.stock_available})`;
      case 'update_initial':
        return `Modifier la valeur du stock initial (actuellement ${listing.stock_initial})`;
      default:
        return '';
    }
  };

  const handleSubmit = async () => {
    const qty = parseInt(quantity);
    if (!qty || qty <= 0) {
      return;
    }

    try {
      switch (action) {
        case 'increase':
          await increaseStock(listing.id, qty, reason || undefined);
          break;
        case 'decrease':
          await decreaseStock(listing.id, qty, reason || undefined);
          break;
        case 'update_initial':
          await updateInitialStock(listing.id, qty, reason || undefined);
          break;
      }
      
      onSuccess?.();
      onOpenChange(false);
      setQuantity('');
      setReason('');
    } catch (error) {
      // Error handled by hook
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{getTitle()}</DialogTitle>
          <DialogDescription>
            {getDescription()}
            <br />
            <span className="font-medium">{listing.title}</span>
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="quantity" className="text-right">
              {action === 'update_initial' ? 'Nouvelle valeur' : 'Quantité'}
            </Label>
            <Input
              id="quantity"
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="col-span-3"
              placeholder={action === 'update_initial' ? listing.stock_initial.toString() : '0'}
            />
          </div>
          
          <div className="grid grid-cols-4 items-start gap-4">
            <Label htmlFor="reason" className="text-right mt-2">
              Raison
            </Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="col-span-3"
              placeholder="Raison de cette modification (optionnel)"
              rows={3}
            />
          </div>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Annuler
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={!quantity || loading}
          >
            {loading ? 'En cours...' : 'Confirmer'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

interface StockHistoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listing: {
    id: string;
    title: string;
  };
}

export const StockHistoryModal = ({ open, onOpenChange, listing }: StockHistoryModalProps) => {
  const [movements, setMovements] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const { getStockMovements } = useStockManagement();

  const loadMovements = async () => {
    setLoading(true);
    try {
      const data = await getStockMovements(listing.id);
      setMovements(data);
    } finally {
      setLoading(false);
    }
  };

  const getMovementTypeVariant = (type: string) => {
    switch (type) {
      case 'sale':
        return 'destructive' as const;
      case 'restock':
        return 'default' as const;
      case 'correction':
        return 'secondary' as const;
      case 'reset':
        return 'outline' as const;
      default:
        return 'secondary' as const;
    }
  };

  const getMovementTypeLabel = (type: string) => {
    switch (type) {
      case 'sale':
        return 'Vente';
      case 'restock':
        return 'Réapprovisionnement';
      case 'correction':
        return 'Correction';
      case 'reset':
        return 'Remise à zéro';
      case 'adjustment':
        return 'Ajustement';
      case 'initial_update':
        return 'Mise à jour initiale';
      default:
        return type;
    }
  };

  // Load movements when modal opens
  useEffect(() => {
    if (open) {
      loadMovements();
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[800px]">
        <DialogHeader>
          <DialogTitle>Historique des mouvements de stock</DialogTitle>
          <DialogDescription>
            Historique complet des modifications de stock pour : <span className="font-medium">{listing.title}</span>
          </DialogDescription>
        </DialogHeader>
        
        <div className="max-h-96 overflow-y-auto">
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Chargement de l'historique...
            </div>
          ) : movements.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Aucun mouvement de stock enregistré
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Changement</TableHead>
                  <TableHead>Avant</TableHead>
                  <TableHead>Après</TableHead>
                  <TableHead>Raison</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {movements.map((movement) => (
                  <TableRow key={movement.id}>
                    <TableCell className="text-sm">
                      {formatDistanceToNow(new Date(movement.created_at), { 
                        addSuffix: true, 
                        locale: fr 
                      })}
                    </TableCell>
                    <TableCell>
                      <Badge variant={getMovementTypeVariant(movement.movement_type)}>
                        {getMovementTypeLabel(movement.movement_type)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className={movement.quantity_change >= 0 ? 'text-green-600' : 'text-red-600'}>
                        {movement.quantity_change >= 0 ? '+' : ''}{movement.quantity_change}
                      </span>
                    </TableCell>
                    <TableCell>{movement.previous_quantity}</TableCell>
                    <TableCell className="font-medium">{movement.new_quantity}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {movement.reason || 'Aucune raison spécifiée'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
        
        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>
            Fermer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};