-- Add missing foreign key relationship between reviews.reviewer_id and auth.users
-- This will fix the error when fetching reviews with profile information

-- Only add the constraint if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'reviews_reviewer_id_fkey' 
        AND table_name = 'reviews'
    ) THEN
        ALTER TABLE public.reviews 
        ADD CONSTRAINT reviews_reviewer_id_fkey 
        FOREIGN KEY (reviewer_id) REFERENCES auth.users(id) ON DELETE CASCADE;
    END IF;
END $$;

-- Add index for better performance on joins
CREATE INDEX IF NOT EXISTS idx_reviews_reviewer_id ON public.reviews(reviewer_id);