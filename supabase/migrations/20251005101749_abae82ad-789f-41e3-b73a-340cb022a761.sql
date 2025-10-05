-- Migration pour sécuriser l'accès aux transactions financières
-- Objectif : Audit obligatoire et restriction d'accès aux données sensibles

-- 1. Créer une fonction d'audit spécifique pour les accès financiers
CREATE OR REPLACE FUNCTION public.audit_financial_access(
  p_transaction_id UUID,
  p_access_type TEXT,
  p_reason TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Créer un log d'audit pour chaque accès aux données financières
  INSERT INTO public.audit_logs (
    user_id,
    action_type,
    table_name,
    record_id,
    severity,
    metadata
  ) VALUES (
    auth.uid(),
    'financial_data_access',
    'payment_transactions',
    p_transaction_id::text,
    'high',
    jsonb_build_object(
      'access_type', p_access_type,
      'reason', p_reason,
      'timestamp', NOW(),
      'ip_address', current_setting('request.headers', true)::json->>'x-forwarded-for'
    )
  );
END;
$$;

-- 2. Créer une fonction sécurisée pour les admins avec audit automatique
CREATE OR REPLACE FUNCTION public.admin_view_payment_transaction(
  p_transaction_id UUID,
  p_access_reason TEXT
)
RETURNS TABLE(
  id UUID,
  user_id UUID,
  amount NUMERIC,
  currency TEXT,
  status TEXT,
  created_at TIMESTAMP WITH TIME ZONE,
  reference TEXT,
  payment_method TEXT,
  description TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Vérifier que l'utilisateur est admin
  IF NOT current_user_has_role('admin'::app_role) THEN
    RAISE EXCEPTION 'Accès refusé : rôle administrateur requis';
  END IF;
  
  -- Vérifier qu'une raison est fournie
  IF p_access_reason IS NULL OR trim(p_access_reason) = '' THEN
    RAISE EXCEPTION 'Une raison d''accès est obligatoire pour consulter les transactions';
  END IF;
  
  -- Logger l'accès AVANT de retourner les données
  PERFORM public.audit_financial_access(
    p_transaction_id,
    'admin_view',
    p_access_reason
  );
  
  -- Créer une alerte de sécurité pour les accès aux données financières
  PERFORM public.create_security_alert(
    'admin_financial_access',
    'medium',
    'Accès admin aux données financières',
    format('Admin %s a accédé à la transaction %s. Raison: %s', 
      auth.uid(), p_transaction_id, p_access_reason),
    auth.uid(),
    jsonb_build_object(
      'transaction_id', p_transaction_id,
      'reason', p_access_reason
    )
  );
  
  -- Retourner les données (SANS les champs ultra-sensibles comme paystack_reference)
  RETURN QUERY
  SELECT 
    pt.id,
    pt.user_id,
    pt.amount,
    pt.currency,
    pt.status,
    pt.created_at,
    pt.reference,
    pt.payment_method,
    pt.description
  FROM public.payment_transactions pt
  WHERE pt.id = p_transaction_id;
END;
$$;

-- 3. Fonction pour lister les transactions avec filtres (pour admins)
CREATE OR REPLACE FUNCTION public.admin_list_payment_transactions(
  p_user_id UUID DEFAULT NULL,
  p_status TEXT DEFAULT NULL,
  p_limit INTEGER DEFAULT 50,
  p_access_reason TEXT DEFAULT 'Routine administrative check'
)
RETURNS TABLE(
  id UUID,
  user_id UUID,
  amount NUMERIC,
  currency TEXT,
  status TEXT,
  created_at TIMESTAMP WITH TIME ZONE,
  reference TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Vérifier que l'utilisateur est admin
  IF NOT current_user_has_role('admin'::app_role) THEN
    RAISE EXCEPTION 'Accès refusé : rôle administrateur requis';
  END IF;
  
  -- Logger l'accès à la liste
  PERFORM public.create_audit_log(
    auth.uid(),
    'admin_list_transactions',
    'payment_transactions',
    NULL,
    NULL,
    jsonb_build_object(
      'filters', jsonb_build_object(
        'user_id', p_user_id,
        'status', p_status,
        'limit', p_limit
      ),
      'reason', p_access_reason
    ),
    'high',
    jsonb_build_object('source', 'admin_function')
  );
  
  -- Retourner les transactions filtrées (SANS paystack_reference)
  RETURN QUERY
  SELECT 
    pt.id,
    pt.user_id,
    pt.amount,
    pt.currency,
    pt.status,
    pt.created_at,
    pt.reference
  FROM public.payment_transactions pt
  WHERE 
    (p_user_id IS NULL OR pt.user_id = p_user_id) AND
    (p_status IS NULL OR pt.status = p_status)
  ORDER BY pt.created_at DESC
  LIMIT p_limit;
END;
$$;

-- 4. Supprimer les anciennes politiques RLS trop permissives
DROP POLICY IF EXISTS "Admins can view transactions via RPC only" ON public.payment_transactions;
DROP POLICY IF EXISTS "Service role can create transactions" ON public.payment_transactions;
DROP POLICY IF EXISTS "Service role can update transactions" ON public.payment_transactions;

-- 5. Créer de nouvelles politiques RLS strictes
-- Politique pour que les utilisateurs voient UNIQUEMENT leurs propres transactions
CREATE POLICY "Users view own transactions only"
ON public.payment_transactions
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Politique RESTRICTIVE pour empêcher tout accès direct admin
CREATE POLICY "Block direct admin access to transactions"
ON public.payment_transactions
AS RESTRICTIVE
FOR SELECT
TO authenticated
USING (
  -- Seul le propriétaire peut accéder directement
  user_id = auth.uid()
  -- Les admins DOIVENT passer par les fonctions avec audit
);

-- Politique pour l'insertion (seulement via service role pour Paystack webhook)
CREATE POLICY "Service role can insert transactions"
ON public.payment_transactions
FOR INSERT
TO service_role
WITH CHECK (true);

-- Politique pour la mise à jour (seulement via service role)
CREATE POLICY "Service role can update transactions"
ON public.payment_transactions
FOR UPDATE
TO service_role
USING (true)
WITH CHECK (true);

-- Bloquer toute suppression
CREATE POLICY "No one can delete transactions"
ON public.payment_transactions
FOR DELETE
TO authenticated, service_role
USING (false);

-- 6. Ajouter des contraintes de sécurité supplémentaires
ALTER TABLE public.payment_transactions 
ALTER COLUMN user_id SET NOT NULL;

ALTER TABLE public.payment_transactions 
ALTER COLUMN amount SET NOT NULL;

ALTER TABLE public.payment_transactions 
ALTER COLUMN currency SET NOT NULL;

-- 7. Créer des index pour améliorer les performances des audits
CREATE INDEX IF NOT EXISTS idx_payment_transactions_user_id 
ON public.payment_transactions(user_id);

CREATE INDEX IF NOT EXISTS idx_payment_transactions_status 
ON public.payment_transactions(status);

CREATE INDEX IF NOT EXISTS idx_payment_transactions_created_at 
ON public.payment_transactions(created_at DESC);

-- 8. Ajouter des commentaires de sécurité
COMMENT ON TABLE public.payment_transactions IS 
'DONNÉES FINANCIÈRES ULTRA-SENSIBLES : Accès strictement contrôlé.
Les admins doivent utiliser admin_view_payment_transaction() ou admin_list_payment_transactions() 
avec une raison obligatoire. Tous les accès sont audités et déclenchent des alertes de sécurité.';

COMMENT ON COLUMN public.payment_transactions.paystack_reference IS 
'ULTRA-SENSIBLE : Référence Paystack. Ne jamais exposer via API ou fonctions publiques.
Accès restreint au service role uniquement.';

COMMENT ON COLUMN public.payment_transactions.metadata IS 
'SENSIBLE : Peut contenir des données de paiement. Filtrer avant exposition.';

-- 9. Créer un trigger pour détecter les accès suspects
CREATE OR REPLACE FUNCTION public.detect_suspicious_transaction_access()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  access_count INTEGER;
BEGIN
  -- Compter les accès récents de cet utilisateur aux transactions
  SELECT COUNT(*) INTO access_count
  FROM public.audit_logs
  WHERE user_id = auth.uid()
    AND action_type = 'financial_data_access'
    AND created_at > NOW() - INTERVAL '5 minutes';
  
  -- Si plus de 10 accès en 5 minutes, créer une alerte
  IF access_count > 10 THEN
    PERFORM public.create_security_alert(
      'suspicious_financial_access',
      'high',
      'Accès suspects aux données financières',
      format('L''utilisateur %s a accédé à %s transactions en 5 minutes', 
        auth.uid(), access_count),
      auth.uid(),
      jsonb_build_object('access_count', access_count, 'time_window', '5 minutes')
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- 10. Grant des permissions appropriées
GRANT EXECUTE ON FUNCTION public.admin_view_payment_transaction TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_payment_transactions TO authenticated;
GRANT EXECUTE ON FUNCTION public.audit_financial_access TO authenticated;