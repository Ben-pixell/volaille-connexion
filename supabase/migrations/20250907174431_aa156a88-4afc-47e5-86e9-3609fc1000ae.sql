-- =====================================================
-- SYSTÈME D'ÉVALUATIONS ET AVIS SUR LES ÉLEVEURS
-- =====================================================

-- 1. Table des évaluations/avis
CREATE TABLE IF NOT EXISTS public.reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Relations
    reviewer_id UUID NOT NULL, -- L'utilisateur qui donne l'avis
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL, -- Optionnel: lié à une commande
    
    -- Contenu de l'évaluation
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    title VARCHAR(100),
    comment TEXT,
    
    -- Critères détaillés (optionnel)
    quality_rating INTEGER CHECK (quality_rating >= 1 AND quality_rating <= 5),
    delivery_rating INTEGER CHECK (delivery_rating >= 1 AND delivery_rating <= 5),
    communication_rating INTEGER CHECK (communication_rating >= 1 AND communication_rating <= 5),
    
    -- Métadonnées
    is_verified BOOLEAN DEFAULT FALSE, -- Avis vérifié (achat confirmé)
    is_published BOOLEAN DEFAULT TRUE,
    helpful_count INTEGER DEFAULT 0,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_reviews_organization_id ON public.reviews(organization_id);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewer_id ON public.reviews(reviewer_id);
CREATE INDEX IF NOT EXISTS idx_reviews_rating ON public.reviews(rating);
CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON public.reviews(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_published ON public.reviews(is_published, organization_id);

-- 2. Table pour les "votes utiles" sur les avis
CREATE TABLE IF NOT EXISTS public.review_helpful_votes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id UUID NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    is_helpful BOOLEAN NOT NULL, -- true = utile, false = pas utile
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Un utilisateur ne peut voter qu'une fois par avis
    UNIQUE(review_id, user_id)
);

-- 3. Vue agrégée pour statistiques des éleveurs
CREATE OR REPLACE VIEW public.organization_ratings AS
SELECT 
    o.id as organization_id,
    o.name as organization_name,
    o.slug as organization_slug,
    
    -- Statistiques globales
    COUNT(r.id) as total_reviews,
    COUNT(r.id) FILTER (WHERE r.is_verified = true) as verified_reviews,
    
    -- Moyennes des notes
    ROUND(AVG(r.rating), 2) as average_rating,
    ROUND(AVG(r.quality_rating), 2) as average_quality,
    ROUND(AVG(r.delivery_rating), 2) as average_delivery,
    ROUND(AVG(r.communication_rating), 2) as average_communication,
    
    -- Distribution des notes
    COUNT(r.id) FILTER (WHERE r.rating = 5) as five_stars,
    COUNT(r.id) FILTER (WHERE r.rating = 4) as four_stars,
    COUNT(r.id) FILTER (WHERE r.rating = 3) as three_stars,
    COUNT(r.id) FILTER (WHERE r.rating = 2) as two_stars,
    COUNT(r.id) FILTER (WHERE r.rating = 1) as one_star,
    
    -- Dates
    MIN(r.created_at) as first_review_date,
    MAX(r.created_at) as latest_review_date
    
FROM public.organizations o
LEFT JOIN public.reviews r ON o.id = r.organization_id AND r.is_published = true
GROUP BY o.id, o.name, o.slug;

-- =====================================================
-- RLS POLICIES POUR SÉCURITÉ
-- =====================================================

-- Activer RLS sur les tables
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_helpful_votes ENABLE ROW LEVEL SECURITY;

-- Policies pour reviews
CREATE POLICY "Tout le monde peut voir les avis publiés" ON public.reviews
FOR SELECT USING (is_published = true);

CREATE POLICY "Les utilisateurs authentifiés peuvent créer des avis" ON public.reviews
FOR INSERT WITH CHECK (
    auth.uid() = reviewer_id AND
    -- Empêcher l'auto-évaluation : l'utilisateur ne peut pas évaluer sa propre organisation
    NOT EXISTS (
        SELECT 1 FROM public.organization_members om 
        WHERE om.organization_id = reviews.organization_id 
        AND om.user_id = auth.uid()
    )
);

CREATE POLICY "Les auteurs peuvent modifier leurs avis" ON public.reviews
FOR UPDATE USING (auth.uid() = reviewer_id)
WITH CHECK (auth.uid() = reviewer_id);

CREATE POLICY "Les auteurs peuvent supprimer leurs avis" ON public.reviews
FOR DELETE USING (auth.uid() = reviewer_id);

-- Policies pour votes utiles
CREATE POLICY "Tout le monde peut voir les votes" ON public.review_helpful_votes
FOR SELECT USING (true);

CREATE POLICY "Utilisateurs authentifiés peuvent voter" ON public.review_helpful_votes
FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Utilisateurs peuvent modifier leurs votes" ON public.review_helpful_votes
FOR UPDATE USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Utilisateurs peuvent supprimer leurs votes" ON public.review_helpful_votes
FOR DELETE USING (auth.uid() = user_id);

-- =====================================================
-- FONCTIONS UTILITAIRES
-- =====================================================

