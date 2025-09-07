-- Mise à jour de la table subscriptions pour Paystack
ALTER TABLE public.subscriptions 
ADD COLUMN IF NOT EXISTS paystack_authorization_code TEXT,
ADD COLUMN IF NOT EXISTS paystack_customer_code TEXT,
ADD COLUMN IF NOT EXISTS paystack_plan_code TEXT,
ADD COLUMN IF NOT EXISTS amount DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'XOF',
ADD COLUMN IF NOT EXISTS payment_method TEXT,
ADD COLUMN IF NOT EXISTS last_payment_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS next_payment_date TIMESTAMP WITH TIME ZONE;

-- Create payment transactions table
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  organization_id UUID,
  reference TEXT UNIQUE NOT NULL,
  paystack_reference TEXT UNIQUE,
  amount DECIMAL(10,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'XOF',
  status TEXT NOT NULL DEFAULT 'pending',
  payment_method TEXT,
  description TEXT,
  metadata JSONB,
  paid_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for payment_transactions
CREATE POLICY "Users can view their own transactions"
ON public.payment_transactions
FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "System can manage transactions"
ON public.payment_transactions
FOR ALL
USING (true);

-- Add indexes
CREATE INDEX idx_payment_transactions_user_id ON public.payment_transactions(user_id);
CREATE INDEX idx_payment_transactions_reference ON public.payment_transactions(reference);
CREATE INDEX idx_payment_transactions_status ON public.payment_transactions(status);

-- Create subscription plans table
CREATE TABLE IF NOT EXISTS public.subscription_plans (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'XOF',
  interval_type TEXT NOT NULL DEFAULT 'monthly', -- monthly, yearly
  paystack_plan_code TEXT UNIQUE,
  features JSONB,
  max_listings INTEGER,
  max_orders INTEGER,
  priority_support BOOLEAN DEFAULT false,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS for subscription plans (public read)
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active plans"
ON public.subscription_plans
FOR SELECT
USING (active = true);

-- Insert default subscription plans
INSERT INTO public.subscription_plans (name, description, price, currency, interval_type, paystack_plan_code, features, max_listings, max_orders, priority_support, active) 
VALUES 
('Gratuit', 'Plan de base pour débuter', 0, 'XOF', 'monthly', null, 
 '{"chat_ai": true, "basic_support": true}', 3, 10, false, true),
('Standard', 'Pour les petits éleveurs', 5000, 'XOF', 'monthly', 'PLN_standard_monthly',
 '{"chat_ai": true, "analytics": true, "email_support": true}', 15, 50, false, true),
('Premium', 'Pour les éleveurs professionnels', 15000, 'XOF', 'monthly', 'PLN_premium_monthly',
 '{"chat_ai": true, "analytics": true, "priority_support": true, "advanced_features": true}', 100, 500, true, true),
('Enterprise', 'Pour les grandes organisations', 35000, 'XOF', 'monthly', 'PLN_enterprise_monthly',
 '{"chat_ai": true, "analytics": true, "priority_support": true, "advanced_features": true, "custom_branding": true}', -1, -1, true, true);

-- Add trigger for updated_at
CREATE TRIGGER update_payment_transactions_updated_at
BEFORE UPDATE ON public.payment_transactions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_subscription_plans_updated_at
BEFORE UPDATE ON public.subscription_plans
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add webhook logs table for debugging
CREATE TABLE IF NOT EXISTS public.paystack_webhooks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_type TEXT NOT NULL,
  paystack_reference TEXT,
  data JSONB NOT NULL,
  processed BOOLEAN DEFAULT false,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX idx_paystack_webhooks_event_type ON public.paystack_webhooks(event_type);
CREATE INDEX idx_paystack_webhooks_reference ON public.paystack_webhooks(paystack_reference);
CREATE INDEX idx_paystack_webhooks_processed ON public.paystack_webhooks(processed);