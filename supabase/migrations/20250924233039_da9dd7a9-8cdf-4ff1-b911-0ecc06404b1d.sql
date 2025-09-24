-- Update trial breeder plan limits to 10 listings and 10 orders
UPDATE subscription_plans 
SET 
  max_listings = 10,
  max_orders = 10,
  updated_at = now()
WHERE name = 'trial_breeder';