-- Mettre à jour le code Paystack pour le plan Standard
UPDATE public.subscription_plans 
SET paystack_plan_code = 'PLN_rwsy6hmzeiz5i2t'
WHERE name = 'Standard' AND paystack_plan_code = 'PLN_standard_monthly';