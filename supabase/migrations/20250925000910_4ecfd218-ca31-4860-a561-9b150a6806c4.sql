-- Remove the "Gratuit" subscription plan
DELETE FROM public.subscription_plans 
WHERE name = 'Gratuit' AND description = 'Plan gratuit sans engagement';