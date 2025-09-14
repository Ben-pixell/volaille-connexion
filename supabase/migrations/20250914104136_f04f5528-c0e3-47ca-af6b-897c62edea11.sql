-- Mettre à jour les noms d'utilisateur existants en gérant les doublons
DO $$
DECLARE
    profile_record RECORD;
    new_username TEXT;
    counter INTEGER;
BEGIN
    -- Parcourir tous les profils où username != full_name et full_name n'est pas vide
    FOR profile_record IN 
        SELECT user_id, username, full_name 
        FROM public.profiles 
        WHERE full_name IS NOT NULL 
          AND full_name != '' 
          AND username != full_name
        ORDER BY created_at ASC
    LOOP
        new_username := profile_record.full_name;
        counter := 1;
        
        -- Vérifier si le nom d'utilisateur existe déjà, si oui ajouter un suffixe
        WHILE EXISTS (SELECT 1 FROM public.profiles WHERE username = new_username AND user_id != profile_record.user_id) LOOP
            new_username := profile_record.full_name || counter::text;
            counter := counter + 1;
        END LOOP;
        
        -- Mettre à jour avec le nom d'utilisateur unique
        UPDATE public.profiles 
        SET username = new_username 
        WHERE user_id = profile_record.user_id;
        
        RAISE NOTICE 'Updated user_id: % from username: % to username: %', 
            profile_record.user_id, profile_record.username, new_username;
    END LOOP;
END $$;