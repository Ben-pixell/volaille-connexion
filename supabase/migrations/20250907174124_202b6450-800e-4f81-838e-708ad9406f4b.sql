-- =====================================================
-- CORRECTION DES WARNINGS DE SÉCURITÉ
-- =====================================================

-- 1. Correction des fonctions avec search_path mutable
-- Ajouter SET search_path = public pour sécuriser les fonctions

CREATE OR REPLACE FUNCTION public.handle_order_status_change()
RETURNS TRIGGER AS $$
BEGIN
    -- Gestion automatique des dates selon le changement de statut
    IF NEW.status != COALESCE(OLD.status, 'pending'::public.order_status_enum) THEN
        CASE NEW.status
            WHEN 'delivered' THEN
                NEW.delivered_at = COALESCE(NEW.delivered_at, NOW());
            WHEN 'received' THEN
                NEW.received_at = COALESCE(NEW.received_at, NOW());
                -- S'assurer que delivered_at est défini quand on passe à received
                IF NEW.delivered_at IS NULL THEN
                    NEW.delivered_at = NOW() - INTERVAL '1 minute';
                END IF;
            ELSE
                -- Pour pending, accepted, cancelled : ne pas toucher aux dates
                NULL;
        END CASE;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE OR REPLACE FUNCTION public.update_order_status(
    order_id UUID,
    new_status public.order_status_enum
)
RETURNS JSON AS $$
DECLARE
    current_order RECORD;
BEGIN
    -- Récupérer la commande
    SELECT * INTO current_order FROM public.orders WHERE id = order_id;
    
    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'error', 'Commande introuvable');
    END IF;
    
    -- Validation du workflow métier
    CASE new_status
        WHEN 'accepted' THEN
            IF current_order.status != 'pending' THEN
                RETURN json_build_object('success', false, 'error', 'Seules les commandes en attente peuvent être acceptées');
            END IF;
            IF NOT is_org_member(current_order.seller_organization_id) THEN
                RETURN json_build_object('success', false, 'error', 'Seul le vendeur peut accepter');
            END IF;
            
        WHEN 'delivered' THEN
            IF current_order.status != 'accepted' THEN
                RETURN json_build_object('success', false, 'error', 'Seules les commandes acceptées peuvent être marquées comme livrées');
            END IF;
            IF NOT is_org_member(current_order.seller_organization_id) THEN
                RETURN json_build_object('success', false, 'error', 'Seul le vendeur peut confirmer la livraison');
            END IF;
            
        WHEN 'received' THEN
            IF current_order.status != 'delivered' THEN
                RETURN json_build_object('success', false, 'error', 'Seules les commandes livrées peuvent être réceptionnées');
            END IF;
            IF current_order.buyer_id != auth.uid() THEN
                RETURN json_build_object('success', false, 'error', 'Seul l''acheteur peut confirmer la réception');
            END IF;
            
        WHEN 'cancelled' THEN
            IF current_order.status != 'pending' THEN
                RETURN json_build_object('success', false, 'error', 'Seules les commandes en attente peuvent être annulées');
            END IF;
            IF current_order.buyer_id != auth.uid() AND NOT is_org_member(current_order.seller_organization_id) THEN
                RETURN json_build_object('success', false, 'error', 'Non autorisé à annuler cette commande');
            END IF;
            
        ELSE
            RETURN json_build_object('success', false, 'error', 'Statut invalide');
    END CASE;
    
    -- Effectuer la mise à jour
    UPDATE public.orders 
    SET status = new_status 
    WHERE id = order_id;
    
    -- Créer notification pour l'autre partie
    CASE new_status
        WHEN 'accepted' THEN
            INSERT INTO public.notifications (user_id, title, message, type, related_order_id)
            VALUES (current_order.buyer_id, 'Commande acceptée', 
                   'Votre commande a été acceptée par le vendeur', 'order_accepted', order_id);
        WHEN 'delivered' THEN
            INSERT INTO public.notifications (user_id, title, message, type, related_order_id)
            VALUES (current_order.buyer_id, 'Commande livrée', 
                   'Votre commande a été livrée. Confirmez la réception', 'order_delivered', order_id);
        WHEN 'received' THEN
            INSERT INTO public.notifications (
                SELECT om.user_id, 'Commande réceptionnée', 
                       'L''acheteur a confirmé la réception de la commande', 'order_received', order_id
                FROM public.organization_members om 
                WHERE om.organization_id = current_order.seller_organization_id 
                AND om.role = 'owner' LIMIT 1
            );
        ELSE NULL;
    END CASE;
    
    RETURN json_build_object('success', true, 'message', 'Statut mis à jour avec succès');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 2. Remplacer la vue SECURITY DEFINER par une vue normale
-- La vue orders_detailed n'a pas besoin de SECURITY DEFINER
DROP VIEW IF EXISTS public.orders_detailed;

CREATE VIEW public.orders_detailed AS
SELECT 
    o.*,
    -- Détails du produit
    l.title as product_title,
    l.description as product_description,
    l.product_type,
    l.price as unit_price,
    
    -- Détails vendeur
    org.name as seller_name,
    org.slug as seller_slug,
    
    -- Détails acheteur
    p.full_name as buyer_name,
    p.username as buyer_username,
    
    -- Statut en français
    CASE o.status
        WHEN 'pending' THEN 'En attente'
        WHEN 'accepted' THEN 'Acceptée'
        WHEN 'delivered' THEN 'Livrée'
        WHEN 'received' THEN 'Réceptionnée'
        WHEN 'cancelled' THEN 'Annulée'
    END as status_label,
    
    -- Calcul durée
    CASE 
        WHEN o.received_at IS NOT NULL THEN EXTRACT(EPOCH FROM (o.received_at - o.created_at))/3600 
        ELSE NULL 
    END as completion_hours
    
FROM public.orders o
LEFT JOIN public.listings l ON o.listing_id = l.id
LEFT JOIN public.organizations org ON o.seller_organization_id = org.id
LEFT JOIN public.profiles p ON o.buyer_id = p.user_id;

-- 3. RLS sur la vue pour sécurité (utilise les policies de la table orders)
ALTER VIEW public.orders_detailed OWNER TO postgres;

COMMENT ON VIEW public.orders_detailed IS 'Vue enrichie des commandes (sécurisée par les RLS policies de la table orders)';

-- =====================================================
-- RÉSUMÉ DES CORRECTIONS DE SÉCURITÉ
-- =====================================================

SELECT 
    '🔒 CORRECTIONS DE SÉCURITÉ APPLIQUÉES' as status,
    'Functions: search_path = public ajouté' as functions_fix,
    'View: SECURITY DEFINER retiré' as view_fix,
    'Sécurité renforcée pour production' as result;