-- =====================================================
-- ORDERS TABLE - Ajout workflow de livraison simple
-- =====================================================

-- 1. Ajout des nouvelles colonnes pour le workflow
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS listing_id UUID REFERENCES public.listings(id),
ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS received_at TIMESTAMP WITH TIME ZONE;

-- 2. Créer enum pour nouveaux statuts
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_status_enum') THEN
        CREATE TYPE public.order_status_enum AS ENUM (
            'pending',
            'confirmed',  -- Garder pour compatibilité 
            'accepted',   -- Nouveau statut
            'delivered',
            'received',
            'cancelled'
        );
    END IF;
END $$;

-- 3. Ajouter une nouvelle colonne pour le nouveau workflow (sans toucher à l'existant)
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS delivery_status public.order_status_enum DEFAULT 'pending';

-- Initialiser delivery_status basé sur status existant
UPDATE public.orders 
SET delivery_status = CASE 
    WHEN status = 'pending' THEN 'pending'::public.order_status_enum
    WHEN status = 'confirmed' THEN 'accepted'::public.order_status_enum
    ELSE 'pending'::public.order_status_enum
END
WHERE delivery_status IS NULL;

-- =====================================================
-- FONCTION TRIGGER POUR GESTION AUTOMATIQUE DES DATES
-- =====================================================

CREATE OR REPLACE FUNCTION public.handle_delivery_status_change()
RETURNS TRIGGER AS $$
BEGIN
    -- Gestion automatique des dates selon delivery_status
    IF NEW.delivery_status != OLD.delivery_status OR OLD.delivery_status IS NULL THEN
        CASE NEW.delivery_status
            WHEN 'delivered' THEN
                NEW.delivered_at = COALESCE(NEW.delivered_at, NOW());
            WHEN 'received' THEN
                NEW.received_at = COALESCE(NEW.received_at, NOW());
                NEW.delivered_at = COALESCE(NEW.delivered_at, NOW());
            ELSE
                -- Pour pending, accepted, cancelled: ne pas modifier les dates existantes
                NULL;
        END CASE;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Créer le trigger pour delivery_status
DROP TRIGGER IF EXISTS delivery_status_change_trigger ON public.orders;
CREATE TRIGGER delivery_status_change_trigger
    BEFORE UPDATE ON public.orders
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_delivery_status_change();

-- =====================================================
-- FONCTION UTILITAIRE POUR WORKFLOW DE LIVRAISON
-- =====================================================

CREATE OR REPLACE FUNCTION public.update_delivery_status(
    order_id UUID,
    new_delivery_status public.order_status_enum
)
RETURNS JSON AS $$
DECLARE
    current_order RECORD;
    user_role TEXT;
BEGIN
    -- Récupérer la commande
    SELECT * INTO current_order FROM public.orders WHERE id = order_id;
    
    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'error', 'Commande non trouvée');
    END IF;
    
    -- Vérifier les permissions et workflow
    CASE new_delivery_status
        WHEN 'accepted' THEN
            -- Seul le vendeur peut accepter une commande pending
            IF current_order.delivery_status != 'pending' THEN
                RETURN json_build_object('success', false, 'error', 'Seules les commandes en attente peuvent être acceptées');
            END IF;
            IF NOT is_org_member(current_order.seller_organization_id) THEN
                RETURN json_build_object('success', false, 'error', 'Seul le vendeur peut accepter la commande');
            END IF;
            
        WHEN 'delivered' THEN
            -- Seul le vendeur peut marquer comme livré
            IF current_order.delivery_status != 'accepted' THEN
                RETURN json_build_object('success', false, 'error', 'Seules les commandes acceptées peuvent être livrées');
            END IF;
            IF NOT is_org_member(current_order.seller_organization_id) THEN
                RETURN json_build_object('success', false, 'error', 'Seul le vendeur peut confirmer la livraison');
            END IF;
            
        WHEN 'received' THEN
            -- Seul l'acheteur peut confirmer la réception
            IF current_order.delivery_status != 'delivered' THEN
                RETURN json_build_object('success', false, 'error', 'Seules les commandes livrées peuvent être réceptionnées');
            END IF;
            IF current_order.buyer_id != auth.uid() THEN
                RETURN json_build_object('success', false, 'error', 'Seul l''acheteur peut confirmer la réception');
            END IF;
            
        WHEN 'cancelled' THEN
            -- Annulation possible seulement si pending par acheteur ou vendeur
            IF current_order.delivery_status != 'pending' THEN
                RETURN json_build_object('success', false, 'error', 'Seules les commandes en attente peuvent être annulées');
            END IF;
            IF current_order.buyer_id != auth.uid() AND NOT is_org_member(current_order.seller_organization_id) THEN
                RETURN json_build_object('success', false, 'error', 'Vous n''avez pas l''autorisation d''annuler cette commande');
            END IF;
            
        ELSE
            RETURN json_build_object('success', false, 'error', 'Statut de livraison non valide');
    END CASE;
    
    -- Effectuer la mise à jour
    UPDATE public.orders 
    SET delivery_status = new_delivery_status 
    WHERE id = order_id;
    
    RETURN json_build_object('success', true, 'message', 'Statut de livraison mis à jour');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- VIEW POUR FACILITER LES REQUÊTES
-- =====================================================

CREATE OR REPLACE VIEW public.orders_with_details AS
SELECT 
    o.*,
    l.title as listing_title,
    l.product_type,
    l.price as unit_price,
    org.name as seller_name,
    p.full_name as buyer_name,
    CASE o.delivery_status
        WHEN 'pending' THEN 'En attente'
        WHEN 'accepted' THEN 'Acceptée'
        WHEN 'delivered' THEN 'Livrée'
        WHEN 'received' THEN 'Réceptionnée'
        WHEN 'cancelled' THEN 'Annulée'
        ELSE 'Inconnu'
    END as delivery_status_fr
FROM public.orders o
LEFT JOIN public.listings l ON o.listing_id = l.id
LEFT JOIN public.organizations org ON o.seller_organization_id = org.id
LEFT JOIN public.profiles p ON o.buyer_id = p.user_id;

-- =====================================================
-- COMMENTAIRES ET DOCUMENTATION
-- =====================================================

COMMENT ON TABLE public.orders IS 'Table des commandes avec workflow de livraison: delivery_status gère le flux pending → accepted → delivered → received';
COMMENT ON COLUMN public.orders.delivery_status IS 'Statut de livraison: pending → accepted → delivered → received (ou cancelled depuis pending)';
COMMENT ON COLUMN public.orders.delivered_at IS 'Date/heure de confirmation de livraison (auto-rempli)';
COMMENT ON COLUMN public.orders.received_at IS 'Date/heure de confirmation de réception (auto-rempli)';
COMMENT ON COLUMN public.orders.listing_id IS 'Référence vers le produit commandé';
COMMENT ON FUNCTION public.update_delivery_status(UUID, public.order_status_enum) IS 'Met à jour le statut de livraison avec validation des permissions et du workflow';
COMMENT ON VIEW public.orders_with_details IS 'Vue enrichie des commandes avec détails des produits et utilisateurs';

-- =====================================================
-- RÉSUMÉ
-- =====================================================

SELECT 
    '✅ WORKFLOW DE LIVRAISON AJOUTÉ' as status,
    'Nouvelle colonne: delivery_status (pending → accepted → delivered → received)' as workflow,
    'Fonction: update_delivery_status() pour gérer les changements' as function,
    'Vue: orders_with_details pour les requêtes enrichies' as view,
    'Triggers automatiques pour delivered_at/received_at' as automation;