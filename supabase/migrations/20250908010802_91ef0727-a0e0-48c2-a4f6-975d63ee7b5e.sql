-- Créer l'enum pour les rôles d'utilisateur
CREATE TYPE public.app_role AS ENUM ('eleveur', 'acheteur', 'admin');

-- Créer la table des rôles utilisateurs
CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE (user_id, role)
);

-- Activer RLS sur la table user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Fonction sécurisée pour vérifier les rôles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE user_id = _user_id AND role = _role
    )
$$;

-- Fonction pour vérifier si l'utilisateur connecté a un rôle
CREATE OR REPLACE FUNCTION public.current_user_has_role(_role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT public.has_role(auth.uid(), _role)
$$;

-- Politique RLS pour user_roles : les utilisateurs peuvent voir leurs propres rôles
CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
USING (auth.uid() = user_id);

-- Politique RLS pour user_roles : seuls les admins peuvent insérer des rôles
CREATE POLICY "Admins can insert roles"
ON public.user_roles
FOR INSERT
WITH CHECK (public.current_user_has_role('admin'));

-- Politique RLS pour user_roles : seuls les admins peuvent modifier des rôles
CREATE POLICY "Admins can update roles"
ON public.user_roles
FOR UPDATE
USING (public.current_user_has_role('admin'));

-- Mettre à jour les politiques RLS pour les listings
-- Seuls les éleveurs peuvent créer des listings
DROP POLICY IF EXISTS "Organization members can manage listings" ON public.listings;

CREATE POLICY "Breeders can create listings"
ON public.listings
FOR INSERT
WITH CHECK (
    public.current_user_has_role('eleveur') 
    AND is_org_member(organization_id)
);

CREATE POLICY "Breeders can update their listings"
ON public.listings
FOR UPDATE
USING (
    public.current_user_has_role('eleveur') 
    AND is_org_member(organization_id)
);

CREATE POLICY "Breeders can delete their listings"
ON public.listings
FOR DELETE
USING (
    public.current_user_has_role('eleveur') 
    AND is_org_member(organization_id)
);

-- Fonction pour assigner automatiquement le rôle "acheteur" aux nouveaux utilisateurs
CREATE OR REPLACE FUNCTION public.assign_default_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Assigner le rôle "acheteur" par défaut
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'acheteur');
    
    RETURN NEW;
END;
$$;

-- Trigger pour assigner automatiquement un rôle aux nouveaux utilisateurs
CREATE TRIGGER assign_default_role_trigger
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.assign_default_role();

-- Fonction utilitaire pour promouvoir un utilisateur en éleveur
CREATE OR REPLACE FUNCTION public.promote_to_breeder(user_email TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    target_user_id UUID;
BEGIN
    -- Trouver l'utilisateur par email
    SELECT id INTO target_user_id
    FROM auth.users
    WHERE email = user_email;
    
    IF target_user_id IS NULL THEN
        RETURN json_build_object('success', false, 'error', 'Utilisateur introuvable');
    END IF;
    
    -- Ajouter le rôle éleveur s'il ne l'a pas déjà
    INSERT INTO public.user_roles (user_id, role)
    VALUES (target_user_id, 'eleveur')
    ON CONFLICT (user_id, role) DO NOTHING;
    
    RETURN json_build_object('success', true, 'message', 'Utilisateur promu éleveur');
END;
$$;