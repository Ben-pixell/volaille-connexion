-- Créer un trigger pour synchroniser automatiquement username avec full_name
CREATE OR REPLACE FUNCTION public.sync_username_with_fullname()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  -- Si full_name est fourni et non vide, synchroniser username
  IF NEW.full_name IS NOT NULL AND trim(NEW.full_name) != '' THEN
    -- Vérifier les conflits et ajouter un suffixe si nécessaire
    DECLARE
      base_username TEXT := trim(NEW.full_name);
      final_username TEXT := base_username;
      counter INTEGER := 1;
    BEGIN
      -- Gérer les doublons en ajoutant un suffixe numérique
      WHILE EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE username = final_username 
        AND user_id != NEW.user_id
      ) LOOP
        final_username := base_username || counter::text;
        counter := counter + 1;
      END LOOP;
      
      NEW.username := final_username;
    END;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Créer le trigger pour les updates
DROP TRIGGER IF EXISTS sync_username_on_update ON public.profiles;
CREATE TRIGGER sync_username_on_update
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_username_with_fullname();

-- Créer le trigger pour les inserts (au cas où)
DROP TRIGGER IF EXISTS sync_username_on_insert ON public.profiles;
CREATE TRIGGER sync_username_on_insert
  BEFORE INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_username_with_fullname();