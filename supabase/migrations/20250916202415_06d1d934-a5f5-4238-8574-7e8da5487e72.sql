-- Corriger les rôles pour les utilisateurs mal assignés
-- Retirer le rôle 'eleveur' des utilisateurs qui sont marqués comme 'buyer' dans les métadonnées

DELETE FROM public.user_roles 
WHERE user_id IN (
    SELECT au.id 
    FROM auth.users au 
    WHERE au.raw_user_meta_data->>'user_type' = 'buyer'
) 
AND role = 'eleveur';