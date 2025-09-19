-- Créer la table pour les corrections d'admin
CREATE TABLE public.admin_corrections (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_id UUID NOT NULL,
  order_id UUID NOT NULL,
  correction_type TEXT NOT NULL CHECK (correction_type IN ('stock_reinject', 'order_history_update', 'status_correction')),
  previous_values JSONB,
  new_values JSONB,
  reason TEXT NOT NULL,
  internal_comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.admin_corrections ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Admins can view all corrections" 
ON public.admin_corrections 
FOR SELECT 
USING (current_user_has_role('admin'::app_role));

CREATE POLICY "Admins can create corrections" 
ON public.admin_corrections 
FOR INSERT 
WITH CHECK (current_user_has_role('admin'::app_role) AND admin_id = auth.uid());

-- Fonction pour corriger les commandes par l'admin
CREATE OR REPLACE FUNCTION public.admin_correct_order(
  p_order_id UUID,
  p_correction_type TEXT,
  p_reason TEXT,
  p_internal_comment TEXT DEFAULT NULL,
  p_new_status order_status_enum DEFAULT NULL,
  p_stock_adjustment INTEGER DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  current_order RECORD;
  previous_values JSONB;
  new_values JSONB;
BEGIN
  -- Vérifier que l'utilisateur est admin
  IF NOT current_user_has_role('admin'::app_role) THEN
    RETURN json_build_object('success', false, 'error', 'Accès non autorisé');
  END IF;
  
  -- Récupérer la commande actuelle
  SELECT * INTO current_order FROM public.orders WHERE id = p_order_id;
  
  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Commande introuvable');
  END IF;
  
  -- Sauvegarder les valeurs précédentes
  previous_values := jsonb_build_object(
    'status', current_order.status,
    'total_amount', current_order.total_amount,
    'quantity', current_order.quantity,
    'updated_at', current_order.updated_at
  );
  
  -- Traiter selon le type de correction
  CASE p_correction_type
    WHEN 'status_correction' THEN
      IF p_new_status IS NOT NULL THEN
        UPDATE public.orders 
        SET status = p_new_status, updated_at = NOW()
        WHERE id = p_order_id;
        
        new_values := jsonb_build_object('status', p_new_status, 'updated_at', NOW());
      END IF;
      
    WHEN 'stock_reinject' THEN
      IF p_stock_adjustment IS NOT NULL AND current_order.listing_id IS NOT NULL THEN
        UPDATE public.listings 
        SET stock_available = stock_available + p_stock_adjustment
        WHERE id = current_order.listing_id;
        
        new_values := jsonb_build_object('stock_adjustment', p_stock_adjustment);
      END IF;
      
    ELSE
      RETURN json_build_object('success', false, 'error', 'Type de correction invalide');
  END CASE;
  
  -- Enregistrer la correction
  INSERT INTO public.admin_corrections (
    admin_id, order_id, correction_type, previous_values, new_values, 
    reason, internal_comment
  ) VALUES (
    auth.uid(), p_order_id, p_correction_type, previous_values, new_values,
    p_reason, p_internal_comment
  );
  
  RETURN json_build_object(
    'success', true, 
    'message', 'Correction appliquée avec succès',
    'correction_type', p_correction_type
  );
END;
$$;

-- Vue pour supervision admin des commandes
CREATE OR REPLACE VIEW public.admin_orders_supervision AS
SELECT 
  o.*,
  l.title AS listing_title,
  l.stock_available,
  l.stock_initial,
  org.name AS seller_name,
  profiles.full_name AS buyer_name,
  profiles.username AS buyer_username,
  -- Calculer les problèmes potentiels
  CASE 
    WHEN o.status = 'received' AND o.delivered_at IS NULL THEN 'missing_delivery_date'
    WHEN o.status = 'delivered' AND o.received_at IS NOT NULL THEN 'early_confirmation'
    WHEN l.stock_available < 0 THEN 'negative_stock'
    ELSE NULL
  END AS potential_issue
FROM public.orders o
LEFT JOIN public.listings l ON o.listing_id = l.id
LEFT JOIN public.organizations org ON o.seller_organization_id = org.id
LEFT JOIN public.profiles ON o.buyer_id = profiles.user_id;

-- Créer une politique pour la vue (admins seulement)
CREATE POLICY "Admins can view order supervision" 
ON public.admin_orders_supervision 
FOR SELECT 
USING (current_user_has_role('admin'::app_role));