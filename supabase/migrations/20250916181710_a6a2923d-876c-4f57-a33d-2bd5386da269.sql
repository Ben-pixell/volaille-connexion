-- Ajouter le rôle éleveur à l'utilisateur actuel
INSERT INTO public.user_roles (user_id, role)
VALUES ('06cd30b7-f384-4f2f-8100-34121ae66da7', 'eleveur')
ON CONFLICT (user_id, role) DO NOTHING;