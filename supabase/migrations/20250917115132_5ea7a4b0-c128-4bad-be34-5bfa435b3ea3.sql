-- Ajouter une colonne sale_date à la table listings pour la date prévue de vente
ALTER TABLE public.listings 
ADD COLUMN sale_date DATE;