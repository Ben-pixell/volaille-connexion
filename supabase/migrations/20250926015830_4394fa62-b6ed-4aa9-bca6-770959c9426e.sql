-- Créer la table pour les abonnements push
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint text NOT NULL,
  p256dh_key text NOT NULL,
  auth_key text NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  UNIQUE(user_id, endpoint)
);

-- Enable RLS
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- Policies pour push_subscriptions
CREATE POLICY "Users can manage their own push subscriptions"
ON public.push_subscriptions
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Système peut gérer tous les abonnements
CREATE POLICY "System can manage all subscriptions"
ON public.push_subscriptions
FOR ALL
USING (current_user_has_role('admin'::app_role));

-- Améliorer la fonction de notification pour inclure les push notifications
CREATE OR REPLACE FUNCTION public.notify_new_message()
RETURNS TRIGGER AS $$
DECLARE
  recipient_id UUID;
  sender_profile RECORD;
BEGIN
  -- Get the recipient (the other participant in the conversation)
  SELECT CASE 
    WHEN participant_1_id = NEW.sender_id THEN participant_2_id
    ELSE participant_1_id
  END INTO recipient_id
  FROM public.conversations
  WHERE id = NEW.conversation_id;

  -- Get sender profile info
  SELECT username, full_name INTO sender_profile
  FROM public.profiles
  WHERE user_id = NEW.sender_id;

  -- Create notification for recipient
  IF recipient_id IS NOT NULL THEN
    INSERT INTO public.notifications (
      user_id,
      title,
      message,
      type,
      metadata
    ) VALUES (
      recipient_id,
      'Nouveau message',
      'Vous avez reçu un nouveau message de ' || COALESCE(sender_profile.full_name, sender_profile.username, 'Un utilisateur'),
      'new_message',
      jsonb_build_object(
        'conversation_id', NEW.conversation_id,
        'message_id', NEW.id,
        'sender_id', NEW.sender_id
      )
    );

    -- Déclencher une notification push (appel à l'edge function)
    PERFORM pg_notify(
      'push_notification',
      json_build_object(
        'user_id', recipient_id,
        'title', 'Nouveau message',
        'body', 'Message de ' || COALESCE(sender_profile.full_name, sender_profile.username, 'Un utilisateur'),
        'url', '/messages',
        'conversation_id', NEW.conversation_id,
        'message_id', NEW.id
      )::text
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public';