-- Create user_suspensions table for temporary suspensions
CREATE TABLE public.user_suspensions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  suspended_by uuid NOT NULL,
  reason text NOT NULL,
  suspended_at timestamp with time zone NOT NULL DEFAULT now(),
  suspended_until timestamp with time zone NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  lifted_at timestamp with time zone,
  lifted_by uuid,
  lift_reason text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.user_suspensions ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Admins can manage all suspensions" 
ON public.user_suspensions 
FOR ALL 
USING (current_user_has_role('admin'::app_role));

-- Create function to suspend user
CREATE OR REPLACE FUNCTION public.suspend_user(
  p_user_id uuid,
  p_reason text,
  p_duration_hours integer
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Vérifier que l'utilisateur est admin
  IF NOT current_user_has_role('admin'::app_role) THEN
    RETURN json_build_object('success', false, 'error', 'Accès non autorisé');
  END IF;
  
  -- Désactiver les suspensions actives existantes
  UPDATE public.user_suspensions 
  SET is_active = false, lifted_at = now(), lifted_by = auth.uid()
  WHERE user_id = p_user_id AND is_active = true;
  
  -- Créer la nouvelle suspension
  INSERT INTO public.user_suspensions (
    user_id, suspended_by, reason, suspended_until
  ) VALUES (
    p_user_id, 
    auth.uid(), 
    p_reason, 
    now() + (p_duration_hours || ' hours')::interval
  );
  
  RETURN json_build_object('success', true, 'message', 'Utilisateur suspendu avec succès');
END;
$$;

-- Create function to lift suspension
CREATE OR REPLACE FUNCTION public.lift_suspension(
  p_user_id uuid,
  p_lift_reason text DEFAULT 'Levée manuelle par admin'
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Vérifier que l'utilisateur est admin
  IF NOT current_user_has_role('admin'::app_role) THEN
    RETURN json_build_object('success', false, 'error', 'Accès non autorisé');
  END IF;
  
  -- Lever la suspension active
  UPDATE public.user_suspensions 
  SET is_active = false, lifted_at = now(), lifted_by = auth.uid(), lift_reason = p_lift_reason
  WHERE user_id = p_user_id AND is_active = true;
  
  RETURN json_build_object('success', true, 'message', 'Suspension levée avec succès');
END;
$$;

-- Create function to check if user is suspended
CREATE OR REPLACE FUNCTION public.is_user_suspended(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_suspensions 
    WHERE user_id = p_user_id 
    AND is_active = true 
    AND suspended_until > now()
  );
$$;