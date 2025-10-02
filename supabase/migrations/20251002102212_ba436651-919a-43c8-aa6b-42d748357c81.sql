-- =========================================
-- CORRECTION CRITIQUE : Fuite de données personnelles via RLS
-- =========================================

-- 1. SUPPRIMER la politique trop permissive qui expose email et téléphone
DROP POLICY IF EXISTS "Organization members can view basic member info" ON public.profiles;

-- 2. Créer une fonction sécurisée qui retourne UNIQUEMENT les données non-sensibles
-- pour les membres d'organisation
CREATE OR REPLACE FUNCTION public.get_organization_member_info(p_organization_id uuid)
RETURNS TABLE(user_id uuid, username text, avatar_url text, full_name text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Vérifier que l'utilisateur est authentifié
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- Vérifier que l'utilisateur est membre de l'organisation
  IF NOT is_org_member(p_organization_id) THEN
    RAISE EXCEPTION 'Access denied: not a member of this organization';
  END IF;

  -- Retourner UNIQUEMENT les champs non-sensibles des membres
  RETURN QUERY
  SELECT 
    p.user_id,
    p.username,
    p.avatar_url,
    p.full_name
  FROM public.profiles p
  INNER JOIN public.organization_members om ON om.user_id = p.user_id
  WHERE om.organization_id = p_organization_id
  ORDER BY p.username;
END;
$$;

-- 3. Audit log de la correction critique
DO $$
BEGIN
  PERFORM public.create_audit_log(
    NULL::uuid,
    'critical_security_fix',
    'profiles',
    NULL,
    NULL,
    jsonb_build_object(
      'vulnerability', 'PII exposure via RLS policy',
      'action', 'Removed permissive RLS policy and created secure function',
      'changes', ARRAY[
        'Dropped "Organization members can view basic member info" policy',
        'Created get_organization_member_info() function with column-level filtering',
        'Email and whatsapp_phone no longer accessible to organization members'
      ]
    ),
    'critical',
    jsonb_build_object('source', 'security_fix', 'timestamp', now())
  );
END $$;