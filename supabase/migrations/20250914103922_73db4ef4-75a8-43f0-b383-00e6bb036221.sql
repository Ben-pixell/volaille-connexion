-- Mettre à jour les noms d'utilisateur existants pour qu'ils correspondent au nom complet
UPDATE public.profiles 
SET username = full_name 
WHERE full_name IS NOT NULL 
  AND full_name != '' 
  AND username != full_name;