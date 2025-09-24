-- Mettre à jour les codes Paystack pour les plans Premium et Enterprise
UPDATE public.subscription_plans 
SET paystack_plan_code = 'PLN_xqgmfaswrl6e9n9'
WHERE name = 'Premium' AND paystack_plan_code = 'PLN_premium_monthly';

UPDATE public.subscription_plans 
SET paystack_plan_code = 'PLN_afnd8xk3urry8t9'
WHERE name = 'Enterprise' AND paystack_plan_code = 'PLN_enterprise_monthly';