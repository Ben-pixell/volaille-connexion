-- Rendre inquiry_id optionnel dans la table orders pour permettre les commandes directes
ALTER TABLE public.orders 
ALTER COLUMN inquiry_id DROP NOT NULL;

-- Ajouter les colonnes quantity et unit_price pour les commandes directes
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS quantity integer,
ADD COLUMN IF NOT EXISTS unit_price numeric;