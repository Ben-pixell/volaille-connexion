-- Ajouter les colonnes stock aux listings
ALTER TABLE public.listings 
ADD COLUMN stock_initial integer DEFAULT 0,
ADD COLUMN stock_available integer DEFAULT 0;

-- Fonction pour mettre à jour le stock quand une commande est confirmée
CREATE OR REPLACE FUNCTION public.update_stock_on_order_received()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  -- Si le statut passe à 'received', décrémenter le stock disponible
  IF NEW.status = 'received' AND OLD.status != 'received' AND NEW.listing_id IS NOT NULL THEN
    UPDATE public.listings 
    SET stock_available = GREATEST(0, stock_available - COALESCE(NEW.quantity, 1))
    WHERE id = NEW.listing_id;
  END IF;
  
  -- Si le statut revient d'un état reçu (annulation tardive), remettre le stock
  IF OLD.status = 'received' AND NEW.status != 'received' AND NEW.listing_id IS NOT NULL THEN
    UPDATE public.listings 
    SET stock_available = stock_available + COALESCE(NEW.quantity, 1)
    WHERE id = NEW.listing_id;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Créer le trigger sur la table orders
CREATE TRIGGER trigger_update_stock_on_order_received
  AFTER UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.update_stock_on_order_received();

-- Initialiser le stock_available avec stock_initial pour les listings existants
UPDATE public.listings 
SET stock_available = quantity, stock_initial = quantity
WHERE stock_initial = 0 AND stock_available = 0;