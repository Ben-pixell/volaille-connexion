-- =====================================================
-- ORDERS TABLE WORKFLOW - VERSION FINALE
-- =====================================================

-- 1. Ajout des nouvelles colonnes
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS listing_id UUID REFERENCES public.listings(id),
ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS received_at TIMESTAMP WITH TIME ZONE;

-- 2. Création de l'enum order_status
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_status') THEN
        CREATE TYPE public.order_status AS ENUM (
            'pending',
            'accepted', 
            'delivered',
            'received',
            'cancelled'
        );
    END IF;
END $$;

-- 3. Migration de la colonne status vers enum (approche sécurisée)
DO $$
BEGIN
    -- Ajouter nouvelle colonne temporaire
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='orders' AND column_name='status_new') THEN
        ALTER TABLE public.orders ADD COLUMN status_new public.order_status;
        
        -- Migrer les données
        UPDATE public.orders 
        SET status_new = CASE 
            WHEN status = 'pending' THEN 'pending'::public.order_status
            WHEN status = 'confirmed' THEN 'accepted'::public.order_status
            ELSE 'pending'::public.order_status
        END;
        
        -- Supprimer ancienne colonne et renommer
        ALTER TABLE public.orders DROP COLUMN status CASCADE;
        ALTER TABLE public.orders RENAME COLUMN status_new TO status;
        
        -- Définir contraintes
        ALTER TABLE public.orders ALTER COLUMN status SET NOT NULL;
        ALTER TABLE public.orders ALTER COLUMN status SET DEFAULT 'pending'::public.order_status;
    END IF;
END $$;

-- =====================================================
-- TRIGGERS POUR DATES AUTOMATIQUES
-- =====================================================

CREATE OR REPLACE FUNCTION public.handle_order_status_change()
RETURNS TRIGGER AS $$
BEGIN
    -- Gestion automatique des dates selon le statut
    CASE NEW.status
        WHEN 'delivered' THEN
            IF OLD.status IS NULL OR OLD.status != 'delivered' THEN
                NEW.delivered_at = NOW();
            END IF;
        WHEN 'received' THEN
            IF OLD.status IS NULL OR OLD.status != 'received' THEN
                NEW.received_at = NOW();
                -- S'assurer que delivered_at existe
                IF NEW.delivered_at IS NULL THEN
                    NEW.delivered_at = NOW();
                END IF;
            END IF;
        ELSE
            -- Reset des dates pour autres statuts
            IF NEW.status NOT IN ('delivered', 'received') THEN
                NEW.delivered_at = NULL;
                NEW.received_at = NULL;
            END IF;
    END CASE;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Création du trigger
DROP TRIGGER IF EXISTS order_status_change_trigger ON public.orders;
CREATE TRIGGER order_status_change_trigger
    BEFORE UPDATE ON public.orders
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_order_status_change();

-- =====================================================
-- RLS POLICIES 
-- =====================================================

-- Nettoyer les anciennes policies
DROP POLICY IF EXISTS "Buyers and sellers can update orders" ON public.orders;
DROP POLICY IF EXISTS "Buyers can create orders" ON public.orders;
DROP POLICY IF EXISTS "Buyers can view their orders" ON public.orders;
DROP POLICY IF EXISTS "Sellers can view orders for their org" ON public.orders;
DROP POLICY IF EXISTS "Users can view own orders" ON public.orders;
DROP POLICY IF EXISTS "Owners can update orders" ON public.orders;
DROP POLICY IF EXISTS "No order deletion" ON public.orders;

-- Policy lecture : acheteurs et vendeurs voient leurs commandes
CREATE POLICY "Users can view own orders" ON public.orders
FOR SELECT USING (
    buyer_id = auth.uid() OR 
    is_org_member(seller_organization_id)
);

-- Policy création : seuls acheteurs créent des commandes
CREATE POLICY "Buyers can create orders" ON public.orders
FOR INSERT WITH CHECK (
    buyer_id = auth.uid()
);

-- Policy mise à jour : propriétaires peuvent modifier
CREATE POLICY "Owners can update orders" ON public.orders
FOR UPDATE USING (
    buyer_id = auth.uid() OR 
    is_org_member(seller_organization_id)
);

-- Pas de suppression pour préserver l'historique
CREATE POLICY "No order deletion" ON public.orders
FOR DELETE USING (false);

