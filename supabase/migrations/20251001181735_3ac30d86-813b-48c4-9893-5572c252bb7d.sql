-- Fonction pour vérifier si un utilisateur peut avoir un plan trial
CREATE OR REPLACE FUNCTION public.can_have_trial_plan(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  had_trial boolean;
  had_paid_plan boolean;
BEGIN
  -- Vérifier si l'utilisateur a déjà eu un plan trial
  SELECT EXISTS(
    SELECT 1 FROM public.subscriptions 
    WHERE user_id = p_user_id 
    AND plan = 'trial_breeder'
  ) INTO had_trial;
  
  -- Vérifier si l'utilisateur a déjà eu un plan payant
  SELECT EXISTS(
    SELECT 1 FROM public.subscriptions 
    WHERE user_id = p_user_id 
    AND plan IN ('Standard', 'Premium', 'Enterprise')
  ) INTO had_paid_plan;
  
  -- Peut avoir le trial seulement si jamais eu de trial ET jamais eu de plan payant
  RETURN NOT (had_trial OR had_paid_plan);
END;
$$;

-- Trigger pour valider les nouveaux abonnements trial
CREATE OR REPLACE FUNCTION public.validate_trial_subscription()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Si c'est un plan trial_breeder
  IF NEW.plan = 'trial_breeder' THEN
    -- Vérifier si l'utilisateur peut avoir un trial
    IF NOT public.can_have_trial_plan(NEW.user_id) THEN
      RAISE EXCEPTION 'Vous ne pouvez pas bénéficier du plan d''essai. Vous l''avez déjà utilisé ou vous avez déjà eu un plan payant.';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Créer le trigger sur la table subscriptions
DROP TRIGGER IF EXISTS validate_trial_before_insert ON public.subscriptions;
CREATE TRIGGER validate_trial_before_insert
  BEFORE INSERT ON public.subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_trial_subscription();