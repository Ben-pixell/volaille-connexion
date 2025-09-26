-- Supprimer l'ancienne fonction et la recréer avec les emails
DROP FUNCTION public.admin_list_users(integer);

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
    au.email,
    p.created_at,
    COALESCE(
      array_agg(ur.role ORDER BY ur.role) FILTER (WHERE ur.role IS NOT NULL),
      ARRAY[]::app_role[]
    ) AS roles
  FROM public.profiles p
  LEFT JOIN public.user_roles ur ON ur.user_id = p.user_id
  LEFT JOIN auth.users au ON au.id = p.user_id
  GROUP BY p.user_id, p.username, p.full_name, au.email, p.created_at
  ORDER BY p.created_at DESC
  LIMIT limit_count;
END;
$function$;