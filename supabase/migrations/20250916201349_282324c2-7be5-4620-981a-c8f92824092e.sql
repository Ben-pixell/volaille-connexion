-- Modifier la fonction assign_default_role pour assigner le bon rôle selon le user_type
CREATE OR REPLACE FUNCTION public.assign_default_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    user_type_value TEXT;
BEGIN
    -- Récupérer le user_type depuis les métadonnées
    user_type_value := NEW.raw_user_meta_data->>'user_type';
    
    -- Assigner le rôle selon le type d'utilisateur
    IF user_type_value = 'breeder' THEN
        -- Assigner le rôle éleveur
        INSERT INTO public.user_roles (user_id, role)
        VALUES (NEW.id, 'eleveur')
        ON CONFLICT (user_id, role) DO NOTHING;
    ELSE
        -- Par défaut, assigner le rôle acheteur
        INSERT INTO public.user_roles (user_id, role)
        VALUES (NEW.id, 'acheteur')
        ON CONFLICT (user_id, role) DO NOTHING;
    END IF;
    
    RETURN NEW;
END;
$$;