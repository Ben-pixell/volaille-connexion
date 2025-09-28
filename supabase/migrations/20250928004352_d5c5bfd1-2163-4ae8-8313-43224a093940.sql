-- Supprimer les anciennes politiques UPDATE conflictuelles
DROP POLICY IF EXISTS "Admins can update organization status" ON public.organizations;
DROP POLICY IF EXISTS "Owners and admins can update organizations" ON public.organizations;

-- Créer une nouvelle politique UPDATE plus claire
CREATE POLICY "Organization updates" ON public.organizations
FOR UPDATE USING (
  -- Les admins système peuvent tout modifier
  current_user_has_role('admin'::app_role) OR
  -- Les propriétaires/admins d'organisation peuvent modifier leur org
  has_org_role(id, ARRAY['owner'::membership_role, 'admin'::membership_role])
);