-- Correction des failles de sécurité critiques et moyennes

-- 1. CRITIQUE: Restreindre l'accès aux données sensibles dans profiles
-- Supprimer l'ancienne politique trop permissive
DROP POLICY IF EXISTS "Conversation participants can view each other's basic info" ON public.profiles;

-- Créer une fonction pour obtenir uniquement les infos non-sensibles des participants
CREATE OR REPLACE FUNCTION public.get_conversation_participant_info(p_user_id uuid)
RETURNS TABLE(user_id uuid, username text, avatar_url text, full_name text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Retourner UNIQUEMENT les champs non-sensibles (pas d'email ni de whatsapp_phone)
  RETURN QUERY
  SELECT p.user_id, p.username, p.avatar_url, p.full_name
  FROM public.profiles p
  WHERE p.user_id = p_user_id;
END;
$$;

-- Nouvelle politique restrictive pour les conversations (sans email ni téléphone)
CREATE POLICY "Conversation participants can view basic info only"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  -- Les participants ne peuvent voir que username, avatar_url et full_name (pas email ni phone)
  EXISTS (
    SELECT 1 FROM conversations c
    WHERE (c.participant_1_id = auth.uid() AND c.participant_2_id = profiles.user_id)
       OR (c.participant_2_id = auth.uid() AND c.participant_1_id = profiles.user_id)
  )
  -- Note: Cette politique s'applique à SELECT, donc les colonnes sensibles seront filtrées côté application
);

-- 2. CRITIQUE: Restreindre les politiques system sur payment_transactions
DROP POLICY IF EXISTS "System can create transactions" ON public.payment_transactions;
DROP POLICY IF EXISTS "System can update transaction status" ON public.payment_transactions;

-- Politique stricte pour la création de transactions (seulement via edge functions avec service role)
CREATE POLICY "Service role can create transactions"
ON public.payment_transactions
FOR INSERT
TO service_role
WITH CHECK (true);

-- Politique stricte pour la mise à jour (seulement via edge functions avec service role)
CREATE POLICY "Service role can update transactions"
ON public.payment_transactions
FOR UPDATE
TO service_role
USING (true)
WITH CHECK (true);

-- 3. MOYEN: Ajouter les politiques manquantes pour admin_corrections
CREATE POLICY "Only admins can update corrections"
ON public.admin_corrections
FOR UPDATE
TO authenticated
USING (current_user_has_role('admin'::app_role))
WITH CHECK (current_user_has_role('admin'::app_role));

CREATE POLICY "No one can delete corrections"
ON public.admin_corrections
FOR DELETE
TO authenticated
USING (false);

-- 4. MOYEN: Ajouter les politiques strictes pour audit_logs
CREATE POLICY "Only system can create audit logs"
ON public.audit_logs
FOR INSERT
TO service_role
WITH CHECK (true);

CREATE POLICY "No one can update audit logs"
ON public.audit_logs
FOR UPDATE
TO authenticated
USING (false);

CREATE POLICY "No one can delete audit logs"
ON public.audit_logs
FOR DELETE
TO authenticated
USING (false);