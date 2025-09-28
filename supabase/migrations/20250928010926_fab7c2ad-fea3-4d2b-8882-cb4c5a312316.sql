-- Modifier la politique des annonces pour masquer celles des organisations suspendues
DROP POLICY IF EXISTS "Anyone can view available listings" ON public.listings;

CREATE POLICY "Anyone can view available listings from active orgs" 
ON public.listings 
FOR SELECT 
USING (
  availability = true 
  AND EXISTS (
    SELECT 1 FROM public.organizations o 
    WHERE o.id = listings.organization_id 
    AND o.status = 'active'
  )
);

-- Créer une nouvelle politique pour les éleveurs uniquement sur leurs propres annonces
CREATE POLICY "Breeders can view their own listings regardless of org status" 
ON public.listings 
FOR SELECT 
USING (
  current_user_has_role('eleveur'::app_role) 
  AND is_org_member(organization_id)
);

-- Modifier la politique de création pour empêcher les nouvelles annonces si suspendu
DROP POLICY IF EXISTS "Breeders can create listings" ON public.listings;

CREATE POLICY "Breeders can create listings in active orgs" 
ON public.listings 
FOR INSERT 
WITH CHECK (
  current_user_has_role('eleveur'::app_role) 
  AND is_org_member(organization_id)
  AND EXISTS (
    SELECT 1 FROM public.organizations o 
    WHERE o.id = listings.organization_id 
    AND o.status = 'active'
  )
);

-- Modifier la politique de mise à jour
DROP POLICY IF EXISTS "Breeders can update their listings" ON public.listings;

CREATE POLICY "Breeders can update their listings in active orgs" 
ON public.listings 
FOR UPDATE 
USING (
  current_user_has_role('eleveur'::app_role) 
  AND is_org_member(organization_id)
  AND EXISTS (
    SELECT 1 FROM public.organizations o 
    WHERE o.id = listings.organization_id 
    AND o.status = 'active'
  )
);

-- Empêcher les nouvelles commandes pour les organisations suspendues
DROP POLICY IF EXISTS "Buyers can create orders" ON public.orders;

CREATE POLICY "Buyers can create orders for active orgs" 
ON public.orders 
FOR INSERT 
WITH CHECK (
  buyer_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.organizations o 
    WHERE o.id = orders.seller_organization_id 
    AND o.status = 'active'
  )
);