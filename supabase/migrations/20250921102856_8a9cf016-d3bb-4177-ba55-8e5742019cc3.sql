-- Fix RLS policies for profiles to allow messaging functionality

-- Allow users to view other users' basic profile info for messaging
CREATE POLICY "Users can view basic profile info for messaging" 
ON public.profiles 
FOR SELECT 
USING (true);

-- Keep the existing policy but make it more specific  
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;

CREATE POLICY "Users can view their own full profile" 
ON public.profiles 
FOR SELECT 
USING (user_id = auth.uid());