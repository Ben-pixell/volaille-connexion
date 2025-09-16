-- Appliquer les rôles corrects aux utilisateurs existants selon leur user_type
DO $$
DECLARE
    user_record RECORD;
    user_type_value TEXT;
BEGIN
    -- Parcourir tous les utilisateurs existants
    FOR user_record IN 
        SELECT id, raw_user_meta_data 
        FROM auth.users 
    LOOP
        -- Récupérer le user_type depuis les métadonnées
        user_type_value := user_record.raw_user_meta_data->>'user_type';
        
        IF user_type_value = 'breeder' THEN
            -- Assigner le rôle éleveur
            INSERT INTO public.user_roles (user_id, role)
            VALUES (user_record.id, 'eleveur')
            ON CONFLICT (user_id, role) DO NOTHING;
            
            -- S'assurer qu'il a aussi le rôle acheteur (un éleveur peut aussi acheter)
            INSERT INTO public.user_roles (user_id, role)
            VALUES (user_record.id, 'acheteur')
            ON CONFLICT (user_id, role) DO NOTHING;
            
        ELSIF user_type_value = 'buyer' THEN
            -- Assigner seulement le rôle acheteur
            INSERT INTO public.user_roles (user_id, role)
            VALUES (user_record.id, 'acheteur')
            ON CONFLICT (user_id, role) DO NOTHING;
            
        ELSE
            -- Pour les utilisateurs sans user_type défini, assigner acheteur par défaut
            INSERT INTO public.user_roles (user_id, role)
            VALUES (user_record.id, 'acheteur')
            ON CONFLICT (user_id, role) DO NOTHING;
        END IF;
        
    END LOOP;
END $$;