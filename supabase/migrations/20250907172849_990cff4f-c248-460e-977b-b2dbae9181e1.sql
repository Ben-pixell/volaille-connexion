-- =====================================================
-- ORDERS TABLE WITH VIRTUAL DELIVERY WORKFLOW
-- =====================================================
-- Mise à jour de la table orders existante pour le workflow de livraison

-- Ajout des nouvelles colonnes pour le workflow de livraison
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS listing_id UUID REFERENCES public.listings(id),
ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS received_at TIMESTAMP WITH TIME ZONE;

-- Mise à jour du type enum pour les nouveaux statuts
-- Création d'un nouveau type pour les statuts de commande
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

-- Mise à jour de la colonne status pour utiliser le nouveau type
-- D'abord, nous devons modifier la colonne existante
ALTER TABLE public.orders 
ALTER COLUMN status DROP DEFAULT;

ALTER TABLE public.orders 
ALTER COLUMN status TYPE public.order_status 
USING status::public.order_status;

ALTER TABLE public.orders 
ALTER COLUMN status SET DEFAULT 'pending'::public.order_status;

-- Ajout de contraintes pour assurer la cohérence des données
ALTER TABLE public.orders 
ADD CONSTRAINT delivered_at_requires_delivered_status 
CHECK (delivered_at IS NULL OR status IN ('delivered', 'received'));

ALTER TABLE public.orders 
ADD CONSTRAINT received_at_requires_received_status 
CHECK (received_at IS NULL OR status = 'received');

ALTER TABLE public.orders 
ADD CONSTRAINT received_requires_delivered 
CHECK (status != 'received' OR delivered_at IS NOT NULL);

-- =====================================================
-- TRIGGERS POUR GESTION AUTOMATIQUE DES DATES
-- =====================================================

-- Fonction trigger pour gérer les dates de livraison et réception
CREATE OR REPLACE FUNCTION public.handle_order_status_change()
RETURNS TRIGGER AS $$
BEGIN
    -- Si le statut passe à 'delivered', enregistrer delivered_at
    IF NEW.status = 'delivered' AND OLD.status != 'delivered' THEN
        NEW.delivered_at = NOW();
    END IF;
    
    -- Si le statut passe à 'received', enregistrer received_at
    IF NEW.status = 'received' AND OLD.status != 'received' THEN
        NEW.received_at = NOW();
    END IF;
    
    -- Si le statut revient en arrière, nettoyer les dates appropriées
    IF NEW.status != 'delivered' AND NEW.status != 'received' THEN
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

-- Suppression des anciennes policies pour les remplacer
DROP POLICY IF EXISTS "Buyers and sellers can update orders" ON public.orders;
DROP POLICY IF EXISTS "Buyers can create orders" ON public.orders;
DROP POLICY IF EXISTS "Buyers can view their orders" ON public.orders;
DROP POLICY IF EXISTS "Sellers can view orders for their org" ON public.orders;

-- Policy de lecture : acheteurs et vendeurs peuvent voir leurs commandes
CREATE POLICY "Users can view their own orders" ON public.orders
FOR SELECT USING (
    buyer_id = auth.uid() OR 
    is_org_member(seller_organization_id)
);

-- Policy de création : seuls les acheteurs peuvent créer des commandes
CREATE POLICY "Buyers can create orders" ON public.orders
FOR INSERT WITH CHECK (
    buyer_id = auth.uid()
);

-- Policy de mise à jour : règles spécifiques selon le statut
CREATE POLICY "Restricted order updates" ON public.orders
FOR UPDATE USING (
    -- L'acheteur peut modifier ses commandes
    buyer_id = auth.uid() OR 
    -- Le vendeur peut modifier les commandes de son organisation
    is_org_member(seller_organization_id)
) WITH CHECK (
    CASE 
        -- Seul le vendeur peut passer à 'delivered'
        WHEN NEW.status = 'delivered' THEN 
            is_org_member(seller_organization_id) AND OLD.status = 'accepted'
        
        -- Seul l'acheteur peut passer à 'received' (et seulement si déjà livré)
        WHEN NEW.status = 'received' THEN 
            buyer_id = auth.uid() AND OLD.status = 'delivered'
        
        -- Seul le vendeur peut passer à 'accepted'
        WHEN NEW.status = 'accepted' THEN 
            is_org_member(seller_organization_id) AND OLD.status = 'pending'
        
        -- Annulation possible par acheteur ou vendeur si status = 'pending'
        WHEN NEW.status = 'cancelled' THEN 
            OLD.status = 'pending' AND (
                buyer_id = auth.uid() OR 
                is_org_member(seller_organization_id)
            )
        
        -- Autres modifications autorisées pour les propriétaires légitimes
        ELSE (
            buyer_id = auth.uid() OR 
            is_org_member(seller_organization_id)
        )
    END
);

-- Policy de suppression : interdite pour préserver l'historique
CREATE POLICY "No order deletion" ON public.orders
FOR DELETE USING (false);

-- =====================================================
-- DONNÉES DE TEST (SEED)
-- =====================================================

