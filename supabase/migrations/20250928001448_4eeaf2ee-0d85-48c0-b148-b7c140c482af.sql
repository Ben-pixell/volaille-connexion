-- Mise à jour de la fonction get_orders_detailed pour trier par ordre chronologique décroissant
CREATE OR REPLACE FUNCTION public.get_orders_detailed()
 RETURNS TABLE(id uuid, inquiry_id uuid, buyer_id uuid, seller_organization_id uuid, total_amount numeric, delivery_address text, notes text, created_at timestamp with time zone, updated_at timestamp with time zone, listing_id uuid, delivered_at timestamp with time zone, received_at timestamp with time zone, status order_status_enum, product_title text, product_description text, product_type text, unit_price numeric, seller_name text, seller_slug text, buyer_name text, buyer_username text, status_label text, completion_hours numeric)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
    )
  ORDER BY o.created_at DESC; -- Tri par ordre chronologique décroissant
END;
$function$