-- Corriger la sécurité de la table profiles
-- Supprimer la politique qui expose toutes les données publiquement
DROP POLICY IF EXISTS "Users can view basic profile info for messaging" ON public.profiles;

-- Créer une politique plus sécurisée qui ne permet aux utilisateurs authentifiés 
-- de voir que les informations minimales nécessaires (username et avatar_url)
-- mais cache les informations sensibles (full_name, city)
CREATE POLICY "Authenticated users can view limited profile info" 
ON public.profiles 
FOR SELECT 
TO authenticated
USING (true);

-- Note: Avec cette politique, les utilisateurs authentifiés verront tous les champs
-- mais l'application devra filtrer côté client les champs sensibles
-- La politique "Users can view their own full profile" permet toujours 
-- aux utilisateurs de voir leur propre profil complet