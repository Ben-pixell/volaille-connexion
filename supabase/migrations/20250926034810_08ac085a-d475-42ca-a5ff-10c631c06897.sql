-- Ajouter le champ email à la table profiles s'il n'existe pas déjà
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email text;

-- Créer un trigger pour synchroniser l'email depuis auth.users vers profiles
CREATE OR REPLACE FUNCTION public.sync_user_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Mettre à jour l'email dans profiles lors de la création ou mise à jour d'un utilisateur
  UPDATE public.profiles 
  SET email = NEW.email 
  WHERE user_id = NEW.id;
  
  RETURN NEW;
END;
$$;

-- Créer le trigger s'il n'existe pas déjà
DROP TRIGGER IF EXISTS sync_user_email_trigger ON auth.users;
CREATE TRIGGER sync_user_email_trigger
  AFTER INSERT OR UPDATE OF email ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_user_email();

-- Mettre à jour tous les emails existants
UPDATE public.profiles 
SET email = au.email 
FROM auth.users au 
WHERE profiles.user_id = au.id AND profiles.email IS NULL;

-- Modifier la fonction admin_list_users pour utiliser l'email depuis profiles
CREATE OR REPLACE FUNCTION public.admin_list_users(limit_count integer DEFAULT 50)
 RETURNS TABLE(user_id uuid, username text, full_name text, email text, created_at timestamp with time zone, roles app_role[])
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT current_user_has_role('admin') THEN
    RAISE EXCEPTION 'Accès non autorisé';
  END IF;

  RETURN QUERY
  SELECT 
    p.user_id,
    p.username,
    p.full_name,
    p.email,
    p.created_at,
    COALESCE(
      array_agg(ur.role ORDER BY ur.role) FILTER (WHERE ur.role IS NOT NULL),
      ARRAY[]::app_role[]
    ) AS roles
  FROM public.profiles p
  LEFT JOIN public.user_roles ur ON ur.user_id = p.user_id
  GROUP BY p.user_id, p.username, p.full_name, p.email, p.created_at
  ORDER BY p.created_at DESC
  LIMIT limit_count;
END;
$function$;