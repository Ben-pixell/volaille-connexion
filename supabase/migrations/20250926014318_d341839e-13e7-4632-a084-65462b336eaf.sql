-- Enable realtime for listings table
ALTER TABLE public.listings REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.listings;

-- Enable realtime for orders table to track stock changes
ALTER TABLE public.orders REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;

-- Create table for stock alerts
CREATE TABLE IF NOT EXISTS public.stock_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid REFERENCES public.listings(id) ON DELETE CASCADE,
  alert_type text NOT NULL CHECK (alert_type IN ('low_stock', 'out_of_stock', 'negative_stock')),
  threshold_value integer,
  current_value integer NOT NULL,
  is_resolved boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  resolved_at timestamp with time zone,
  user_id uuid REFERENCES auth.users(id)
);

-- Enable RLS for stock alerts
ALTER TABLE public.stock_alerts ENABLE ROW LEVEL SECURITY;

-- Policy for admins to see all alerts
CREATE POLICY "Admins can view all stock alerts"
ON public.stock_alerts
FOR SELECT
USING (current_user_has_role('admin'::app_role));

-- Policy for organization members to see their alerts
CREATE POLICY "Organization members can view their stock alerts"
ON public.stock_alerts
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.listings l
    WHERE l.id = listing_id
    AND is_org_member(l.organization_id)
  )
);

-- Policy for system to create alerts
CREATE POLICY "System can create stock alerts"
ON public.stock_alerts
FOR INSERT
WITH CHECK (true);

-- Policy for users to update alerts
CREATE POLICY "Users can update stock alerts"
ON public.stock_alerts
FOR UPDATE
USING (
  current_user_has_role('admin'::app_role) OR
  EXISTS (
    SELECT 1 FROM public.listings l
    WHERE l.id = listing_id
    AND is_org_member(l.organization_id)
  )
);

-- Enable realtime for stock alerts
ALTER TABLE public.stock_alerts REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.stock_alerts;

-- Function to create stock alerts automatically
CREATE OR REPLACE FUNCTION public.check_and_create_stock_alerts()
RETURNS TRIGGER AS $$
BEGIN
  -- Check for negative stock
  IF NEW.stock_available < 0 AND (OLD.stock_available IS NULL OR OLD.stock_available >= 0) THEN
    INSERT INTO public.stock_alerts (listing_id, alert_type, current_value)
    VALUES (NEW.id, 'negative_stock', NEW.stock_available);
  END IF;
  
  -- Check for out of stock
  IF NEW.stock_available = 0 AND (OLD.stock_available IS NULL OR OLD.stock_available > 0) THEN
    INSERT INTO public.stock_alerts (listing_id, alert_type, current_value)
    VALUES (NEW.id, 'out_of_stock', NEW.stock_available);
  END IF;
  
  -- Check for low stock (less than 10% of initial stock)
  IF NEW.stock_available > 0 AND NEW.stock_initial > 0 THEN
    IF NEW.stock_available <= (NEW.stock_initial * 0.1) AND 
       (OLD.stock_available IS NULL OR OLD.stock_available > (NEW.stock_initial * 0.1)) THEN
      INSERT INTO public.stock_alerts (listing_id, alert_type, current_value, threshold_value)
      VALUES (NEW.id, 'low_stock', NEW.stock_available, NEW.stock_initial);
    END IF;
  END IF;
  
  -- Resolve alerts if stock is back to normal
  IF NEW.stock_available > (NEW.stock_initial * 0.1) AND NEW.stock_available > 0 THEN
    UPDATE public.stock_alerts 
    SET is_resolved = true, resolved_at = now()
    WHERE listing_id = NEW.id AND is_resolved = false;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic stock alerts
DROP TRIGGER IF EXISTS stock_alerts_trigger ON public.listings;
CREATE TRIGGER stock_alerts_trigger
  AFTER UPDATE OF stock_available ON public.listings
  FOR EACH ROW
  EXECUTE FUNCTION public.check_and_create_stock_alerts();