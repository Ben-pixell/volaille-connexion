-- Update the description for the "Gratuit" plan to remove "Plan de base pour débuter"
UPDATE public.subscription_plans 
SET description = 'Plan gratuit sans engagement'
WHERE name = 'Gratuit' AND description = 'Plan de base pour débuter';