-- =====================================================
-- CONTRAINTES DE COHÉRENCE (approche idempotente)
-- =====================================================

DO $$
BEGIN
    -- Contrainte pour delivered_at
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'order_delivered_at_check'
    ) THEN
        ALTER TABLE public.orders 
        ADD CONSTRAINT order_delivered_at_check 
        CHECK (delivered_at IS NULL OR status::text IN ('delivered', 'received'));
    END IF;

    -- Contrainte pour received_at
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'order_received_at_check'
    ) THEN
        ALTER TABLE public.orders 
        ADD CONSTRAINT order_received_at_check 
        CHECK (received_at IS NULL OR status::text = 'received');
    END IF;

    -- Contrainte pour received requires delivered
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'order_received_requires_delivered'
    ) THEN
        ALTER TABLE public.orders 
        ADD CONSTRAINT order_received_requires_delivered 
        CHECK (status::text != 'received' OR delivered_at IS NOT NULL);
    END IF;
END $$;

-- =====================================================
-- FONCTION UTILITAIRE POUR CHANGEMENT DE STATUT
-- =====================================================

-- Fonction pour valider et changer le statut de commande
CREATE OR REPLACE FUNCTION public.update_order_status(
    order_id UUID,
    new_status public.order_status
)
RETURNS JSON AS $$
DECLARE
    current_order RECORD;
BEGIN
    -- Récupérer la commande actuelle
    SELECT * INTO current_order FROM public.orders WHERE id = order_id;
    
    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'error', 'Commande non trouvée');
    END IF;
    
    -- Validation des transitions de statut
    IF current_order.status = new_status THEN
        RETURN json_build_object('success', false, 'error', 'Statut déjà défini');
    END IF;
    
    -- Validation workflow métier
    CASE new_status
        WHEN 'accepted' THEN
            IF current_order.status != 'pending' THEN
                RETURN json_build_object('success', false, 'error', 'Seules les commandes en attente peuvent être acceptées');
            END IF;
            -- Vérifier que c'est le vendeur
            IF NOT is_org_member(current_order.seller_organization_id) THEN
                RETURN json_build_object('success', false, 'error', 'Seul le vendeur peut accepter');
            END IF;
            
        WHEN 'delivered' THEN
            IF current_order.status != 'accepted' THEN
                RETURN json_build_object('success', false, 'error', 'Seules les commandes acceptées peuvent être livrées');
            END IF;
            -- Vérifier que c'est le vendeur
            IF NOT is_org_member(current_order.seller_organization_id) THEN
                RETURN json_build_object('success', false, 'error', 'Seul le vendeur peut marquer comme livré');
            END IF;
            
        WHEN 'received' THEN
            IF current_order.status != 'delivered' THEN
                RETURN json_build_object('success', false, 'error', 'Seules les commandes livrées peuvent être réceptionnées');
            END IF;
            -- Vérifier que c'est l'acheteur
            IF current_order.buyer_id != auth.uid() THEN
                RETURN json_build_object('success', false, 'error', 'Seul l''acheteur peut confirmer la réception');
            END IF;
            
        WHEN 'cancelled' THEN
            IF current_order.status != 'pending' THEN
                RETURN json_build_object('success', false, 'error', 'Seules les commandes en attente peuvent être annulées');
            END IF;
            -- Acheteur ou vendeur peuvent annuler
            IF current_order.buyer_id != auth.uid() AND NOT is_org_member(current_order.seller_organization_id) THEN
                RETURN json_build_object('success', false, 'error', 'Vous n''êtes pas autorisé à annuler cette commande');
            END IF;
            
        ELSE
            RETURN json_build_object('success', false, 'error', 'Statut non valide');
    END CASE;
    
    -- Effectuer la mise à jour
    UPDATE public.orders 
    SET status = new_status 
    WHERE id = order_id;
    
    RETURN json_build_object('success', true, 'message', 'Statut mis à jour avec succès');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- DONNÉES DE TEST
-- =====================================================

