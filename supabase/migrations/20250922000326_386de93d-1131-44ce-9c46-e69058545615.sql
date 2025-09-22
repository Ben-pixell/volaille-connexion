-- Fix the RLS policy to properly restrict access
DROP POLICY IF EXISTS "Public minimal profile access" ON public.profiles;

-- Create a properly restrictive policy - users can only see their own full profile
CREATE POLICY "Users can view own profile only" 
ON public.profiles 
FOR SELECT 
TO authenticated
USING (user_id = auth.uid());

-- The security definer functions will handle legitimate cross-user access