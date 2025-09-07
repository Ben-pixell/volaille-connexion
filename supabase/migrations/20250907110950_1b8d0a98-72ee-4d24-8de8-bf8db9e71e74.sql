-- Fix RLS policy for automatic profile creation
-- Drop the existing policies and create proper ones
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_self" ON public.profiles;

-- Allow profile creation during signup (either by user or by trigger)
CREATE POLICY "Users can insert their own profile" 
ON public.profiles 
FOR INSERT 
WITH CHECK (
  auth.uid() = id OR 
  auth.uid() IS NULL  -- Allow trigger to create profile during signup
);

-- Ensure the trigger function has proper security definer and uses correct column name
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, user_type, phone, location, farm_name, buyer_type, poultry_specialization)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'full_name', ''),
    COALESCE(new.raw_user_meta_data->>'user_type', 'buyer'),
    COALESCE(new.raw_user_meta_data->>'phone', ''),
    new.raw_user_meta_data->>'location',
    new.raw_user_meta_data->>'farm_name',
    new.raw_user_meta_data->>'buyer_type',
    CASE 
      WHEN new.raw_user_meta_data->>'poultry_specialization' IS NOT NULL 
      THEN string_to_array(new.raw_user_meta_data->>'poultry_specialization', ',')
      ELSE NULL 
    END
  );
  RETURN new;
END;
$$;