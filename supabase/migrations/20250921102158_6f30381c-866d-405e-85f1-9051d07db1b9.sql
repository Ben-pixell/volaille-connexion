-- Fix SECURITY DEFINER view issue by adding proper RLS policies to views

-- Enable RLS on the views
ALTER TABLE public.orders_detailed ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_ratings ENABLE ROW LEVEL SECURITY;

-- Add RLS policy for orders_detailed - users can only see orders they're involved in
CREATE POLICY "Users can view orders they're involved in" 
ON public.orders_detailed 
FOR SELECT 
USING (
  buyer_id = auth.uid() OR 
  EXISTS (
    SELECT 1 FROM public.organization_members om 
    WHERE om.organization_id = seller_organization_id 
    AND om.user_id = auth.uid()
  )
);

-- Add RLS policy for organization_ratings - everyone can view public rating stats
CREATE POLICY "Anyone can view organization ratings" 
ON public.organization_ratings 
FOR SELECT 
USING (true);