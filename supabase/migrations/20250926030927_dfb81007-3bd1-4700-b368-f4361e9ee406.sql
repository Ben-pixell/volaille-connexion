-- Remove the policy that allows users to delete their own reviews
DROP POLICY IF EXISTS "Les auteurs peuvent supprimer leurs avis" ON public.reviews;

-- Now only admins can delete reviews for moderation purposes
-- Users can only create reviews, not modify or delete them once published