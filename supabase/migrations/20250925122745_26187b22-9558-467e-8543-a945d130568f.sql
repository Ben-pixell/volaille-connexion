-- Ajouter la colonne whatsapp_phone à la table profiles
ALTER TABLE public.profiles 
ADD COLUMN whatsapp_phone TEXT;

-- Mettre à jour la fonction handle_new_user pour inclure le numéro WhatsApp
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (user_id, username, full_name, city, whatsapp_phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'username', 'user_' || substr(NEW.id::text, 1, 8)),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'city', ''),
    COALESCE(NEW.raw_user_meta_data->>'whatsapp_phone', '')
  );
  RETURN NEW;
END;
$function$;