-- Créer simplement l'organisation de test sans avis pour le moment
-- Modifier la colonne created_by pour permettre NULL temporairement pour la démo
ALTER TABLE public.organizations ALTER COLUMN created_by DROP NOT NULL;

-- Créer une organisation de test pour la démo des avis
INSERT INTO public.organizations (id, name, slug, description, created_by)
VALUES (
  '33333333-3333-3333-3333-333333333333',
  'Ferme Test SARL',
  'ferme-test-sarl',
  'Organisation de test pour la démonstration du système d''avis',
  NULL
) ON CONFLICT (id) DO NOTHING;