-- Corriger le stock pour la commande reçue qui n'a pas été décomptée
UPDATE public.listings 
SET stock_available = stock_available - ROUND((
  SELECT o.total_amount / l.price 
  FROM orders o 
  JOIN listings l ON o.listing_id = l.id 
  WHERE o.id = 'af4d5bca-cb65-430f-b7e3-a572119f7941'
))::INTEGER
WHERE id = (
  SELECT listing_id 
  FROM orders 
  WHERE id = 'af4d5bca-cb65-430f-b7e3-a572119f7941'
);