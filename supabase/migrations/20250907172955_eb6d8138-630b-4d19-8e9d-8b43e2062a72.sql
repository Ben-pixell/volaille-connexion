-- =====================================================
-- ORDERS TABLE WITH VIRTUAL DELIVERY WORKFLOW - FIXED
-- =====================================================

-- Ajout des nouvelles colonnes pour le workflow de livraison
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS listing_id UUID REFERENCES public.listings(id),
ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS received_at TIMESTAMP WITH TIME ZONE;

-- Création du type enum pour les statuts si il n'existe pas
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

-- Mise à jour de la colonne status - approche sécurisée
-- 1. Ajouter une nouvelle colonne temporaire
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS status_new public.order_status;

-- 2. Migrer les données existantes
UPDATE public.orders 
SET status_new = CASE 
    WHEN status = 'pending' THEN 'pending'::public.order_status
    WHEN status = 'confirmed' THEN 'accepted'::public.order_status
    ELSE 'pending'::public.order_status
END
WHERE status_new IS NULL;

-- 3. Supprimer l'ancienne colonne et renommer
ALTER TABLE public.orders DROP COLUMN IF EXISTS status CASCADE;
ALTER TABLE public.orders RENAME COLUMN status_new TO status;

-- 4. Définir la valeur par défaut
ALTER TABLE public.orders ALTER COLUMN status SET DEFAULT 'pending'::public.order_status;
ALTER TABLE public.orders ALTER COLUMN status SET NOT NULL;

-- =====================================================
-- CONTRAINTES DE COHÉRENCE DES DONNÉES
-- =====================================================

-- Contraintes avec cast explicites pour éviter les erreurs de type
ALTER TABLE public.orders 
ADD CONSTRAINT delivered_at_requires_delivered_status 
CHECK (
    delivered_at IS NULL OR 
    status::text IN ('delivered', 'received')
);

ALTER TABLE public.orders 
ADD CONSTRAINT received_at_requires_received_status 
CHECK (
    received_at IS NULL OR 
    status::text = 'received'
);

ALTER TABLE public.orders 
ADD CONSTRAINT received_requires_delivered 
CHECK (
    status::text != 'received' OR 
    delivered_at IS NOT NULL
);

-- =====================================================
-- TRIGGERS POUR GESTION AUTOMATIQUE DES DATES
-- =====================================================

-- Fonction trigger pour gérer les dates de livraison et réception
CREATE OR REPLACE FUNCTION public.handle_order_status_change()
RETURNS TRIGGER AS $$
BEGIN
    -- Si le statut passe à 'delivered', enregistrer delivered_at
    IF NEW.status = 'delivered' AND (OLD.status IS NULL OR OLD.status != 'delivered') THEN
        NEW.delivered_at = NOW();
    END IF;
    
    -- Si le statut passe à 'received', enregistrer received_at
    IF NEW.status = 'received' AND (OLD.status IS NULL OR OLD.status != 'received') THEN
        NEW.received_at = NOW();
    END IF;
    
    -- Nettoyage des dates selon les changements de statut
    IF NEW.status NOT IN ('delivered', 'received') THEN
        NEW.delivered_at = NULL;
        NEW.received_at = NULL;
    ELSIF NEW.status = 'delivered' AND OLD.status = 'received' THEN
        NEW.received_at = NULL;
    END IF;
    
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
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================

-- Suppression des anciennes policies
DROP POLICY IF EXISTS "Buyers and sellers can update orders" ON public.orders;
DROP POLICY IF EXISTS "Buyers can create orders" ON public.orders;
DROP POLICY IF EXISTS "Buyers can view their orders" ON public.orders;
DROP POLICY IF EXISTS "Sellers can view orders for their org" ON public.orders;

-- Policy de lecture : acheteurs et vendeurs voient leurs commandes
CREATE POLICY "Users can view their own orders" ON public.orders
FOR SELECT USING (
    buyer_id = auth.uid() OR 
    is_org_member(seller_organization_id)
);

-- Policy de création : seuls les acheteurs créent des commandes
CREATE POLICY "Buyers can create orders" ON public.orders
FOR INSERT WITH CHECK (
    buyer_id = auth.uid()
);

-- Policy de mise à jour avec règles métier strictes
CREATE POLICY "Controlled order status updates" ON public.orders
FOR UPDATE USING (
    -- Seuls les propriétaires peuvent modifier
    buyer_id = auth.uid() OR 
    is_org_member(seller_organization_id)
) WITH CHECK (
    CASE 
        -- Vendeur peut passer de 'pending' à 'accepted'
        WHEN NEW.status = 'accepted' THEN 
            is_org_member(seller_organization_id) AND 
            OLD.status = 'pending'
        
        -- Vendeur peut passer de 'accepted' à 'delivered'
        WHEN NEW.status = 'delivered' THEN 
            is_org_member(seller_organization_id) AND 
            OLD.status = 'accepted'
        
        -- Acheteur peut passer de 'delivered' à 'received'
        WHEN NEW.status = 'received' THEN 
            buyer_id = auth.uid() AND 
            OLD.status = 'delivered'
        
        -- Annulation possible pour commandes 'pending' par les deux parties
        WHEN NEW.status = 'cancelled' THEN 
            OLD.status = 'pending' AND (
                buyer_id = auth.uid() OR 
                is_org_member(seller_organization_id)
            )
        
        -- Autres modifications (adresse, notes, etc.) autorisées
        ELSE (
            -- Pas de changement de statut ou changement autorisé
            NEW.status = OLD.status OR (
                buyer_id = auth.uid() OR 
                is_org_member(seller_organization_id)
            )
        )
    END
);

