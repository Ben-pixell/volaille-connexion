-- Configurer un cron job pour exécuter les relances d'avis tous les jours à 10h
-- D'abord, activer les extensions nécessaires si elles ne le sont pas déjà
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Créer le cron job pour les relances d'avis (tous les jours à 10h)
SELECT cron.schedule(
  'daily-review-reminders',
  '0 10 * * *', -- Tous les jours à 10h00
  $$
  SELECT
    net.http_post(
        url:='https://oekappguuplsiyuowuao.supabase.co/functions/v1/review-reminders',
        headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9la2FwcGd1dXBsc2l5dW93dWFvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTcwMzUwMTgsImV4cCI6MjA3MjYxMTAxOH0.so8peUe9anLSlf01BM8_bPwy75rp2etcFKgAMicNNtI"}'::jsonb,
        body:='{"scheduled": true}'::jsonb
    ) as request_id;
  $$
);