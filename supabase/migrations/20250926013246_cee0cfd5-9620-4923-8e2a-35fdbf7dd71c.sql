-- Enable extensions for cron jobs
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Create a cron job to run review reminders daily at 10:00 AM UTC
SELECT cron.schedule(
  'review-reminders-daily',
  '0 10 * * *',
  $$
  SELECT
    net.http_post(
        url:='https://oekappguuplsiyuowuao.supabase.co/functions/v1/review-reminders',
        headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9la2FwcGd1dXBsc2l5dW93dWFvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTcwMzUwMTgsImV4cCI6MjA3MjYxMTAxOH0.so8peUe9anLSlf01BM8_bPwy75rp2etcFKgAMicNNtI"}'::jsonb,
        body:='{"automated": true}'::jsonb
    ) as request_id;
  $$
);

-- Create table to track automation settings
CREATE TABLE IF NOT EXISTS public.automation_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  feature_name text NOT NULL UNIQUE,
  is_enabled boolean DEFAULT true,
  schedule text,
  last_run timestamp with time zone,
  next_run timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  settings jsonb DEFAULT '{}'::jsonb
);

-- Enable RLS
ALTER TABLE public.automation_settings ENABLE ROW LEVEL SECURITY;

-- Create policy for admin access
CREATE POLICY "Admin can manage automation settings"
ON public.automation_settings
FOR ALL
USING (current_user_has_role('admin'::app_role));

-- Insert default settings for review reminders
INSERT INTO public.automation_settings (feature_name, is_enabled, schedule, settings)
VALUES (
  'review_reminders',
  true,
  '0 10 * * *',
  json_build_object(
    'days_after_delivery', 3,
    'send_notifications', true,
    'send_emails', false,
    'max_reminders_per_order', 2
  )
)
ON CONFLICT (feature_name) DO NOTHING;