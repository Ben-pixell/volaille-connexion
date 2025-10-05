-- Migration pour renforcer la sécurité de la table profiles
-- Objectif : Empêcher l'accès non autorisé aux données sensibles (email, whatsapp_phone)

-- 1. Supprimer les politiques en double/obsolètes
DROP POLICY IF EXISTS "Users can only view their own full profile" ON public.profiles;

-- 2. Ajouter une politique DENY explicite pour bloquer tout accès anonyme
-- Cette politique a la priorité la plus basse et empêche tout accès non authentifié
CREATE POLICY "Deny all anonymous access to profiles"
ON public.profiles
AS RESTRICTIVE
FOR ALL
TO anon
USING (false);

-- 3. Ajouter une politique DENY explicite pour empêcher les utilisateurs authentifiés
-- d'accéder aux profils d'autres utilisateurs (sauf admins)
CREATE POLICY "Restrict profile access to owner and admins only"
ON public.profiles
AS RESTRICTIVE
FOR SELECT
TO authenticated
USING (
  user_id = auth.uid() OR 
  current_user_has_role('admin'::app_role)
);

-- 4. Renforcer la politique d'insertion pour s'assurer que user_id correspond à auth.uid()
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert only their own profile"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid() AND
  user_id IS NOT NULL
);

-- 5. Renforcer la politique de mise à jour
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update only their own profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (
  user_id = auth.uid() AND
  -- Empêcher la modification du user_id
  user_id = (SELECT user_id FROM public.profiles WHERE id = profiles.id)
);

-- 6. S'assurer que la colonne user_id n'est jamais NULL (prévention des bypasses)
ALTER TABLE public.profiles 
ALTER COLUMN user_id SET NOT NULL;

-- 7. Ajouter une contrainte pour empêcher les doublons de user_id
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'profiles_user_id_unique'
  ) THEN
    ALTER TABLE public.profiles 
    ADD CONSTRAINT profiles_user_id_unique UNIQUE (user_id);
  END IF;
END $$;

-- 8. Créer un index pour améliorer les performances des vérifications RLS
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON public.profiles(user_id);

-- 9. Ajouter un commentaire de sécurité sur la table
COMMENT ON TABLE public.profiles IS 
'Table contenant des données sensibles (email, whatsapp_phone). 
Accès restreint par RLS : uniquement le propriétaire et les admins peuvent voir les données complètes.
Utilisez les fonctions get_user_public_info() ou get_user_minimal_info() pour exposer des données non-sensibles.';

-- 10. Ajouter des commentaires sur les colonnes sensibles
COMMENT ON COLUMN public.profiles.email IS 
'SENSIBLE : Ne doit jamais être exposée publiquement. Accès restreint au propriétaire et admins uniquement.';

COMMENT ON COLUMN public.profiles.whatsapp_phone IS 
'SENSIBLE : Ne doit jamais être exposée publiquement. Accès restreint au propriétaire et admins uniquement.';