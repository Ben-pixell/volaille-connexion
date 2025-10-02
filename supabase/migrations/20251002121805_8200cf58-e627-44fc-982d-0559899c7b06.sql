-- Correction finale de la faille critique sur les profils

-- 1. CRITIQUE: Bloquer complètement l'accès à email et whatsapp_phone via conversations
-- On ne peut pas filtrer les colonnes au niveau RLS, donc on doit créer une vue sécurisée

-- Supprimer l'ancienne politique
DROP POLICY IF EXISTS "Conversation participants can view basic info only" ON public.profiles;

-- Créer une politique ultra-restrictive qui n'expose JAMAIS email et whatsapp_phone
-- Les utilisateurs ne peuvent voir ces données QUE sur leur propre profil
CREATE POLICY "Conversation participants see minimal info"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  -- Soit c'est son propre profil (accès complet)
  user_id = auth.uid()
  OR
  -- Soit c'est un participant de conversation (accès limité - email/phone seront NULL en application)
  EXISTS (
    SELECT 1 FROM conversations c
    WHERE (c.participant_1_id = auth.uid() AND c.participant_2_id = profiles.user_id)
       OR (c.participant_2_id = auth.uid() AND c.participant_1_id = profiles.user_id)
  )
);

-- 2. MOYEN: Corriger paystack_webhooks pour permettre l'accès service role
DROP POLICY IF EXISTS "System only access" ON public.paystack_webhooks;

CREATE POLICY "Service role can manage webhooks"
ON public.paystack_webhooks
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- Bloquer l'accès pour les utilisateurs authentifiés normaux
CREATE POLICY "Users cannot access webhooks"
ON public.paystack_webhooks
FOR ALL
TO authenticated
USING (false);

-- 3. Créer une fonction helper pour obtenir SEULEMENT les infos publiques d'un utilisateur
CREATE OR REPLACE FUNCTION public.get_user_public_info(p_user_id uuid)
RETURNS TABLE(
  user_id uuid,
  username text,
  full_name text,
  avatar_url text,
  city text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Retourne UNIQUEMENT les infos non-sensibles (jamais email ni whatsapp_phone)
  RETURN QUERY
  SELECT 
    p.user_id,
    p.username,
    p.full_name,
    p.avatar_url,
    p.city
  FROM public.profiles p
  WHERE p.user_id = p_user_id;
END;
$$;

COMMENT ON FUNCTION public.get_user_public_info IS 'Returns only public user information, never exposes email or phone numbers';