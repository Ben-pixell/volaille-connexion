-- Add policy for admins to view all organizations regardless of status
CREATE POLICY "Admins can view all organizations" 
ON public.organizations 
FOR SELECT 
USING (current_user_has_role('admin'::app_role));