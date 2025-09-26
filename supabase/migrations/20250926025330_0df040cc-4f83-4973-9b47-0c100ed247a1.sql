-- Add status field to organizations table
ALTER TABLE public.organizations 
ADD COLUMN status text NOT NULL DEFAULT 'active';

-- Add check constraint for valid status values
ALTER TABLE public.organizations 
ADD CONSTRAINT organizations_status_check 
CHECK (status IN ('active', 'suspended', 'pending'));

-- Create index for better performance when filtering by status
CREATE INDEX idx_organizations_status ON public.organizations(status);