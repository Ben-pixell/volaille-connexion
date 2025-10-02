-- CORRECTION CRITIQUE: Bloquer complètement l'accès aux données sensibles via conversations

-- 1. Supprimer la politique qui expose les données sensibles
DROP POLICY IF EXISTS "Conversation participants see minimal info" ON public.profiles;

-- 2. Créer une fonction sécurisée pour obtenir les profils des conversations
CREATE OR REPLACE FUNCTION public.get_conversation_profiles(p_user_ids uuid[])
RETURNS TABLE(
  user_id uuid,
  username text,
  avatar_url text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Vérifier que l'utilisateur est authentifié
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- Retourner UNIQUEMENT les champs non-sensibles
  -- Ne JAMAIS exposer email, whatsapp_phone, full_name via cette fonction
  RETURN QUERY
  SELECT 
    p.user_id,
    p.username,
    p.avatar_url
  FROM public.profiles p
  WHERE p.user_id = ANY(p_user_ids);
END;
$$;

COMMENT ON FUNCTION public.get_conversation_profiles IS 'Returns only minimal non-sensitive user information for conversation participants. Never exposes email, phone, or full name.';

-- 3. Les utilisateurs ne peuvent voir QUE leur propre profil complet
-- Les autres profils doivent être accessibles UNIQUEMENT via les fonctions RPC sécurisées
CREATE POLICY "Users can only view their own full profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- 4. Créer une vue publique pour les données vraiment publiques (si nécessaire)
DROP VIEW IF EXISTS public.public_profiles;

CREATE VIEW public.public_profiles 
WITH (security_invoker = true)
AS
SELECT 
  user_id,
  username,
  avatar_url,
  city,
  created_at
FROM public.profiles;

COMMENT ON VIEW public.public_profiles IS 'Public view of profiles exposing only non-sensitive information. Email and phone numbers are NEVER exposed here.';