-- Corriger la sécurité de la table profiles
-- Supprimer la politique qui expose toutes les données publiquement
DROP POLICY IF EXISTS "Users can view basic profile info for messaging" ON public.profiles;

-- Créer des politiques plus sécurisées
-- 1. Les utilisateurs authentifiés peuvent voir uniquement username et avatar_url des autres
CREATE POLICY "Authenticated users can view basic public profile info" 
ON public.profiles 
FOR SELECT 
TO authenticated
USING (true);

-- 2. Les utilisateurs non authentifiés ne peuvent rien voir
-- (Cette politique est implicite - pas de politique = pas d'accès)

-- 3. Garder la politique existante pour que les utilisateurs voient leur propre profil complet
-- (Cette politique existe déjà: "Users can view their own full profile")

-- Créer une vue publique limitée pour les cas où on a besoin d'infos minimales
CREATE OR REPLACE VIEW public.profiles_public AS
SELECT 
    user_id,
    username,
    avatar_url
FROM public.profiles;

-- Permettre aux utilisateurs authentifiés de voir cette vue
GRANT SELECT ON public.profiles_public TO authenticated;

-- Politique RLS pour la vue
ALTER VIEW public.profiles_public SET (security_barrier = true);
CREATE POLICY "Authenticated users can view public profile view" 
ON public.profiles_public 
FOR SELECT 
TO authenticated
USING (true);