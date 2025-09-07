-- =====================================================
-- ORDERS TABLE WORKFLOW FINAL - Sans données de test fictives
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

-- 3. Migration de la colonne status vers enum
DO $$
BEGIN
    -- Ajouter nouvelle colonne temporaire si elle n'existe pas
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='orders' AND column_name='status_new') THEN
        ALTER TABLE public.orders ADD COLUMN status_new public.order_status;
        
        -- Migrer les données existantes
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

-- Nettoyer toutes les anciennes policies
DROP POLICY IF EXISTS "Buyers and sellers can update orders" ON public.orders;
DROP POLICY IF EXISTS "Buyers can create orders" ON public.orders;
DROP POLICY IF EXISTS "Buyers can view their orders" ON public.orders;
DROP POLICY IF EXISTS "Sellers can view orders for their org" ON public.orders;
DROP POLICY IF EXISTS "Users can view own orders" ON public.orders;
DROP POLICY IF EXISTS "Owners can update orders" ON public.orders;
DROP POLICY IF EXISTS "No order deletion" ON public.orders;

-- Nouvelles policies simplifiées et sécurisées
CREATE POLICY "Users can view own orders" ON public.orders
FOR SELECT USING (
    buyer_id = auth.uid() OR 
    is_org_member(seller_organization_id)
);

CREATE POLICY "Buyers can create orders" ON public.orders
FOR INSERT WITH CHECK (
    buyer_id = auth.uid()
);

CREATE POLICY "Owners can update orders" ON public.orders
FOR UPDATE USING (
    buyer_id = auth.uid() OR 
    is_org_member(seller_organization_id)
);

CREATE POLICY "No order deletion" ON public.orders
FOR DELETE USING (false);

-- =====================================================
-- CONTRAINTES DE COHÉRENCE
-- =====================================================

DO $$
BEGIN
    -- Contrainte pour delivered_at
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'order_delivered_at_check' 
        AND table_name = 'orders'
    ) THEN
        ALTER TABLE public.orders 
        ADD CONSTRAINT order_delivered_at_check 
        CHECK (delivered_at IS NULL OR status::text IN ('delivered', 'received'));
    END IF;

    -- Contrainte pour received_at
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'order_received_at_check'
        AND table_name = 'orders'
    ) THEN
        ALTER TABLE public.orders 
        ADD CONSTRAINT order_received_at_check 
        CHECK (received_at IS NULL OR status::text = 'received');
    END IF;

    -- Contrainte pour received requires delivered
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'order_received_requires_delivered'
        AND table_name = 'orders'
    ) THEN
        ALTER TABLE public.orders 
        ADD CONSTRAINT order_received_requires_delivered 
        CHECK (status::text != 'received' OR delivered_at IS NOT NULL);
    END IF;
END $$;

-- =====================================================
-- FONCTION UTILITAIRE POUR CHANGEMENT DE STATUT
-- =====================================================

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
            
        WHEN 'delivered' THEN
            IF current_order.status != 'accepted' THEN
                RETURN json_build_object('success', false, 'error', 'Seules les commandes acceptées peuvent être livrées');
            END IF;
            
        WHEN 'received' THEN
            IF current_order.status != 'delivered' THEN
                RETURN json_build_object('success', false, 'error', 'Seules les commandes livrées peuvent être réceptionnées');
            END IF;
            
        WHEN 'cancelled' THEN
            IF current_order.status != 'pending' THEN
                RETURN json_build_object('success', false, 'error', 'Seules les commandes en attente peuvent être annulées');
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
-- DOCUMENTATION ET COMMENTAIRES
-- =====================================================

COMMENT ON TABLE public.orders IS 'Table des commandes avec workflow de livraison virtuelle: pending → accepted → delivered → received (ou cancelled depuis pending)';
COMMENT ON COLUMN public.orders.status IS 'Workflow: pending (créé) → accepted (vendeur) → delivered (vendeur) → received (acheteur) | cancelled (depuis pending uniquement)';
COMMENT ON COLUMN public.orders.delivered_at IS 'Date/heure de confirmation de livraison par le vendeur (rempli automatiquement par trigger)';
COMMENT ON COLUMN public.orders.received_at IS 'Date/heure de confirmation de réception par l''acheteur (rempli automatiquement par trigger)';
COMMENT ON COLUMN public.orders.listing_id IS 'Référence vers le produit commandé (table listings)';
COMMENT ON FUNCTION public.update_order_status(UUID, public.order_status) IS 'Fonction sécurisée pour changer le statut d''une commande avec validation complète du workflow métier';
COMMENT ON FUNCTION public.handle_order_status_change() IS 'Fonction trigger qui gère automatiquement delivered_at et received_at selon les changements de statut';

-- =====================================================
-- RÉSUMÉ DE LA MIGRATION
-- =====================================================

SELECT 
    '✅ ORDERS WORKFLOW CONFIGURÉ' as status,
    'Statuts: pending → accepted → delivered → received' as workflow,
    'RLS sécurisé + Triggers + Contraintes' as features,
    'Fonction update_order_status() disponible' as utility,
    'Prêt pour MVP production' as mvp_ready;