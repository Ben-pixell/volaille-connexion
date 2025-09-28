-- Create admin RPC to update organization status
CREATE OR REPLACE FUNCTION public.admin_set_organization_status(
  p_org_id uuid,
  p_new_status text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
as $$
DECLARE
  allowed_status text[] := ARRAY['active','suspended','pending'];
BEGIN
  -- Only admins can call
  IF NOT current_user_has_role('admin'::app_role) THEN
    RETURN json_build_object('success', false, 'error', 'Accès non autorisé');
  END IF;

  -- Validate status
  IF NOT (p_new_status = ANY(allowed_status)) THEN
    RETURN json_build_object('success', false, 'error', 'Statut invalide');
  END IF;

  UPDATE public.organizations
  SET status = p_new_status, updated_at = now()
  WHERE id = p_org_id;

  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Organisation introuvable');
  END IF;

  RETURN json_build_object('success', true);
END;
$$;