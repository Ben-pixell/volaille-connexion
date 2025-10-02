-- =========================================
-- CORRECTION DE SÉCURITÉ : Table profiles
-- =========================================

-- 1. Sécuriser la fonction get_user_minimal_info
-- Exiger une authentification pour chercher des utilisateurs
DROP FUNCTION IF EXISTS public.get_user_minimal_info(text);

CREATE OR REPLACE FUNCTION public.get_user_minimal_info(search_term text DEFAULT NULL)
RETURNS TABLE(user_id uuid, username text, avatar_url text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- SÉCURITÉ: Exiger une authentification
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  RETURN QUERY
  SELECT p.user_id, p.username, p.avatar_url
  FROM public.profiles p
  WHERE 
    CASE 
      WHEN search_term IS NOT NULL THEN
        p.username ILIKE '%' || search_term || '%'
      ELSE
        true
    END
  ORDER BY p.username
  LIMIT 50;
END;
$$;

-- 2. Nettoyer les politiques RLS dupliquées sur profiles
DROP POLICY IF EXISTS "Users can view own profile only" ON public.profiles;

-- Garder uniquement la politique complète et bien nommée
-- "Users can view their own full profile" reste active

-- 3. Ajouter une politique pour permettre aux membres d'organisation 
-- de voir les infos de base des autres membres (pour la messagerie)
CREATE POLICY "Organization members can view basic member info"
ON public.profiles
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.organization_members om1
    JOIN public.organization_members om2 ON om1.organization_id = om2.organization_id
    WHERE om1.user_id = auth.uid()
    AND om2.user_id = profiles.user_id
  )
);

-- 4. Audit log de la correction
DO $$
BEGIN
  PERFORM public.create_audit_log(
    NULL::uuid,
    'security_hardening',
    'profiles',
    NULL,
    NULL,
    jsonb_build_object(
      'action', 'secured_user_search_function',
      'changes', ARRAY[
        'Added authentication requirement to get_user_minimal_info()',
        'Removed duplicate RLS policy',
        'Added organization member visibility policy'
      ]
    ),
    'info',
    jsonb_build_object('source', 'security_fix', 'timestamp', now())
  );
END $$;