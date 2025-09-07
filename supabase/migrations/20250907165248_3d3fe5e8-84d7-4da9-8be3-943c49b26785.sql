-- Create notifications table
CREATE TABLE public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info',
  read BOOLEAN NOT NULL DEFAULT false,
  related_order_id UUID,
  related_listing_id UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for notifications
CREATE POLICY "Users can view their own notifications"
ON public.notifications
FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "System can create notifications"
ON public.notifications
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Users can update their own notifications"
ON public.notifications
FOR UPDATE
USING (user_id = auth.uid());

-- Add indexes for better performance
CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX idx_notifications_created_at ON public.notifications(created_at DESC);
CREATE INDEX idx_notifications_read ON public.notifications(read);

-- Add trigger for updated_at
CREATE TRIGGER update_notifications_updated_at
BEFORE UPDATE ON public.notifications
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to notify new orders
CREATE OR REPLACE FUNCTION public.notify_new_order()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  seller_user_id UUID;
  org_name TEXT;
BEGIN
  -- Get the seller user_id from organization owner
  SELECT om.user_id, o.name
  INTO seller_user_id, org_name
  FROM public.organizations o
  JOIN public.organization_members om ON o.id = om.organization_id
  WHERE o.id = NEW.seller_organization_id 
  AND om.role = 'owner'::membership_role
  LIMIT 1;

  -- Create notification for seller
  IF seller_user_id IS NOT NULL THEN
    INSERT INTO public.notifications (
      user_id,
      title,
      message,
      type,
      related_order_id
    ) VALUES (
      seller_user_id,
      'Nouvelle commande reçue !',
      'Vous avez reçu une nouvelle commande d''un montant de ' || NEW.total_amount || ' FCFA.',
      'order_new',
      NEW.id
    );
  END IF;

  -- Create notification for buyer
  INSERT INTO public.notifications (
    user_id,
    title,
    message,
    type,
    related_order_id
  ) VALUES (
    NEW.buyer_id,
    'Commande confirmée',
    'Votre commande d''un montant de ' || NEW.total_amount || ' FCFA a été confirmée.',
    'order_confirmed',
    NEW.id
  );

  RETURN NEW;
END;
$$;

-- Create function to notify order status updates
CREATE OR REPLACE FUNCTION public.notify_order_status_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only notify if status actually changed
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    -- Notify buyer about status change
    INSERT INTO public.notifications (
      user_id,
      title,
      message,
      type,
      related_order_id
    ) VALUES (
      NEW.buyer_id,
      'Statut de commande mis à jour',
      'Votre commande est maintenant : ' || NEW.status,
      'order_status_update',
      NEW.id
    );
  END IF;

  RETURN NEW;
END;
$$;

-- Create triggers for automatic notifications
CREATE TRIGGER trigger_notify_new_order
AFTER INSERT ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.notify_new_order();

CREATE TRIGGER trigger_notify_order_status_update
AFTER UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.notify_order_status_update();

-- Enable realtime for notifications
ALTER TABLE public.notifications REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;