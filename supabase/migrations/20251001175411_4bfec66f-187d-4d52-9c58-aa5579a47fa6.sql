-- Supprimer l'ancienne contrainte qui limite les valeurs de plan
ALTER TABLE subscriptions 
DROP CONSTRAINT IF EXISTS subscriptions_plan_check;

-- Créer une nouvelle contrainte qui accepte tous les noms de plans actuels
ALTER TABLE subscriptions 
ADD CONSTRAINT subscriptions_plan_check 
CHECK (plan IN ('Standard', 'Premium', 'Enterprise', 'trial_breeder', 'basic', 'premium', 'enterprise'));

-- Maintenant créer l'abonnement Standard pour Pixell Eleveur
DELETE FROM subscriptions WHERE user_id = 'ec53cf1f-c578-4c45-86b0-945bb6ff919f';

INSERT INTO subscriptions (
  user_id,
  plan,
  status,
  amount,
  currency,
  payment_method,
  current_period_start,
  current_period_end,
  last_payment_date,
  next_payment_date,
  paystack_plan_code,
  created_at,
  updated_at
)
VALUES (
  'ec53cf1f-c578-4c45-86b0-945bb6ff919f',
  'Standard',
  'active',
  5000.00,
  'XOF',
  'card',
  NOW(),
  NOW() + INTERVAL '1 month',
  '2025-10-01 17:44:11.872+00',
  NOW() + INTERVAL '1 month',
  'PLN_rwsy6hmzeiz5i2t',
  NOW(),
  NOW()
);