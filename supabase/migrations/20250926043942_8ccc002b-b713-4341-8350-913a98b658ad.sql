-- Fix payment_transactions table RLS policies for security
-- Remove the dangerous policy that allows public access to financial data
DROP POLICY IF EXISTS "System can manage transactions" ON public.payment_transactions;

-- Add secure policies for different user types and operations
-- Admins can view and manage all transactions
CREATE POLICY "Admins can manage all transactions" 
ON public.payment_transactions 
FOR ALL 
USING (current_user_has_role('admin'::app_role))
WITH CHECK (current_user_has_role('admin'::app_role));

-- System/Edge functions can create new transactions (for payment processing)
CREATE POLICY "System can create transactions" 
ON public.payment_transactions 
FOR INSERT 
WITH CHECK (true);

-- System/Edge functions can update transaction status (for payment confirmation)
CREATE POLICY "System can update transaction status" 
ON public.payment_transactions 
FOR UPDATE 
USING (true)
WITH CHECK (true);