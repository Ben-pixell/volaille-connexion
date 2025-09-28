-- Permettre aux utilisateurs de voir toutes les organisations publiques/actives
CREATE POLICY "Anyone can view active organizations for reviews"
ON public.organizations
FOR SELECT
USING (status = 'active');

-- Créer une fonction pour vérifier si un utilisateur peut évaluer une organisation
CREATE OR REPLACE FUNCTION public.can_user_review_organization(user_id_param UUID, org_id_param UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Vérifier si l'utilisateur a eu au moins une commande reçue avec cette organisation
  RETURN EXISTS (
    SELECT 1
    FROM public.orders o
    WHERE o.buyer_id = user_id_param 
    AND o.seller_organization_id = org_id_param
    AND o.status = 'received'
  );
END;
$$;