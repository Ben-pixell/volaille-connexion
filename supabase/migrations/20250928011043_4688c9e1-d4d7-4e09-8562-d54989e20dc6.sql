-- Améliorer la fonction admin pour inclure les notifications aux membres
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
  org_name text;
  member_record RECORD;
BEGIN
  -- Only admins can call
  IF NOT current_user_has_role('admin'::app_role) THEN
    RETURN json_build_object('success', false, 'error', 'Accès non autorisé');
  END IF;

  -- Validate status
  IF NOT (p_new_status = ANY(allowed_status)) THEN
    RETURN json_build_object('success', false, 'error', 'Statut invalide');
  END IF;

  -- Get organization name
  SELECT name INTO org_name FROM public.organizations WHERE id = p_org_id;
  
  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Organisation introuvable');
  END IF;

  -- Update organization status
  UPDATE public.organizations
  SET status = p_new_status, updated_at = now()
  WHERE id = p_org_id;

  -- Notify all organization members about the status change
  IF p_new_status = 'suspended' THEN
    FOR member_record IN 
      SELECT user_id FROM public.organization_members 
      WHERE organization_id = p_org_id
    LOOP
      INSERT INTO public.notifications (
        user_id, 
        title, 
        message, 
        type, 
        metadata
      ) VALUES (
        member_record.user_id,
        'Organisation suspendue',
        'Votre organisation "' || org_name || '" a été suspendue par l''administration. Vous ne pouvez plus créer d''annonces ni recevoir de nouvelles commandes.',
        'org_suspended',
        jsonb_build_object('organization_id', p_org_id, 'organization_name', org_name)
      );
    END LOOP;
  ELSIF p_new_status = 'active' THEN
    FOR member_record IN 
      SELECT user_id FROM public.organization_members 
      WHERE organization_id = p_org_id
    LOOP
      INSERT INTO public.notifications (
        user_id, 
        title, 
        message, 
        type, 
        metadata
      ) VALUES (
        member_record.user_id,
        'Organisation réactivée',
        'Votre organisation "' || org_name || '" a été réactivée. Vous pouvez à nouveau créer des annonces et recevoir des commandes.',
        'org_reactivated',
        jsonb_build_object('organization_id', p_org_id, 'organization_name', org_name)
      );
    END LOOP;
  END IF;

  RETURN json_build_object('success', true);
END;
$$;