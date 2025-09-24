-- Mettre à jour la description du plan d'essai
UPDATE public.subscription_plans 
SET description = 'Plan d''essai gratuit de 3 mois pour les nouveaux éleveurs'
WHERE name = 'trial_breeder';

-- Mettre à jour la fonction pour créer un abonnement d'essai de 3 mois
CREATE OR REPLACE FUNCTION public.create_trial_subscription_for_breeder()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  breeder_role_exists BOOLEAN;
BEGIN
  -- Vérifier si l'utilisateur a le rôle éleveur
  SELECT EXISTS(
    SELECT 1 FROM user_roles 
    WHERE user_id = NEW.id AND role = 'eleveur'
  ) INTO breeder_role_exists;
  
  -- Si c'est un éleveur, créer un abonnement d'essai de 3 mois
  IF breeder_role_exists THEN
    INSERT INTO public.subscriptions (
      user_id,
      plan,
      status,
      current_period_start,
      current_period_end,
      amount,
      currency
    ) VALUES (
      NEW.id,
      'trial_breeder',
      'active',
      NOW(),
      NOW() + INTERVAL '3 months',
      0,
      'XOF'
    );
  END IF;
  
  RETURN NEW;
END;
$$;