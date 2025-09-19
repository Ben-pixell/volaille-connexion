import { useState } from 'react';
import { useAdmin } from '@/hooks/useAdmin';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Settings, Package, AlertTriangle, Save } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface OrderCorrectionModalProps {
  order: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const OrderCorrectionModal = ({ order, open, onOpenChange }: OrderCorrectionModalProps) => {
  const { correctOrder } = useAdmin();
  const [activeTab, setActiveTab] = useState('status');
  const [loading, setLoading] = useState(false);
  
  // Formulaire pour correction de statut
  const [newStatus, setNewStatus] = useState('');
  const [statusReason, setStatusReason] = useState('');
  const [statusComment, setStatusComment] = useState('');
  
  // Formulaire pour réinjection de stock
  const [stockAdjustment, setStockAdjustment] = useState('');
  const [stockReason, setStockReason] = useState('');
  const [stockComment, setStockComment] = useState('');

  const resetForm = () => {
    setNewStatus('');
    setStatusReason('');
    setStatusComment('');
    setStockAdjustment('');
    setStockReason('');
    setStockComment('');
    setActiveTab('status');
  };

  const handleStatusCorrection = async () => {
    if (!newStatus || !statusReason) return;

    setLoading(true);
    try {
      const result = await correctOrder(
        order.id,
        'status_correction',
        statusReason,
        statusComment,
        newStatus as any
      );

      if (result.success) {
        onOpenChange(false);
        resetForm();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleStockCorrection = async () => {
    const adjustment = parseInt(stockAdjustment);
    if (!adjustment || !stockReason) return;

    setLoading(true);
    try {
      const result = await correctOrder(
        order.id,
        'stock_reinject',
        stockReason,
        stockComment,
        undefined,
        adjustment
      );

      if (result.success) {
        onOpenChange(false);
        resetForm();
      }
    } finally {
      setLoading(false);
    }
  };

  if (!order) return null;

  const statusOptions = [
    { value: 'pending', label: 'En attente' },
    { value: 'accepted', label: 'Acceptée' },
    { value: 'delivered', label: 'Livrée' },
    { value: 'received', label: 'Reçue' },
    { value: 'cancelled', label: 'Annulée' },
  ];

  const quickReasons = {
    status: [
      'Livraison partielle confirmée à tort',
      'Erreur du client (mauvaise confirmation)',
      'Annulation tardive validée après coup',
      'Correction administrative nécessaire'
    ],
    stock: [
      'Retour de stock suite erreur de confirmation',
      'Annulation tardive - réinjection stock',
      'Livraison partielle non reflétée',
      'Correction inventaire suite audit'
    ]
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Correction de Commande
          </DialogTitle>
          <DialogDescription>
            Correction administrative avec traçabilité complète
          </DialogDescription>
        </DialogHeader>

        {/* Informations de la commande */}
        <div className="bg-gray-50 p-4 rounded-lg space-y-2">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-medium">Commande:</span> {order.id.slice(0, 8)}...
            </div>
            <div>
              <span className="font-medium">Date:</span> {format(new Date(order.created_at), 'dd MMM yyyy', { locale: fr })}
            </div>
            <div>
              <span className="font-medium">Produit:</span> {order.listing_title || 'N/A'}
            </div>
            <div>
              <span className="font-medium">Stock actuel:</span> 
              <span className={order.stock_available < 0 ? 'text-red-600 font-bold ml-1' : 'ml-1'}>
                {order.stock_available || 0}
              </span>
            </div>
          </div>
          
          {order.potential_issue && (
            <Alert className="mt-3">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <strong>Problème détecté:</strong> {
                  order.potential_issue === 'missing_delivery_date' ? 'Date de livraison manquante' :
                  order.potential_issue === 'early_confirmation' ? 'Confirmation précoce' :
                  order.potential_issue === 'negative_stock' ? 'Stock négatif' :
                  order.potential_issue
                }
              </AlertDescription>
            </Alert>
          )}
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="status" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Statut de Commande
            </TabsTrigger>
            <TabsTrigger value="stock" className="flex items-center gap-2">
              <Package className="h-4 w-4" />
              Réinjection Stock
            </TabsTrigger>
          </TabsList>

          <TabsContent value="status" className="space-y-4">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Statut actuel</Label>
                  <div className="mt-1">
                    <Badge>{order.status}</Badge>
                  </div>
                </div>
                <div>
                  <Label htmlFor="new-status">Nouveau statut</Label>
                  <Select value={newStatus} onValueChange={setNewStatus}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner un statut" />
                    </SelectTrigger>
                    <SelectContent>
                      {statusOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="status-reason">Raison de la correction *</Label>
                <Select value={statusReason} onValueChange={setStatusReason}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Sélectionner une raison" />
                  </SelectTrigger>
                  <SelectContent>
                    {quickReasons.status.map((reason, index) => (
                      <SelectItem key={index} value={reason}>
                        {reason}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="status-comment">Commentaire interne</Label>
                <Textarea
                  id="status-comment"
                  value={statusComment}
                  onChange={(e) => setStatusComment(e.target.value)}
                  placeholder="Détails supplémentaires pour l'audit..."
                  className="mt-1"
                />
              </div>

              <Button 
                onClick={handleStatusCorrection}
                disabled={!newStatus || !statusReason || loading}
                className="w-full"
              >
                <Save className="h-4 w-4 mr-2" />
                {loading ? 'Correction en cours...' : 'Appliquer la Correction'}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="stock" className="space-y-4">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Stock actuel</Label>
                  <div className="mt-1 text-lg font-bold">
                    <span className={order.stock_available < 0 ? 'text-red-600' : ''}>
                      {order.stock_available || 0}
                    </span>
                    {order.stock_initial && (
                      <span className="text-muted-foreground text-sm">
                        /{order.stock_initial}
                      </span>
                    )}
                  </div>
                </div>
                <div>
                  <Label htmlFor="stock-adjustment">Unités à réinjecter *</Label>
                  <Input
                    id="stock-adjustment"
                    type="number"
                    value={stockAdjustment}
                    onChange={(e) => setStockAdjustment(e.target.value)}
                    placeholder="Ex: 5"
                    min="1"
                    className="mt-1"
                  />
                  {stockAdjustment && (
                    <p className="text-sm text-muted-foreground mt-1">
                      Nouveau stock: {(order.stock_available || 0) + parseInt(stockAdjustment || '0')}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="stock-reason">Raison de la réinjection *</Label>
                <Select value={stockReason} onValueChange={setStockReason}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Sélectionner une raison" />
                  </SelectTrigger>
                  <SelectContent>
                    {quickReasons.stock.map((reason, index) => (
                      <SelectItem key={index} value={reason}>
                        {reason}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="stock-comment">Commentaire interne</Label>
                <Textarea
                  id="stock-comment"
                  value={stockComment}
                  onChange={(e) => setStockComment(e.target.value)}
                  placeholder="Détails sur la raison de la réinjection..."
                  className="mt-1"
                />
              </div>

              <Button 
                onClick={handleStockCorrection}
                disabled={!stockAdjustment || !stockReason || loading}
                className="w-full"
              >
                <Package className="h-4 w-4 mr-2" />
                {loading ? 'Réinjection en cours...' : 'Réinjecter le Stock'}
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};