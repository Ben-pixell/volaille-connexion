-- Table pour les logs d'audit détaillés
CREATE TABLE public.audit_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action_type TEXT NOT NULL,
  table_name TEXT,
  record_id TEXT,
  old_values JSONB,
  new_values JSONB,
  ip_address INET,
  user_agent TEXT,
  session_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'error', 'critical')),
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Index pour optimiser les requêtes
CREATE INDEX idx_audit_logs_user_id ON public.audit_logs(user_id);
CREATE INDEX idx_audit_logs_action_type ON public.audit_logs(action_type);
CREATE INDEX idx_audit_logs_created_at ON public.audit_logs(created_at);
CREATE INDEX idx_audit_logs_severity ON public.audit_logs(severity);
CREATE INDEX idx_audit_logs_table_name ON public.audit_logs(table_name);

-- Table pour les alertes de sécurité
CREATE TABLE public.security_alerts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  alert_type TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ip_address INET,
  metadata JSONB DEFAULT '{}'::jsonb,
  is_resolved BOOLEAN DEFAULT false,
  resolved_at TIMESTAMP WITH TIME ZONE,
  resolved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Index pour les alertes
CREATE INDEX idx_security_alerts_severity ON public.security_alerts(severity);
CREATE INDEX idx_security_alerts_created_at ON public.security_alerts(created_at);
CREATE INDEX idx_security_alerts_is_resolved ON public.security_alerts(is_resolved);
CREATE INDEX idx_security_alerts_alert_type ON public.security_alerts(alert_type);

-- Table pour les backups automatiques
CREATE TABLE public.system_backups (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  backup_type TEXT NOT NULL CHECK (backup_type IN ('full', 'incremental', 'critical_tables')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),
  file_path TEXT,
  file_size BIGINT,
  tables_included TEXT[],
  error_message TEXT,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Index pour les backups
CREATE INDEX idx_system_backups_status ON public.system_backups(status);
CREATE INDEX idx_system_backups_created_at ON public.system_backups(started_at);
CREATE INDEX idx_system_backups_backup_type ON public.system_backups(backup_type);

-- Fonction pour créer des logs d'audit automatiquement
CREATE OR REPLACE FUNCTION public.create_audit_log(
  p_user_id UUID,
  p_action_type TEXT,
  p_table_name TEXT DEFAULT NULL,
  p_record_id TEXT DEFAULT NULL,
  p_old_values JSONB DEFAULT NULL,
  p_new_values JSONB DEFAULT NULL,
  p_severity TEXT DEFAULT 'info',
  p_metadata JSONB DEFAULT '{}'::jsonb
) RETURNS UUID AS $$
DECLARE
  log_id UUID;
BEGIN
  INSERT INTO public.audit_logs (
    user_id, action_type, table_name, record_id, 
    old_values, new_values, severity, metadata
  ) VALUES (
    p_user_id, p_action_type, p_table_name, p_record_id,
    p_old_values, p_new_values, p_severity, p_metadata
  ) RETURNING id INTO log_id;
  
  RETURN log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Fonction pour créer des alertes de sécurité
CREATE OR REPLACE FUNCTION public.create_security_alert(
  p_alert_type TEXT,
  p_severity TEXT,
  p_title TEXT,
  p_description TEXT,
  p_user_id UUID DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'::jsonb
) RETURNS UUID AS $$
DECLARE
  alert_id UUID;
BEGIN
  INSERT INTO public.security_alerts (
    alert_type, severity, title, description, user_id, metadata
  ) VALUES (
    p_alert_type, p_severity, p_title, p_description, p_user_id, p_metadata
  ) RETURNING id INTO alert_id;
  
  RETURN alert_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger pour auditer les connexions d'utilisateurs
CREATE OR REPLACE FUNCTION public.audit_user_login() 
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger pour auditer les modifications de profil
CREATE OR REPLACE FUNCTION public.audit_profile_changes()
RETURNS TRIGGER AS $$
BEGIN
  -- Audit des insertions
  IF TG_OP = 'INSERT' THEN
    PERFORM public.create_audit_log(
      NEW.user_id,
      'profile_created',
      'profiles',
      NEW.id::text,
      NULL,
      to_jsonb(NEW),
      'info',
      jsonb_build_object('source', 'profile_trigger')
    );
    RETURN NEW;
  END IF;
  
  -- Audit des modifications
  IF TG_OP = 'UPDATE' THEN
    PERFORM public.create_audit_log(
      NEW.user_id,
      'profile_updated',
      'profiles',
      NEW.id::text,
      to_jsonb(OLD),
      to_jsonb(NEW),
      'info',
      jsonb_build_object('source', 'profile_trigger')
    );
    RETURN NEW;
  END IF;
  
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Appliquer le trigger sur la table profiles
CREATE TRIGGER audit_profile_changes_trigger
  AFTER INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.audit_profile_changes();

-- Trigger pour détecter les tentatives de connexion suspectes
CREATE OR REPLACE FUNCTION public.detect_suspicious_login()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Fonction pour nettoyer les anciens logs (rétention de données)
CREATE OR REPLACE FUNCTION public.cleanup_old_logs()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  -- Supprimer les logs de plus de 90 jours
  DELETE FROM public.audit_logs
  WHERE created_at < NOW() - INTERVAL '90 days'
  AND severity IN ('info', 'warning');
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  
  -- Log du nettoyage
  PERFORM public.create_audit_log(
    NULL,
    'system_cleanup',
    'audit_logs',
    NULL,
    NULL,
    jsonb_build_object('deleted_logs', deleted_count),
    'info',
    jsonb_build_object('source', 'automated_cleanup')
  );
  
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- RLS pour les tables de monitoring (admin seulement)
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_backups ENABLE ROW LEVEL SECURITY;

-- Politiques RLS pour les admins
CREATE POLICY "Admins can view all audit logs" ON public.audit_logs
  FOR ALL USING (current_user_has_role('admin'::app_role));

CREATE POLICY "Admins can view all security alerts" ON public.security_alerts
  FOR ALL USING (current_user_has_role('admin'::app_role));

CREATE POLICY "Admins can view all backups" ON public.system_backups
  FOR ALL USING (current_user_has_role('admin'::app_role));

-- Permettre aux utilisateurs de voir leurs propres logs
CREATE POLICY "Users can view their own audit logs" ON public.audit_logs
  FOR SELECT USING (user_id = auth.uid());

-- Permettre aux utilisateurs de voir leurs propres alertes
CREATE POLICY "Users can view their own security alerts" ON public.security_alerts
  FOR SELECT USING (user_id = auth.uid());