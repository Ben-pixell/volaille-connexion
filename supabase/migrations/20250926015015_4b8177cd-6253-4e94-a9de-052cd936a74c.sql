-- Amélioration des alertes de stock intelligentes
-- Ajouter des colonnes pour l'analyse des tendances

-- Table pour l'historique des mouvements de stock
CREATE TABLE IF NOT EXISTS public.stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid REFERENCES public.listings(id) ON DELETE CASCADE,
  movement_type text NOT NULL CHECK (movement_type IN ('sale', 'restock', 'adjustment', 'return')),
  quantity_change integer NOT NULL,
  previous_quantity integer NOT NULL,
  new_quantity integer NOT NULL,
  order_id uuid REFERENCES public.orders(id),
  reason text,
  created_at timestamp with time zone DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;

-- Policies for stock_movements
CREATE POLICY "Organization members can view their stock movements"
ON public.stock_movements
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.listings l
    WHERE l.id = listing_id
    AND is_org_member(l.organization_id)
  )
);

CREATE POLICY "System can create stock movements"
ON public.stock_movements
FOR INSERT
WITH CHECK (true);

-- Enable realtime for stock movements
ALTER TABLE public.stock_movements REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.stock_movements;

-- Fonction pour enregistrer les mouvements de stock
CREATE OR REPLACE FUNCTION public.log_stock_movement()
RETURNS TRIGGER AS $$
BEGIN
  -- Enregistrer le mouvement si le stock a changé
  IF OLD.stock_available IS DISTINCT FROM NEW.stock_available THEN
    INSERT INTO public.stock_movements (
      listing_id, 
      movement_type, 
      quantity_change, 
      previous_quantity, 
      new_quantity,
      reason
    ) VALUES (
      NEW.id,
      CASE 
        WHEN NEW.stock_available > OLD.stock_available THEN 'restock'
        WHEN NEW.stock_available < OLD.stock_available THEN 'sale'
        ELSE 'adjustment'
      END,
      NEW.stock_available - COALESCE(OLD.stock_available, 0),
      COALESCE(OLD.stock_available, 0),
      NEW.stock_available,
      'Automatic stock update'
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Créer le trigger pour l'historique des mouvements
DROP TRIGGER IF EXISTS log_stock_movement_trigger ON public.listings;
CREATE TRIGGER log_stock_movement_trigger
  AFTER UPDATE OF stock_available ON public.listings
  FOR EACH ROW
  EXECUTE FUNCTION public.log_stock_movement();

-- Améliorer la fonction d'alertes avec une logique plus intelligente
CREATE OR REPLACE FUNCTION public.check_and_create_stock_alerts()
RETURNS TRIGGER AS $$
DECLARE
  recent_sales_count INTEGER;
  avg_daily_consumption NUMERIC;
  days_until_stockout INTEGER;
BEGIN
  -- Calculer les ventes récentes (30 derniers jours)
  SELECT COUNT(*) INTO recent_sales_count
  FROM public.orders o
  WHERE o.listing_id = NEW.id 
  AND o.status = 'received'
  AND o.created_at >= NOW() - INTERVAL '30 days';
  
  -- Calculer la consommation moyenne quotidienne
  IF recent_sales_count > 0 THEN
    SELECT SUM(COALESCE(o.quantity, 1))::NUMERIC / 30 INTO avg_daily_consumption
    FROM public.orders o
    WHERE o.listing_id = NEW.id 
    AND o.status = 'received'
    AND o.created_at >= NOW() - INTERVAL '30 days';
  ELSE
    avg_daily_consumption := 0;
  END IF;

  -- Résoudre les anciennes alertes si le stock s'améliore
  IF NEW.stock_available > COALESCE(OLD.stock_available, 0) THEN
    UPDATE public.stock_alerts 
    SET is_resolved = true, resolved_at = now()
    WHERE listing_id = NEW.id AND is_resolved = false;
  END IF;

  -- Alerte stock négatif (priorité critique)
  IF NEW.stock_available < 0 AND (OLD.stock_available IS NULL OR OLD.stock_available >= 0) THEN
    INSERT INTO public.stock_alerts (listing_id, alert_type, current_value)
    VALUES (NEW.id, 'negative_stock', NEW.stock_available);
  END IF;
  
  -- Alerte stock épuisé
  IF NEW.stock_available = 0 AND (OLD.stock_available IS NULL OR OLD.stock_available > 0) THEN
    INSERT INTO public.stock_alerts (listing_id, alert_type, current_value)
    VALUES (NEW.id, 'out_of_stock', NEW.stock_available);
  END IF;
  
  -- Alerte intelligente basée sur les tendances de vente
  IF NEW.stock_available > 0 AND avg_daily_consumption > 0 THEN
    days_until_stockout := FLOOR(NEW.stock_available / avg_daily_consumption);
    
    -- Alerte si épuisement prévu dans les 7 prochains jours avec historique de ventes
    IF days_until_stockout <= 7 AND recent_sales_count >= 3 THEN
      INSERT INTO public.stock_alerts (listing_id, alert_type, current_value, threshold_value)
      VALUES (NEW.id, 'low_stock', NEW.stock_available, days_until_stockout)
      ON CONFLICT DO NOTHING;
    END IF;
  ELSIF NEW.stock_available > 0 AND NEW.stock_initial > 0 THEN
    -- Fallback sur l'ancien système de pourcentage si pas assez d'historique
    IF NEW.stock_available <= (NEW.stock_initial * 0.1) AND 
       (OLD.stock_available IS NULL OR OLD.stock_available > (NEW.stock_initial * 0.1)) THEN
      INSERT INTO public.stock_alerts (listing_id, alert_type, current_value, threshold_value)
      VALUES (NEW.id, 'low_stock', NEW.stock_available, NEW.stock_initial);
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;