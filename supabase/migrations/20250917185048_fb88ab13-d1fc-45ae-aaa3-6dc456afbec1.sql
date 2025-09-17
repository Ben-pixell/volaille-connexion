-- Créer une organisation de test pour la démo des avis
INSERT INTO public.organizations (id, name, slug, description, created_by)
VALUES (
  '33333333-3333-3333-3333-333333333333',
  'Ferme Test SARL',
  'ferme-test-sarl',
  'Organisation de test pour la démonstration du système d''avis',
  '00000000-0000-0000-0000-000000000000'
) ON CONFLICT (id) DO NOTHING;

-- Ajouter quelques avis de test pour la démonstration
INSERT INTO public.reviews (
  id,
  reviewer_id,
  organization_id,
  rating,
  title,
  comment,
  quality_rating,
  delivery_rating,
  communication_rating,
  is_verified,
  is_published,
  helpful_count
) VALUES 
(
  gen_random_uuid(),
  '11111111-1111-1111-1111-111111111111',
  '33333333-3333-3333-3333-333333333333',
  5,
  'Excellent service !',
  'Très satisfait de mon achat. Animaux de grande qualité et livraison rapide.',
  5,
  5,
  4,
  true,
  true,
  3
),
(
  gen_random_uuid(),
  '22222222-2222-2222-2222-222222222222',
  '33333333-3333-3333-3333-333333333333',
  4,
  'Bonne expérience',
  'Produits conformes à la description. Quelques améliorations possibles sur la communication.',
  4,
  4,
  3,
  false,
  true,
  1
),
(
  gen_random_uuid(),
  '33333333-3333-3333-3333-333333333334',
  '33333333-3333-3333-3333-333333333333',
  3,
  'Correct mais peut mieux faire',
  'Livraison un peu lente mais produits corrects.',
  3,
  2,
  3,
  true,
  true,
  0
) ON CONFLICT DO NOTHING;