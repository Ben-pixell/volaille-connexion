-- Mise à jour des profils utilisateurs avec des informations plus complètes
UPDATE public.profiles 
SET 
  city = CASE 
    WHEN user_id = '06cd30b7-f384-4f2f-8100-34121ae66da7' THEN 'Ferké'
    WHEN user_id = 'ec53cf1f-c578-4c45-86b0-945bb6ff919f' THEN 'Abidjan'
    ELSE city 
  END,
  full_name = CASE 
    WHEN user_id = '06cd30b7-f384-4f2f-8100-34121ae66da7' THEN 'Pixell Acheteur'
    WHEN user_id = 'ec53cf1f-c578-4c45-86b0-945bb6ff919f' THEN 'Pixell Eleveur'
    ELSE full_name 
  END,
  username = CASE 
    WHEN user_id = '06cd30b7-f384-4f2f-8100-34121ae66da7' THEN 'pixell_acheteur'
    WHEN user_id = 'ec53cf1f-c578-4c45-86b0-945bb6ff919f' THEN 'pixell_eleveur'
    ELSE username 
  END,
  updated_at = NOW()
WHERE user_id IN ('06cd30b7-f384-4f2f-8100-34121ae66da7', 'ec53cf1f-c578-4c45-86b0-945bb6ff919f');

-- Mise à jour des descriptions des annonces existantes pour les rendre plus attractives
UPDATE public.listings 
SET 
  description = CASE 
    WHEN id = '12dbd36e-d0b9-4939-994f-d067a17edf13' THEN 'Lot exceptionnel de 500 poulets de chair élevés dans des conditions optimales. Race à croissance rapide, prêts pour l''abattage dans 6-8 semaines. Vaccination complète effectuée, certification sanitaire disponible.'
    WHEN id = '9c8487ce-382d-4f90-ac75-8bfc8764515c' THEN 'Magnifique lot de 1000 pondeuses de race Sussex, excellente production d''œufs. Âgées de 18 semaines, en début de ponte. Vaccination complète, suivi vétérinaire régulier. Idéal pour production d''œufs commerciale.'
    ELSE description 
  END,
  updated_at = NOW()
WHERE id IN ('12dbd36e-d0b9-4939-994f-d067a17edf13', '9c8487ce-382d-4f90-ac75-8bfc8764515c');

-- Mise à jour de l'organisation pour avoir une description plus complète
UPDATE public.organizations 
SET 
  name = 'Ferme En Folie - Élevage Premium',
  description = 'Élevage familial spécialisé dans la production de volailles de qualité supérieure. Plus de 10 ans d''expérience, certification sanitaire, livraison dans toute la Côte d''Ivoire. Nos volailles sont élevées dans le respect du bien-être animal avec une alimentation 100% naturelle.',
  updated_at = NOW()
WHERE id = '50667ba5-6040-4923-9dda-9e000b4c27cf';