-- Créer une table pour suivre les relances d'avis envoyées
CREATE TABLE public.review_reminders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID NOT NULL,
  buyer_id UUID NOT NULL,
  organization_id UUID NOT NULL,
  reminder_type TEXT NOT NULL DEFAULT 'notification', -- 'notification' ou 'email'
  sent_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Activer RLS
ALTER TABLE public.review_reminders ENABLE ROW LEVEL SECURITY;

-- Politique pour que les utilisateurs puissent voir leurs propres relances
CREATE POLICY "Users can view their own reminders"
ON public.review_reminders
FOR SELECT
USING (buyer_id = auth.uid());

-- Politique pour que le système puisse créer des relances
CREATE POLICY "System can create reminders"
ON public.review_reminders
FOR INSERT
WITH CHECK (true);

-- Index pour optimiser les requêtes
CREATE INDEX idx_review_reminders_order_buyer ON public.review_reminders(order_id, buyer_id);
CREATE INDEX idx_review_reminders_sent_at ON public.review_reminders(sent_at);