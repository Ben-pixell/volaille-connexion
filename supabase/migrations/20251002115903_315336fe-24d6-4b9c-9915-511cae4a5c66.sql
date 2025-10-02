-- Table pour le rate limiting des edge functions
CREATE TABLE IF NOT EXISTS public.rate_limit_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  identifier text NOT NULL, -- IP address ou user_id
  endpoint text NOT NULL,
  request_count integer NOT NULL DEFAULT 1,
  window_start timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Index pour améliorer les performances des requêtes de rate limiting
CREATE INDEX IF NOT EXISTS idx_rate_limit_identifier_endpoint ON public.rate_limit_requests(identifier, endpoint, window_start);

-- Activer RLS
ALTER TABLE public.rate_limit_requests ENABLE ROW LEVEL SECURITY;

-- Politique pour permettre aux edge functions d'accéder (via service role)
CREATE POLICY "Service role can manage rate limits"
ON public.rate_limit_requests
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- Fonction pour nettoyer les anciennes entrées (plus de 1 heure)
CREATE OR REPLACE FUNCTION public.cleanup_old_rate_limits()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.rate_limit_requests
  WHERE window_start < now() - INTERVAL '1 hour';
END;
$$;

-- Fonction pour vérifier et incrémenter le rate limit
CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_identifier text,
  p_endpoint text,
  p_max_requests integer DEFAULT 100,
  p_window_minutes integer DEFAULT 15
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_count integer;
  window_start_time timestamp with time zone;
BEGIN
  window_start_time := now() - (p_window_minutes || ' minutes')::interval;
  
  -- Compter les requêtes dans la fenêtre
  SELECT COALESCE(SUM(request_count), 0)
  INTO current_count
  FROM public.rate_limit_requests
  WHERE identifier = p_identifier
    AND endpoint = p_endpoint
    AND window_start >= window_start_time;
  
  -- Si la limite est atteinte
  IF current_count >= p_max_requests THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'current_count', current_count,
      'limit', p_max_requests,
      'retry_after', p_window_minutes * 60
    );
  END IF;
  
  -- Insérer ou mettre à jour le compteur
  INSERT INTO public.rate_limit_requests (identifier, endpoint, request_count, window_start)
  VALUES (p_identifier, p_endpoint, 1, now())
  ON CONFLICT DO NOTHING;
  
  RETURN jsonb_build_object(
    'allowed', true,
    'current_count', current_count + 1,
    'limit', p_max_requests,
    'remaining', p_max_requests - current_count - 1
  );
END;
$$;