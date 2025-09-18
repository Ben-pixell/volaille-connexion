-- Corriger le stock pour la commande #ae9a3fdf-b783-4c82-827b-79875a3a92fe
-- Cette commande de 599 unités a été reçue mais le stock n'a pas été décompté
UPDATE public.listings 
SET stock_available = 0
WHERE id = '9c8487ce-382d-4f90-ac75-8bfc8764515c' 
AND stock_available = 599;