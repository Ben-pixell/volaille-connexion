-- Add admin policies for review moderation
CREATE POLICY "Admins can update all reviews" 
ON public.reviews 
FOR UPDATE 
USING (current_user_has_role('admin'::app_role));

CREATE POLICY "Admins can delete all reviews" 
ON public.reviews 
FOR DELETE 
USING (current_user_has_role('admin'::app_role));