-- Fonction pour ajouter un avis
CREATE OR REPLACE FUNCTION public.create_review(
    p_organization_id UUID,
    p_rating INTEGER,
    p_title TEXT DEFAULT NULL,
    p_comment TEXT DEFAULT NULL,
    p_quality_rating INTEGER DEFAULT NULL,
    p_delivery_rating INTEGER DEFAULT NULL,
    p_communication_rating INTEGER DEFAULT NULL,
    p_order_id UUID DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
    new_review_id UUID;
    is_verified_purchase BOOLEAN := FALSE;
BEGIN
    -- Vérifier si c'est un achat vérifié
    IF p_order_id IS NOT NULL THEN
        SELECT EXISTS(
            SELECT 1 FROM public.orders 
            WHERE id = p_order_id 
            AND buyer_id = auth.uid() 
            AND status = 'received'
        ) INTO is_verified_purchase;
    END IF;
    
    -- Vérifier qu'on ne s'auto-évalue pas
    IF EXISTS (
        SELECT 1 FROM public.organization_members 
        WHERE organization_id = p_organization_id 
        AND user_id = auth.uid()
    ) THEN
        RETURN json_build_object('success', false, 'error', 'Vous ne pouvez pas évaluer votre propre organisation');
    END IF;
    
    -- Vérifier qu'on n'a pas déjà évalué cette organisation
    IF EXISTS (
        SELECT 1 FROM public.reviews 
        WHERE organization_id = p_organization_id 
        AND reviewer_id = auth.uid()
    ) THEN
        RETURN json_build_object('success', false, 'error', 'Vous avez déjà évalué cette organisation');
    END IF;
    
    -- Créer l'avis
    INSERT INTO public.reviews (
        reviewer_id, organization_id, order_id, rating, title, comment,
        quality_rating, delivery_rating, communication_rating, is_verified
    ) VALUES (
        auth.uid(), p_organization_id, p_order_id, p_rating, p_title, p_comment,
        p_quality_rating, p_delivery_rating, p_communication_rating, is_verified_purchase
    ) RETURNING id INTO new_review_id;
    
    -- Notifier l'organisation
    INSERT INTO public.notifications (
        user_id, title, message, type, related_listing_id
    )
    SELECT 
        om.user_id,
        'Nouvel avis reçu',
        'Vous avez reçu un nouvel avis de ' || p_rating || ' étoiles',
        'new_review',
        NULL
    FROM public.organization_members om
    WHERE om.organization_id = p_organization_id 
    AND om.role = 'owner';
    
    RETURN json_build_object(
        'success', true, 
        'review_id', new_review_id,
        'is_verified', is_verified_purchase
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Fonction pour voter sur l'utilité d'un avis
CREATE OR REPLACE FUNCTION public.vote_review_helpful(
    p_review_id UUID,
    p_is_helpful BOOLEAN
)
RETURNS JSON AS $$
BEGIN
    -- Insérer ou mettre à jour le vote
    INSERT INTO public.review_helpful_votes (review_id, user_id, is_helpful)
    VALUES (p_review_id, auth.uid(), p_is_helpful)
    ON CONFLICT (review_id, user_id) 
    DO UPDATE SET 
        is_helpful = EXCLUDED.is_helpful,
        created_at = NOW();
    
    -- Mettre à jour le compteur dans la table reviews
    UPDATE public.reviews 
    SET helpful_count = (
        SELECT COUNT(*) 
        FROM public.review_helpful_votes 
        WHERE review_id = p_review_id 
        AND is_helpful = true
    )
    WHERE id = p_review_id;
    
    RETURN json_build_object('success', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION public.update_reviews_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER reviews_updated_at_trigger
    BEFORE UPDATE ON public.reviews
    FOR EACH ROW
    EXECUTE FUNCTION public.update_reviews_updated_at();

-- =====================================================
-- COMMENTAIRES ET DOCUMENTATION
-- =====================================================

COMMENT ON TABLE public.reviews IS 'Évaluations et avis des utilisateurs sur les éleveurs/organisations';
COMMENT ON COLUMN public.reviews.rating IS 'Note globale de 1 à 5 étoiles (obligatoire)';
COMMENT ON COLUMN public.reviews.quality_rating IS 'Note qualité des produits (1-5 étoiles, optionnel)';
COMMENT ON COLUMN public.reviews.delivery_rating IS 'Note livraison/service (1-5 étoiles, optionnel)';
COMMENT ON COLUMN public.reviews.communication_rating IS 'Note communication (1-5 étoiles, optionnel)';
COMMENT ON COLUMN public.reviews.is_verified IS 'True si l''avis provient d''un achat confirmé';
COMMENT ON VIEW public.organization_ratings IS 'Statistiques agrégées des évaluations par organisation';
COMMENT ON FUNCTION public.create_review IS 'Crée un nouvel avis avec validation et notifications';

-- =====================================================
-- RÉSUMÉ
-- =====================================================

SELECT 
    '⭐ SYSTÈME D''ÉVALUATIONS CRÉÉ' as status,
    'Notes: 1-5 étoiles + critères détaillés' as rating_system,
    'Sécurité: RLS + validation anti-auto-évaluation' as security,
    'Features: avis vérifiés + votes utiles' as features,
    'Vue: organization_ratings pour statistiques' as analytics;