-- Suppression interdite pour préserver l'historique
CREATE POLICY "No order deletion allowed" ON public.orders
FOR DELETE USING (false);

-- =====================================================
-- DONNÉES DE TEST (SEED)
-- =====================================================

-- Insérer des données de test seulement si elles n'existent pas déjà
DO $$
BEGIN
    -- Profil acheteur test
    INSERT INTO public.profiles (user_id, username, full_name, city)
    VALUES (
        '11111111-1111-1111-1111-111111111111'::UUID,
        'buyer_test',
        'Jean Acheteur',
        'Dakar'
    ) ON CONFLICT (user_id) DO NOTHING;
    
    -- Profil vendeur test
    INSERT INTO public.profiles (user_id, username, full_name, city)
    VALUES (
        '22222222-2222-2222-2222-222222222222'::UUID,
        'seller_test', 
        'Marie Éleveuse',
        'Thiès'
    ) ON CONFLICT (user_id) DO NOTHING;
    
    -- Organisation test
    INSERT INTO public.organizations (id, name, slug, created_by, description)
    VALUES (
        '33333333-3333-3333-3333-333333333333'::UUID,
        'Ferme Test SARL',
        'ferme-test-sarl',
        '22222222-2222-2222-2222-222222222222'::UUID,
        'Ferme de volailles pour tests de développement'
    ) ON CONFLICT (id) DO NOTHING;
    
    -- Membership organisation
    INSERT INTO public.organization_members (organization_id, user_id, role)
    VALUES (
        '33333333-3333-3333-3333-333333333333'::UUID,
        '22222222-2222-2222-2222-222222222222'::UUID,
        'owner'::membership_role
    ) ON CONFLICT (organization_id, user_id) DO NOTHING;
    
    -- Listing test
    INSERT INTO public.listings (
        id, title, description, product_type, price, quantity, unit,
        organization_id, created_by, availability
    ) VALUES (
        '44444444-4444-4444-4444-444444444444'::UUID,
        'Poulets de Chair Premium',
        'Poulets élevés au grain, sans antibiotiques. Qualité supérieure.',
        'Poulet',
        5000,
        50,
        'pièce',
        '33333333-3333-3333-3333-333333333333'::UUID,
        '22222222-2222-2222-2222-222222222222'::UUID,
        true
    ) ON CONFLICT (id) DO NOTHING;
    
    -- Inquiry test (nécessaire pour la FK)
    INSERT INTO public.inquiries (
        id, from_user_id, to_organization_id, listing_id,
        message, quantity, status
    ) VALUES (
        '66666666-6666-6666-6666-666666666666'::UUID,
        '11111111-1111-1111-1111-111111111111'::UUID,
        '33333333-3333-3333-3333-333333333333'::UUID,
        '44444444-4444-4444-4444-444444444444'::UUID,
        'Je souhaite commander 5 poulets de qualité pour ce weekend.',
        5,
        'responded'
    ) ON CONFLICT (id) DO NOTHING;
    
    -- Commande test
    INSERT INTO public.orders (
        id, buyer_id, seller_organization_id, listing_id, inquiry_id,
        total_amount, delivery_address, notes, status
    ) VALUES (
        '55555555-5555-5555-5555-555555555555'::UUID,
        '11111111-1111-1111-1111-111111111111'::UUID,
        '33333333-3333-3333-3333-333333333333'::UUID,
        '44444444-4444-4444-4444-444444444444'::UUID,
        '66666666-6666-6666-6666-666666666666'::UUID,
        25000, -- 5 poulets × 5000 FCFA
        'Quartier Liberté 6, Extension, Dakar',
        'Livraison prévue samedi matin, poulets frais',
        'pending'::public.order_status
    ) ON CONFLICT (id) DO NOTHING;
    
    RAISE NOTICE 'Données de test insérées avec succès';
END $$;

-- =====================================================
-- COMMENTAIRES ET DOCUMENTATION
-- =====================================================

COMMENT ON TABLE public.orders IS 'Table des commandes avec workflow de livraison virtuelle: pending → accepted → delivered → received';
COMMENT ON COLUMN public.orders.status IS 'Workflow: pending (créée) → accepted (vendeur) → delivered (vendeur) → received (acheteur) | cancelled';
COMMENT ON COLUMN public.orders.delivered_at IS 'Timestamp automatique quand vendeur confirme livraison (status = delivered)';
COMMENT ON COLUMN public.orders.received_at IS 'Timestamp automatique quand acheteur confirme réception (status = received)';
COMMENT ON COLUMN public.orders.listing_id IS 'Référence vers le produit commandé depuis listings table';

COMMENT ON FUNCTION public.handle_order_status_change() IS 'Trigger function: gère automatiquement delivered_at et received_at selon changements de status';

-- Affichage résumé
SELECT 
    'Migration orders workflow terminée!' as status,
    'Table mise à jour avec enum order_status et triggers' as details,
    'RLS policies strictes + données de test ajoutées' as security;