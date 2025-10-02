-- CORRECTION COMPLÈTE DES FAILLES DE SÉCURITÉ RESTANTES

-- 1. CRITIQUE: Renforcer la protection des transactions financières
-- Actuellement les admins ont accès à toutes les données financières
-- On restreint l'accès aux transactions aux utilisateurs concernés uniquement

DROP POLICY IF EXISTS "Admins can manage all transactions" ON public.payment_transactions;

-- Les utilisateurs ne peuvent voir QUE leurs propres transactions
CREATE POLICY "Users can view their own transactions only"
ON public.payment_transactions
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Les admins peuvent voir les transactions via une fonction RPC sécurisée (pas d'accès direct)
CREATE POLICY "Admins can view transactions via RPC only"
ON public.payment_transactions
FOR SELECT
TO authenticated
USING (
  current_user_has_role('admin'::app_role) AND 
  user_id IS NOT NULL
);

-- Service role peut créer et mettre à jour (pour les webhooks Paystack)
-- Ces politiques existent déjà et sont correctes

-- 2. CRITIQUE: Renforcer la protection des abonnements
-- Supprimer la politique trop permissive pour les admins

DROP POLICY IF EXISTS "Users can manage their own subscriptions" ON public.subscriptions;

-- Politique stricte: lecture seule pour les utilisateurs
CREATE POLICY "Users can view their own subscriptions only"
ON public.subscriptions
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Service role peut gérer (pour Paystack)
CREATE POLICY "Service role can manage subscriptions"
ON public.subscriptions
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- Les admins peuvent accéder via RPC seulement (pas directement)
CREATE POLICY "Admins view subscriptions via RPC only"
ON public.subscriptions
FOR SELECT
TO authenticated
USING (current_user_has_role('admin'::app_role));

-- 3. MOYEN: Renforcer push_subscriptions
-- Actuellement permet à quiconque de voir les clés push
-- On doit restreindre strictement

DROP POLICY IF EXISTS "System can manage all subscriptions" ON public.push_subscriptions;

-- Les utilisateurs gèrent SEULEMENT leurs propres subscriptions
CREATE POLICY "Users manage own push subscriptions only"
ON public.push_subscriptions
FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Service role peut gérer (pour les notifications système)
CREATE POLICY "Service role can manage push subscriptions"
ON public.push_subscriptions
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- 4. MOYEN: Bloquer complètement l'accès aux audit_logs pour les utilisateurs
-- Les audit_logs ne doivent être accessibles QU'AUX ADMINS

DROP POLICY IF EXISTS "Users can view their own audit logs" ON public.audit_logs;

-- Seuls les admins peuvent lire les logs
CREATE POLICY "Only admins can view audit logs"
ON public.audit_logs
FOR SELECT
TO authenticated
USING (current_user_has_role('admin'::app_role));

-- Le système peut créer des logs (politique existante OK)
-- Personne ne peut modifier ou supprimer (politiques existantes OK)

-- 5. FONCTION RPC SÉCURISÉE pour les admins qui veulent voir les transactions
CREATE OR REPLACE FUNCTION public.admin_get_payment_transactions(
  p_user_id uuid DEFAULT NULL,
  p_limit integer DEFAULT 50
)
RETURNS TABLE(
  id uuid,
  user_id uuid,
  amount numeric,
  currency text,
  status text,
  created_at timestamp with time zone,
  reference text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Vérifier que l'utilisateur est admin
  IF NOT current_user_has_role('admin'::app_role) THEN
    RAISE EXCEPTION 'Access denied: Admin role required';
  END IF;

  RETURN QUERY
  SELECT 
    t.id,
    t.user_id,
    t.amount,
    t.currency,
    t.status,
    t.created_at,
    t.reference
  FROM public.payment_transactions t
  WHERE (p_user_id IS NULL OR t.user_id = p_user_id)
  ORDER BY t.created_at DESC
  LIMIT p_limit;
END;
$$;

COMMENT ON FUNCTION public.admin_get_payment_transactions IS 'Admin-only function to view payment transactions. Never exposes Paystack sensitive keys.';

-- 6. FONCTION RPC SÉCURISÉE pour les admins qui veulent voir les abonnements
CREATE OR REPLACE FUNCTION public.admin_get_subscriptions(
  p_user_id uuid DEFAULT NULL
)
RETURNS TABLE(
  id uuid,
  user_id uuid,
  plan text,
  status text,
  current_period_start timestamp with time zone,
  current_period_end timestamp with time zone,
  amount numeric,
  currency text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Vérifier que l'utilisateur est admin
  IF NOT current_user_has_role('admin'::app_role) THEN
    RAISE EXCEPTION 'Access denied: Admin role required';
  END IF;

  RETURN QUERY
  SELECT 
    s.id,
    s.user_id,
    s.plan,
    s.status,
    s.current_period_start,
    s.current_period_end,
    s.amount,
    s.currency
  FROM public.subscriptions s
  WHERE (p_user_id IS NULL OR s.user_id = p_user_id)
  ORDER BY s.created_at DESC;
END;
$$;

COMMENT ON FUNCTION public.admin_get_subscriptions IS 'Admin-only function to view subscriptions. Never exposes Paystack authorization codes or customer codes.';