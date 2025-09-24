-- Ajouter une contrainte unique sur le nom du plan
ALTER TABLE public.subscription_plans ADD CONSTRAINT unique_plan_name UNIQUE (name);

-- Créer un plan d'essai gratuit de 6 mois pour les éleveurs
INSERT INTO public.subscription_plans (
  name,
  description, 
  price,
  currency,
  interval_type,
  max_listings,
  max_orders,
  features,
  priority_support,
  active
) VALUES (
  'trial_breeder',
  'Plan d''essai gratuit de 6 mois pour les nouveaux éleveurs',
  0,
  'XOF',
  'trial',
  50,
  200,
  '["Jusqu''à 50 annonces", "Jusqu''à 200 commandes/mois", "Support communautaire", "Accès aux fonctionnalités de base"]'::jsonb,
  false,
  true
) ON CONFLICT (name) DO NOTHING;

-- Fonction pour créer automatiquement un abonnement d'essai pour les éleveurs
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
  
  -- Si c'est un éleveur, créer un abonnement d'essai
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
      NOW() + INTERVAL '6 months',
      0,
      'XOF'
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Créer le trigger pour attribuer automatiquement l'abonnement d'essai
DROP TRIGGER IF EXISTS create_trial_for_breeder ON auth.users;
CREATE TRIGGER create_trial_for_breeder
  AFTER UPDATE ON auth.users
  FOR EACH ROW
  WHEN (OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL)
  EXECUTE FUNCTION public.create_trial_subscription_for_breeder();