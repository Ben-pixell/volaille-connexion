-- Remove the policy that allows users to update their own reviews
DROP POLICY IF EXISTS "Les auteurs peuvent modifier leurs avis" ON public.reviews;

-- Keep only admin update rights and user delete rights (if they want to remove completely)
-- Users can still delete their reviews if needed, but cannot modify them