-- Insérer des données de test seulement si elles n'existent pas
DO $$
DECLARE
    test_buyer_id UUID;
    test_seller_id UUID;
    test_org_id UUID;
    test_listing_id UUID;
BEGIN
    -- Créer un utilisateur acheteur de test (simulé)
    INSERT INTO public.profiles (user_id, username, full_name, city)
    VALUES (
        '11111111-1111-1111-1111-111111111111'::UUID,
        'buyer_test',
        'Jean Acheteur',
        'Dakar'
    ) ON CONFLICT (user_id) DO NOTHING;
    
    -- Créer un utilisateur vendeur de test (simulé)
    INSERT INTO public.profiles (user_id, username, full_name, city)
    VALUES (
        '22222222-2222-2222-2222-222222222222'::UUID,
        'seller_test', 
        'Marie Éleveuse',
        'Thiès'
    ) ON CONFLICT (user_id) DO NOTHING;
    
    -- Créer une organisation de test
    INSERT INTO public.organizations (id, name, slug, created_by, description)
    VALUES (
        '33333333-3333-3333-3333-333333333333'::UUID,
        'Ferme Test SARL',
        'ferme-test-sarl',
        '22222222-2222-2222-2222-222222222222'::UUID,
        'Ferme de test pour le développement'
    ) ON CONFLICT (id) DO NOTHING;
    
    -- Ajouter le vendeur comme membre de l'organisation
    INSERT INTO public.organization_members (organization_id, user_id, role)
    VALUES (
        '33333333-3333-3333-3333-333333333333'::UUID,
        '22222222-2222-2222-2222-222222222222'::UUID,
        'owner'::membership_role
    ) ON CONFLICT (organization_id, user_id) DO NOTHING;
    
    -- Créer une annonce de test
    INSERT INTO public.listings (
        id,
        title,
        description,
        product_type,
        price,
        quantity,
        unit,
        organization_id,
        created_by
    ) VALUES (
        '44444444-4444-4444-4444-444444444444'::UUID,
        'Poulets de chair - Qualité Premium',
        'Poulets élevés au grain, prêts à consommer. Élevage naturel sans antibiotiques.',
        'Poulet',
        5000,
        50,
        'pièce',
        '33333333-3333-3333-3333-333333333333'::UUID,
        '22222222-2222-2222-2222-222222222222'::UUID
    ) ON CONFLICT (id) DO NOTHING;
    
    -- Créer une commande de test
    INSERT INTO public.orders (
        id,
        buyer_id,
        seller_organization_id,
        listing_id,
        inquiry_id,
        total_amount,
        delivery_address,
        notes,
        status
    ) VALUES (
        '55555555-5555-5555-5555-555555555555'::UUID,
        '11111111-1111-1111-1111-111111111111'::UUID,
        '33333333-3333-3333-3333-333333333333'::UUID,
        '44444444-4444-4444-4444-444444444444'::UUID,
        '66666666-6666-6666-6666-666666666666'::UUID, -- Inquiry fictive
        25000, -- 5 poulets × 5000 FCFA
        'Quartier Liberté 6, Dakar',
        'Livraison prévue pour le weekend',
        'pending'::public.order_status
    ) ON CONFLICT (id) DO NOTHING;
    
    -- Créer une inquiry fictive pour la relation
    INSERT INTO public.inquiries (
        id,
        from_user_id,
        to_organization_id,
        listing_id,
        message,
        quantity,
        status
    ) VALUES (
        '66666666-6666-6666-6666-666666666666'::UUID,
        '11111111-1111-1111-1111-111111111111'::UUID,
        '33333333-3333-3333-3333-333333333333'::UUID,
        '44444444-4444-4444-4444-444444444444'::UUID,
        'Je souhaite commander 5 poulets pour ce weekend.',
        5,
        'responded'
    ) ON CONFLICT (id) DO NOTHING;
    
END $$;

-- =====================================================
-- COMMENTAIRES ET DOCUMENTATION
-- =====================================================

COMMENT ON TABLE public.orders IS 'Table des commandes avec workflow de livraison virtuelle pour marketplace de volaille';
COMMENT ON COLUMN public.orders.status IS 'Statut de la commande: pending → accepted → delivered → received (ou cancelled)';
COMMENT ON COLUMN public.orders.delivered_at IS 'Date/heure de confirmation de livraison par le vendeur';
COMMENT ON COLUMN public.orders.received_at IS 'Date/heure de confirmation de réception par l''acheteur';
COMMENT ON COLUMN public.orders.listing_id IS 'Référence vers l''annonce commandée';

COMMENT ON FUNCTION public.handle_order_status_change() IS 'Trigger function pour gérer automatiquement les dates delivered_at et received_at selon le changement de statut';

-- Affichage d'un résumé pour confirmation
SELECT 
    'Migration terminée avec succès!' as message,
    'Table orders mise à jour avec workflow de livraison' as details,
    'Données de test insérées (buyer, seller, org, listing, order)' as seed_status;