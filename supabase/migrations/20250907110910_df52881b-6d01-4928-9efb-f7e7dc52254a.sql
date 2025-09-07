-- Fix RLS policy for automatic profile creation
-- Drop the existing restrictive policy and create a proper one
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;

-- Allow profile creation during signup (either by user or by trigger)
CREATE POLICY "Users can insert their own profile" 
ON public.profiles 
FOR INSERT 
WITH CHECK (
  auth.uid() = user_id OR 
  auth.uid() IS NULL  -- Allow trigger to create profile during signup
);

-- Also ensure the trigger function has proper security definer
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, full_name, user_type)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'full_name', ''),
    COALESCE(new.raw_user_meta_data->>'user_type', 'buyer')
  );
  RETURN new;
END;
$$;