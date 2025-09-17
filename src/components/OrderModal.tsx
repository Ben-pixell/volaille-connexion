import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useOrders } from "@/hooks/useOrders";
import { useToast } from "@/hooks/use-toast";
import type { Tables } from "@/integrations/supabase/types";

interface OrderModalProps {
  listing: Tables<'listings'> | null;
  isOpen: boolean;
  onClose: () => void;
}

export const OrderModal = ({ listing, isOpen, onClose }: OrderModalProps) => {
  const [quantity, setQuantity] = useState(1);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  
  const { createOrder } = useOrders();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!listing) return;
    
    if (quantity <= 0) {
      toast({
        title: "Erreur",
        description: "La quantité doit être supérieure à 0",
        variant: "destructive"
      });
      return;
    }

    if (quantity > listing.quantity) {
      toast({
        title: "Erreur", 
        description: "La quantité demandée dépasse la quantité disponible",
        variant: "destructive"
      });
      return;
    }

    if (!deliveryAddress.trim()) {
      toast({
        title: "Erreur",
        description: "L'adresse de livraison est requise",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    
    const totalAmount = quantity * Number(listing.price);
    
    const result = await createOrder({
      listing_id: listing.id,
      seller_organization_id: listing.organization_id,
      total_amount: totalAmount,
      quantity: quantity,
      unit_price: Number(listing.price),
      delivery_address: deliveryAddress,
      notes: notes || undefined
    });

    setIsLoading(false);

    if (!result.error) {
      onClose();
      // Reset form
      setQuantity(1);
      setDeliveryAddress("");
      setNotes("");
    }
  };

  const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Number(e.target.value);
    const maxQuantity = listing?.quantity || 1;
    
    if (value > maxQuantity) {
      setQuantity(maxQuantity);
      toast({
        title: "Quantité ajustée",
        description: `La quantité a été ajustée à ${maxQuantity} ${listing?.unit || ''} (maximum disponible)`,
        variant: "default"
      });
    } else if (value < 1) {
      setQuantity(1);
    } else {
      setQuantity(value);
    }
  };

  const totalAmount = listing ? quantity * Number(listing.price) : 0;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Passer une commande</DialogTitle>
        </DialogHeader>
        
        {listing && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="bg-muted/50 p-4 rounded-lg">
              <h3 className="font-semibold mb-2">{listing.title}</h3>
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="secondary">{listing.product_type}</Badge>
                <span className="text-sm text-muted-foreground">
                  Prix: {listing.price} FCFA/{listing.unit}
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                Quantité disponible: {listing.quantity} {listing.unit}
              </p>
            </div>

            <div>
              <Label htmlFor="quantity">Quantité désirée</Label>
              <div className="flex items-center gap-2 mt-1">
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  max={listing.quantity}
                  value={quantity}
                  onChange={handleQuantityChange}
                  className="flex-1"
                />
                <span className="text-sm text-muted-foreground">
                  {listing.unit}
                </span>
              </div>
            </div>

            <div>
              <Label htmlFor="delivery">Adresse de livraison *</Label>
              <Textarea
                id="delivery"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Entrez l'adresse complète de livraison"
                className="mt-1"
                rows={2}
              />
            </div>

            <div>
              <Label htmlFor="notes">Notes (optionnel)</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Informations supplémentaires pour le vendeur"
                className="mt-1"
                rows={2}
              />
            </div>

            <div className="bg-primary/10 p-3 rounded-lg">
              <div className="flex justify-between items-center text-sm">
                <span>Quantité:</span>
                <span>{quantity} {listing.unit}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span>Prix unitaire:</span>
                <span>{listing.price} FCFA</span>
              </div>
              <div className="flex justify-between items-center font-semibold text-base border-t pt-2 mt-2">
                <span>Total:</span>
                <span>{totalAmount.toLocaleString()} FCFA</span>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <Button 
                type="button" 
                variant="outline" 
                onClick={onClose}
                disabled={isLoading}
                className="flex-1"
              >
                Annuler
              </Button>
              <Button 
                type="submit" 
                disabled={isLoading}
                className="flex-1 gradient-primary text-white"
              >
                {isLoading ? "Commande..." : "Commander"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};