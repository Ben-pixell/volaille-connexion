-- Add metadata column to notifications table for storing additional notification context
ALTER TABLE public.notifications 
ADD COLUMN metadata JSONB DEFAULT '{}'::jsonb;