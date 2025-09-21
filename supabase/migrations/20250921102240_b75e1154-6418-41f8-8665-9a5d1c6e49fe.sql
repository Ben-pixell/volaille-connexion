-- Fix security definer view issue by replacing views with secure functions

-- Drop the existing views
DROP VIEW IF EXISTS public.orders_detailed;
DROP VIEW IF EXISTS public.organization_ratings;

-- Create secure function to replace orders_detailed view
CREATE OR REPLACE FUNCTION public.get_orders_detailed()
RETURNS TABLE(
  id uuid,
  inquiry_id uuid,
  buyer_id uuid,
  seller_organization_id uuid,
  total_amount numeric,
  delivery_address text,
  notes text,
  created_at timestamptz,
  updated_at timestamptz,
  listing_id uuid,
  delivered_at timestamptz,
  received_at timestamptz,
  status order_status_enum,
  product_title text,
  product_description text,
  product_type text,
  unit_price numeric,
  seller_name text,
  seller_slug text,
  buyer_name text,
  buyer_username text,
  status_label text,
  completion_hours numeric
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    o.id,
    o.inquiry_id,
    o.buyer_id,
    o.seller_organization_id,
    o.total_amount,
    o.delivery_address,
    o.notes,
    o.created_at,
    o.updated_at,
    o.listing_id,
    o.delivered_at,
    o.received_at,
    o.status,
    l.title AS product_title,
    l.description AS product_description,
    l.product_type,
    l.price AS unit_price,
    org.name AS seller_name,
    org.slug AS seller_slug,
    p.full_name AS buyer_name,
    p.username AS buyer_username,
    CASE o.status
      WHEN 'pending'::order_status_enum THEN 'En attente'::text
      WHEN 'accepted'::order_status_enum THEN 'Acceptée'::text  
      WHEN 'delivered'::order_status_enum THEN 'Livrée'::text
      WHEN 'received'::order_status_enum THEN 'Réceptionnée'::text
      WHEN 'cancelled'::order_status_enum THEN 'Annulée'::text
      ELSE NULL::text
    END AS status_label,
    CASE
      WHEN (o.received_at IS NOT NULL) THEN (EXTRACT(epoch FROM (o.received_at - o.created_at)) / 3600)
      ELSE NULL::numeric
    END AS completion_hours
  FROM orders o
    LEFT JOIN listings l ON o.listing_id = l.id
    LEFT JOIN organizations org ON o.seller_organization_id = org.id  
    LEFT JOIN profiles p ON o.buyer_id = p.user_id
  WHERE 
    -- Respect RLS: only show orders user is involved in
    o.buyer_id = auth.uid() OR 
    EXISTS (
      SELECT 1 FROM organization_members om 
      WHERE om.organization_id = o.seller_organization_id 
      AND om.user_id = auth.uid()
    );
END;
$$;

-- Create secure function to replace organization_ratings view  
CREATE OR REPLACE FUNCTION public.get_organization_ratings()
RETURNS TABLE(
  organization_id uuid,
  organization_name text,
  organization_slug text,
  total_reviews bigint,
  verified_reviews bigint,
  average_rating numeric,
  average_quality numeric,
  average_delivery numeric,
  average_communication numeric,
  five_stars bigint,
  four_stars bigint,
  three_stars bigint,
  two_stars bigint,
  one_star bigint,
  first_review_date timestamptz,
  latest_review_date timestamptz
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    o.id AS organization_id,
    o.name AS organization_name,
    o.slug AS organization_slug,
    count(r.id) AS total_reviews,
    count(r.id) FILTER (WHERE r.is_verified = true) AS verified_reviews,
    round(avg(r.rating), 2) AS average_rating,
    round(avg(r.quality_rating), 2) AS average_quality,
    round(avg(r.delivery_rating), 2) AS average_delivery,
    round(avg(r.communication_rating), 2) AS average_communication,
    count(r.id) FILTER (WHERE r.rating = 5) AS five_stars,
    count(r.id) FILTER (WHERE r.rating = 4) AS four_stars,
    count(r.id) FILTER (WHERE r.rating = 3) AS three_stars,
    count(r.id) FILTER (WHERE r.rating = 2) AS two_stars,
    count(r.id) FILTER (WHERE r.rating = 1) AS one_star,
    min(r.created_at) AS first_review_date,
    max(r.created_at) AS latest_review_date
  FROM organizations o
    LEFT JOIN reviews r ON o.id = r.organization_id AND r.is_published = true
  GROUP BY o.id, o.name, o.slug;
END;
$$;