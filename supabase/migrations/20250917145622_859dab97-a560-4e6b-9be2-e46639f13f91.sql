-- Correction des politiques RLS pour les listings
-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Anyone can view available listings" ON public.listings;

-- Créer une nouvelle politique plus permissive pour voir les listings disponibles
CREATE POLICY "Anyone can view available listings" 
ON public.listings 
FOR SELECT 
USING (availability = true);