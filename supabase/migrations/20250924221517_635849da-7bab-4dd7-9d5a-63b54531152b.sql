-- Ajouter une politique RLS pour permettre aux admins de voir tous les profils
CREATE POLICY "Admins can view all profiles" 
ON public.profiles 
FOR SELECT 
USING (current_user_has_role('admin'::app_role));