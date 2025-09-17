-- Améliorer le trigger de mise à jour du stock pour mieux gérer les quantités
CREATE OR REPLACE FUNCTION public.update_stock_on_order_received()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  stock_quantity INTEGER;
BEGIN
  -- Si le statut passe à 'received', décrémenter le stock disponible
  IF NEW.status = 'received' AND OLD.status != 'received' AND NEW.listing_id IS NOT NULL THEN
    -- Déterminer la quantité à décrémenter
    stock_quantity := COALESCE(NEW.quantity, 1);
    
    -- Si quantity est NULL, essayer d'estimer depuis total_amount et unit_price
    IF NEW.quantity IS NULL AND NEW.unit_price IS NOT NULL AND NEW.unit_price > 0 THEN
      stock_quantity := ROUND(NEW.total_amount / NEW.unit_price)::INTEGER;
    END IF;
    
    UPDATE public.listings 
    SET stock_available = GREATEST(0, stock_available - stock_quantity)
    WHERE id = NEW.listing_id;
    
    -- Log pour débogage
    RAISE LOG 'Stock updated for listing %: decreased by % (order %)', NEW.listing_id, stock_quantity, NEW.id;
  END IF;
  
  -- Si le statut revient d'un état reçu (annulation tardive), remettre le stock
  IF OLD.status = 'received' AND NEW.status != 'received' AND NEW.listing_id IS NOT NULL THEN
    stock_quantity := COALESCE(NEW.quantity, 1);
    
    -- Si quantity est NULL, essayer d'estimer depuis total_amount et unit_price
    IF NEW.quantity IS NULL AND NEW.unit_price IS NOT NULL AND NEW.unit_price > 0 THEN
      stock_quantity := ROUND(NEW.total_amount / NEW.unit_price)::INTEGER;
    END IF;
    
    UPDATE public.listings 
    SET stock_available = stock_available + stock_quantity
    WHERE id = NEW.listing_id;
    
    -- Log pour débogage
    RAISE LOG 'Stock restored for listing %: increased by % (order %)', NEW.listing_id, stock_quantity, NEW.id;
  END IF;
  
  RETURN NEW;
END;
$function$;