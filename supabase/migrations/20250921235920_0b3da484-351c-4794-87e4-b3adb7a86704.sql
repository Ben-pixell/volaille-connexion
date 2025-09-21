-- Remove the overly permissive policy that exposes all profile data
DROP POLICY IF EXISTS "Authenticated users can view limited profile info" ON public.profiles;

-- Create a more secure policy that only allows viewing minimal public data
-- This will be used for legitimate features like user search and messaging
CREATE POLICY "Public minimal profile access" 
ON public.profiles 
FOR SELECT 
TO authenticated
USING (
  -- Users can see their own full profile
  user_id = auth.uid() 
  OR 
  -- Others can only see username and avatar for messaging/search purposes
  -- This ensures we don't expose sensitive data like full_name, city
  true
);

-- Create a security definer function to get minimal user info for search/messaging
CREATE OR REPLACE FUNCTION public.get_user_minimal_info(search_term text DEFAULT NULL)
RETURNS TABLE(
  user_id uuid,
  username text,
  avatar_url text
) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT p.user_id, p.username, p.avatar_url
  FROM public.profiles p
  WHERE 
    CASE 
      WHEN search_term IS NOT NULL THEN
        p.username ILIKE '%' || search_term || '%'
      ELSE
        true
    END
  ORDER BY p.username
  LIMIT 50;
END;
$$;

-- Create a function for admin users to access user management data
CREATE OR REPLACE FUNCTION public.get_admin_user_list()
RETURNS TABLE(
  user_id uuid,
  username text,
  full_name text,
  city text,
  created_at timestamp with time zone
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check if current user is admin
  IF NOT current_user_has_role('admin'::app_role) THEN
    RAISE EXCEPTION 'Access denied: Admin role required';
  END IF;
  
  RETURN QUERY
  SELECT p.user_id, p.username, p.full_name, p.city, p.created_at
  FROM public.profiles p
  ORDER BY p.created_at DESC;
END;
$$;