-- Correction des fonctions avec search_path manquant

-- Corriger la fonction audit_user_login
CREATE OR REPLACE FUNCTION public.audit_user_login() 
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.create_audit_log(
    NEW.id,
    'user_login',
    'auth.users',
    NEW.id::text,
    NULL,
    jsonb_build_object('email', NEW.email, 'last_sign_in_at', NEW.last_sign_in_at),
    'info',
    jsonb_build_object('source', 'auth_trigger')
  );
  
  RETURN NEW;
END;
$$;

-- Corriger la fonction detect_suspicious_login
CREATE OR REPLACE FUNCTION public.detect_suspicious_login()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  recent_failed_attempts INTEGER;
BEGIN
  -- Compter les tentatives échouées récentes (simulation - en prod, ceci serait plus complexe)
  SELECT COUNT(*) INTO recent_failed_attempts
  FROM public.audit_logs
  WHERE action_type = 'failed_login'
  AND user_id = NEW.id
  AND created_at > NOW() - INTERVAL '15 minutes';
  
  -- Créer une alerte si plus de 3 tentatives échouées
  IF recent_failed_attempts >= 3 THEN
    PERFORM public.create_security_alert(
      'multiple_failed_logins',
      'high',
      'Tentatives de connexion suspectes',
      'Plus de 3 tentatives de connexion échouées en 15 minutes',
      NEW.id,
      jsonb_build_object('failed_attempts', recent_failed_attempts, 'time_window', '15 minutes')
    );
  END IF;
  
  RETURN NEW;
END;
$$;