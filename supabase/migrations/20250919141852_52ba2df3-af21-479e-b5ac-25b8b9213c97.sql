-- Fonction pour promouvoir un utilisateur en administrateur
CREATE OR REPLACE FUNCTION public.promote_to_admin(user_email TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    target_user_id UUID;
BEGIN
    -- Trouver l'utilisateur par email
    SELECT id INTO target_user_id
    FROM auth.users
    WHERE email = user_email;
    
    IF target_user_id IS NULL THEN
        RETURN json_build_object('success', false, 'error', 'Utilisateur introuvable');
    END IF;
    
    -- Ajouter le rôle admin s'il ne l'a pas déjà
    INSERT INTO public.user_roles (user_id, role)
    VALUES (target_user_id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
    
    RETURN json_build_object('success', true, 'message', 'Utilisateur promu administrateur');
END;
$$;