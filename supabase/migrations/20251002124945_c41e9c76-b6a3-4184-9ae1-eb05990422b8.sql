-- Correction: Supprimer la vue publique qui expose les données sans protection

-- Supprimer la vue non sécurisée
DROP VIEW IF EXISTS public.public_profiles;

-- Ne pas créer de vue publique - les données doivent être accessibles UNIQUEMENT via les fonctions RPC sécurisées
-- Les fonctions RPC existantes sont suffisantes et sécurisées:
-- - get_conversation_profiles() pour les profils dans les conversations (username, avatar seulement)
-- - get_user_public_info() pour les infos publiques (username, full_name, avatar, city)
-- - get_user_minimal_info() pour la recherche d'utilisateurs (username, avatar seulement)

COMMENT ON TABLE public.profiles IS 'User profiles table. Direct SELECT is restricted to own profile only. Use RPC functions for accessing other users data with appropriate security checks.';