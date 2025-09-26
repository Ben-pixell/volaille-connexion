-- Create policy to allow admins to update organization status
CREATE POLICY "Admins can update organization status" 
ON public.organizations 
FOR UPDATE 
USING (current_user_has_role('admin'::app_role));