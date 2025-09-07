-- =====================================================
-- ORDERS WORKFLOW - Migration complète et propre
-- =====================================================

-- 1. Ajout des colonnes pour le workflow de livraison
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS listing_id UUID REFERENCES public.listings(id),
ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS received_at TIMESTAMP WITH TIME ZONE;

-- 2. Création de l'enum pour les statuts de commande
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_status_enum') THEN
        CREATE TYPE public.order_status_enum AS ENUM (
            'pending',
            'accepted', 
            'delivered',
            'received',
            'cancelled'
        );
    END IF;
END $$;

-- 3. Remplacer la colonne status par l'enum (table vide donc pas de problème)
ALTER TABLE public.orders DROP COLUMN IF EXISTS status;
ALTER TABLE public.orders 
ADD COLUMN status public.order_status_enum DEFAULT 'pending'::public.order_status_enum NOT NULL;

-- =====================================================
-- FONCTION TRIGGER POUR DATES AUTOMATIQUES
-- =====================================================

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
                    NEW.delivered_at = NOW() - INTERVAL '1 minute'; -- Légèrement avant received_at
                END IF;
            ELSE
                -- Pour pending, accepted, cancelled : ne pas toucher aux dates
                NULL;
        END CASE;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Créer le trigger
DROP TRIGGER IF EXISTS order_status_change_trigger ON public.orders;
CREATE TRIGGER order_status_change_trigger
    BEFORE INSERT OR UPDATE ON public.orders
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_order_status_change();

-- =====================================================
-- FONCTION SÉCURISÉE POUR CHANGEMENT DE STATUT
-- =====================================================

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
            -- Seul le vendeur peut accepter une commande pending
            IF current_order.status != 'pending' THEN
                RETURN json_build_object('success', false, 'error', 'Seules les commandes en attente peuvent être acceptées');
            END IF;
            IF NOT is_org_member(current_order.seller_organization_id) THEN
                RETURN json_build_object('success', false, 'error', 'Seul le vendeur peut accepter');
            END IF;
            
        WHEN 'delivered' THEN
            -- Seul le vendeur peut marquer comme livré
            IF current_order.status != 'accepted' THEN
                RETURN json_build_object('success', false, 'error', 'Seules les commandes acceptées peuvent être marquées comme livrées');
            END IF;
            IF NOT is_org_member(current_order.seller_organization_id) THEN
                RETURN json_build_object('success', false, 'error', 'Seul le vendeur peut confirmer la livraison');
            END IF;
            
        WHEN 'received' THEN
            -- Seul l'acheteur peut confirmer réception
            IF current_order.status != 'delivered' THEN
                RETURN json_build_object('success', false, 'error', 'Seules les commandes livrées peuvent être réceptionnées');
            END IF;
            IF current_order.buyer_id != auth.uid() THEN
                RETURN json_build_object('success', false, 'error', 'Seul l''acheteur peut confirmer la réception');
            END IF;
            
        WHEN 'cancelled' THEN
            -- Annulation possible seulement pour les commandes pending
            IF current_order.status != 'pending' THEN
                RETURN json_build_object('success', false, 'error', 'Seules les commandes en attente peuvent être annulées');
            END IF;
            -- Acheteur ou vendeur peuvent annuler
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
            -- Notifier le vendeur que c'est terminé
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- VUE ENRICHIE POUR REQUÊTES FACILES
-- =====================================================

CREATE OR REPLACE VIEW public.orders_detailed AS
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

-- =====================================================
-- CONTRAINTES DE COHÉRENCE
-- =====================================================

-- Contrainte pour s'assurer que received_at >= delivered_at
ALTER TABLE public.orders 
ADD CONSTRAINT orders_delivery_dates_order_check 
CHECK (delivered_at IS NULL OR received_at IS NULL OR received_at >= delivered_at);

-- =====================================================
-- DOCUMENTATION COMPLÈTE
-- =====================================================

COMMENT ON TABLE public.orders IS 'Commandes avec workflow: pending → accepted → delivered → received (ou cancelled depuis pending)';
COMMENT ON COLUMN public.orders.status IS 'Statut workflow: pending (créé) → accepted (vendeur) → delivered (vendeur) → received (acheteur) | cancelled';
COMMENT ON COLUMN public.orders.listing_id IS 'Référence vers le produit commandé (listings table)';
COMMENT ON COLUMN public.orders.delivered_at IS 'Timestamp automatique: quand vendeur confirme livraison';
COMMENT ON COLUMN public.orders.received_at IS 'Timestamp automatique: quand acheteur confirme réception';
COMMENT ON FUNCTION public.update_order_status(UUID, public.order_status_enum) IS 'Fonction sécurisée: change statut avec validation permissions + workflow + notifications';
COMMENT ON VIEW public.orders_detailed IS 'Vue enrichie: commandes avec détails produits, vendeurs, acheteurs et calculs';

-- =====================================================
-- RÉSUMÉ FINAL
-- =====================================================

SELECT 
    '🎉 SYSTÈME ORDERS COMPLET' as message,
    'Workflow: pending → accepted → delivered → received' as workflow,
    'Sécurité: RLS + validation permissions' as security,
    'Automation: triggers dates + notifications' as features,
    'Prêt pour production MVP' as status;