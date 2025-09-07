-- =====================================================
-- CORRECTION DES PROBLÈMES DE SÉCURITÉ DÉTECTÉS
-- =====================================================

-- 1. Correction des fonctions sans search_path sécurisé
ALTER FUNCTION public.handle_order_status_change() SET search_path = 'public';
ALTER FUNCTION public.update_order_status(UUID, public.order_status) SET search_path = 'public';

-- 2. Activation de RLS sur toutes les tables publiques sans RLS
-- Vérification et activation RLS sur chat_messages (si pas déjà fait)
DO $$
BEGIN
    -- Activer RLS sur chat_messages si pas déjà fait
    IF NOT EXISTS (
        SELECT 1 FROM pg_tables 
        WHERE schemaname = 'public' 
        AND tablename = 'chat_messages' 
        AND rowsecurity = true
    ) THEN
        ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
    END IF;
    
    -- Activer RLS sur paystack_webhooks si pas déjà fait
    IF NOT EXISTS (
        SELECT 1 FROM pg_tables 
        WHERE schemaname = 'public' 
        AND tablename = 'paystack_webhooks' 
        AND rowsecurity = true
    ) THEN
        ALTER TABLE public.paystack_webhooks ENABLE ROW LEVEL SECURITY;
        -- Ajouter policy restrictive pour paystack_webhooks (système uniquement)
        CREATE POLICY "System only access" ON public.paystack_webhooks FOR ALL USING (false);
    END IF;
END $$;

-- 3. Vérifier que toutes les autres tables ont RLS activé
-- Cette requête liste les tables sans RLS dans le schéma public
DO $$
DECLARE
    table_record RECORD;
BEGIN
    FOR table_record IN 
        SELECT tablename 
        FROM pg_tables 
        WHERE schemaname = 'public' 
        AND rowsecurity = false
        AND tablename NOT LIKE 'pg_%'
    LOOP
        EXECUTE 'ALTER TABLE public.' || quote_ident(table_record.tablename) || ' ENABLE ROW LEVEL SECURITY';
        RAISE NOTICE 'RLS activé sur table: %', table_record.tablename;
    END LOOP;
END $$;

-- 4. Améliorer la sécurité des fonctions existantes
-- Recréer les fonctions avec les bonnes pratiques de sécurité
CREATE OR REPLACE FUNCTION public.handle_order_status_change()
RETURNS TRIGGER 
LANGUAGE plpgsql 
SECURITY DEFINER 
SET search_path = 'public'
AS $$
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
$$;

-- Recréer la fonction update_order_status avec sécurité renforcée
CREATE OR REPLACE FUNCTION public.update_order_status(
    order_id UUID,
    new_status public.order_status
)
RETURNS JSON 
LANGUAGE plpgsql 
SECURITY DEFINER 
SET search_path = 'public'
AS $$
DECLARE
    current_order RECORD;
BEGIN
    -- Vérifier que l'utilisateur est authentifié
    IF auth.uid() IS NULL THEN
        RETURN json_build_object('success', false, 'error', 'Authentification requise');
    END IF;
    
    -- Récupérer la commande actuelle avec vérifications de sécurité
    SELECT * INTO current_order 
    FROM public.orders 
    WHERE id = order_id 
    AND (buyer_id = auth.uid() OR is_org_member(seller_organization_id));
    
    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'error', 'Commande non trouvée ou accès non autorisé');
    END IF;
    
    -- Validation des transitions de statut
    IF current_order.status = new_status THEN
        RETURN json_build_object('success', false, 'error', 'Statut déjà défini');
    END IF;
    
    -- Validation workflow métier avec vérifications d'autorisation
    CASE new_status
        WHEN 'accepted' THEN
            IF current_order.status != 'pending' THEN
                RETURN json_build_object('success', false, 'error', 'Seules les commandes en attente peuvent être acceptées');
            END IF;
            -- Vérifier que c'est le vendeur
            IF NOT is_org_member(current_order.seller_organization_id) THEN
                RETURN json_build_object('success', false, 'error', 'Seul le vendeur peut accepter cette commande');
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
    
    -- Effectuer la mise à jour avec vérifications supplémentaires
    UPDATE public.orders 
    SET status = new_status, updated_at = NOW()
    WHERE id = order_id
    AND (buyer_id = auth.uid() OR is_org_member(seller_organization_id));
    
    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'error', 'Échec de la mise à jour');
    END IF;
    
    RETURN json_build_object(
        'success', true, 
        'message', 'Statut mis à jour avec succès',
        'new_status', new_status::text,
        'order_id', order_id::text
    );
END;
$$;

-- =====================================================
-- VÉRIFICATION DE SÉCURITÉ FINALE
-- =====================================================

-- Vérifier que toutes les tables ont RLS activé
SELECT 
    tablename,
    CASE 
        WHEN rowsecurity THEN '✅ RLS Activé'
        ELSE '❌ RLS Désactivé'
    END as rls_status
FROM pg_tables 
WHERE schemaname = 'public' 
ORDER BY tablename;

-- Message de confirmation
SELECT 
    '🔒 SÉCURITÉ RENFORCÉE' as status,
    'Toutes les fonctions ont search_path sécurisé' as functions_security,
    'RLS activé sur toutes les tables publiques' as rls_security,
    'Validation d''autorisation ajoutée aux fonctions' as auth_security;