-- Seed data (idempotent)
DO $$
BEGIN
    -- Profiles test
    INSERT INTO public.profiles (user_id, username, full_name, city) VALUES
    ('11111111-1111-1111-1111-111111111111'::UUID, 'acheteur_test', 'Jean Acheteur', 'Dakar'),
    ('22222222-2222-2222-2222-222222222222'::UUID, 'vendeur_test', 'Marie Éleveuse', 'Thiès')
    ON CONFLICT (user_id) DO NOTHING;
    
    -- Organisation test
    INSERT INTO public.organizations (id, name, slug, created_by, description) VALUES
    ('33333333-3333-3333-3333-333333333333'::UUID, 'Ferme Test SARL', 'ferme-test-sarl',
     '22222222-2222-2222-2222-222222222222'::UUID, 'Ferme de volailles de test')
    ON CONFLICT (id) DO NOTHING;
    
    -- Membership
    INSERT INTO public.organization_members (organization_id, user_id, role) VALUES
    ('33333333-3333-3333-3333-333333333333'::UUID, '22222222-2222-2222-2222-222222222222'::UUID, 'owner'::membership_role)
    ON CONFLICT (organization_id, user_id) DO NOTHING;
    
    -- Listing test
    INSERT INTO public.listings (id, title, description, product_type, price, quantity, unit, organization_id, created_by) VALUES
    ('44444444-4444-4444-4444-444444444444'::UUID, 'Poulets Premium', 
     'Poulets de qualité élevés au grain', 'Poulet', 5000, 50, 'pièce',
     '33333333-3333-3333-3333-333333333333'::UUID, '22222222-2222-2222-2222-222222222222'::UUID)
    ON CONFLICT (id) DO NOTHING;
    
    -- Inquiry test
    INSERT INTO public.inquiries (id, from_user_id, to_organization_id, listing_id, message, quantity, status) VALUES
    ('66666666-6666-6666-6666-666666666666'::UUID, '11111111-1111-1111-1111-111111111111'::UUID,
     '33333333-3333-3333-3333-333333333333'::UUID, '44444444-4444-4444-4444-444444444444'::UUID,
     'Commande de 5 poulets pour le weekend', 5, 'responded')
    ON CONFLICT (id) DO NOTHING;
    
    -- Order test
    INSERT INTO public.orders (id, buyer_id, seller_organization_id, listing_id, inquiry_id, total_amount, delivery_address, notes, status) VALUES
    ('55555555-5555-5555-5555-555555555555'::UUID, '11111111-1111-1111-1111-111111111111'::UUID,
     '33333333-3333-3333-3333-333333333333'::UUID, '44444444-4444-4444-4444-444444444444'::UUID,
     '66666666-6666-6666-6666-666666666666'::UUID, 25000,
     'Quartier Liberté 6, Dakar', 'Livraison weekend, poulets frais', 'pending'::public.order_status)
    ON CONFLICT (id) DO NOTHING;
    
    RAISE NOTICE 'Données de test créées avec succès';
END $$;

-- =====================================================
-- DOCUMENTATION ET COMMENTAIRES
-- =====================================================

COMMENT ON TABLE public.orders IS 'Table des commandes avec workflow de livraison virtuelle: pending → accepted → delivered → received (ou cancelled)';
COMMENT ON COLUMN public.orders.status IS 'Statut: pending (créé) → accepted (vendeur) → delivered (vendeur) → received (acheteur) | cancelled (si pending)';
COMMENT ON COLUMN public.orders.delivered_at IS 'Date/heure de confirmation de livraison par le vendeur (trigger automatique)';
COMMENT ON COLUMN public.orders.received_at IS 'Date/heure de confirmation de réception par l''acheteur (trigger automatique)';
COMMENT ON COLUMN public.orders.listing_id IS 'Référence vers le produit commandé (table listings)';
COMMENT ON FUNCTION public.update_order_status(UUID, public.order_status) IS 'Fonction sécurisée pour changer le statut d''une commande avec validation du workflow métier';
COMMENT ON FUNCTION public.handle_order_status_change() IS 'Trigger function qui gère automatiquement delivered_at et received_at selon les changements de statut';

-- =====================================================
-- RÉSUMÉ DE LA MIGRATION
-- =====================================================

SELECT 
    '✅ MIGRATION ORDERS TERMINÉE' as status,
    'Workflow: pending → accepted → delivered → received' as workflow,
    'RLS sécurisé + Triggers automatiques' as features,
    'Fonction update_order_status() disponible' as utility;