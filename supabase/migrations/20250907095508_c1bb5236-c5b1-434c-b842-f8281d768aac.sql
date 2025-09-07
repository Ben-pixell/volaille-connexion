-- Create membership_role enum
CREATE TYPE public.membership_role AS ENUM ('owner', 'admin', 'member', 'viewer');

-- Create organizations table
CREATE TABLE public.organizations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  slug TEXT UNIQUE NOT NULL,
  logo_url TEXT,
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create organization_members table
CREATE TABLE public.organization_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.membership_role NOT NULL DEFAULT 'member',
  invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(organization_id, user_id)
);

-- Create orders table
CREATE TABLE public.orders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  buyer_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  listing_id UUID REFERENCES public.listings(id) ON DELETE CASCADE NOT NULL,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL,
  unit_price NUMERIC NOT NULL,
  total_amount NUMERIC NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  shipping_address JSONB,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add organization_id to existing tables
ALTER TABLE public.profiles ADD COLUMN organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL;
ALTER TABLE public.listings ADD COLUMN organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE;

-- Enable RLS on all tables
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Create helper functions
CREATE OR REPLACE FUNCTION public.is_org_member(org_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.organization_members 
    WHERE organization_id = org_id 
    AND user_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.has_org_role(org_id UUID, allowed_roles public.membership_role[])
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.organization_members 
    WHERE organization_id = org_id 
    AND user_id = auth.uid()
    AND role = ANY(allowed_roles)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Create trigger to auto-create organization for breeders
CREATE OR REPLACE FUNCTION public.create_breeder_organization()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.user_type = 'breeder' AND NEW.farm_name IS NOT NULL THEN
    INSERT INTO public.organizations (name, slug, owner_id)
    VALUES (
      NEW.farm_name,
      LOWER(REPLACE(NEW.farm_name, ' ', '-')) || '-' || SUBSTRING(NEW.id::text FROM 1 FOR 8),
      NEW.id
    );
    
    -- Add owner to organization_members
    INSERT INTO public.organization_members (organization_id, user_id, role)
    SELECT id, NEW.id, 'owner'
    FROM public.organizations
    WHERE owner_id = NEW.id;
    
    -- Update profile with organization_id
    UPDATE public.profiles 
    SET organization_id = (
      SELECT id FROM public.organizations WHERE owner_id = NEW.id
    )
    WHERE id = NEW.id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_profile_created_create_org
  AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.create_breeder_organization();

-- RLS Policies for organizations
CREATE POLICY "Members can view organization"
  ON public.organizations FOR SELECT
  USING (public.is_org_member(id) OR id IN (
    SELECT DISTINCT l.organization_id 
    FROM public.listings l 
    WHERE l.is_active = true AND l.organization_id IS NOT NULL
  ));

CREATE POLICY "Owners can create organizations"
  ON public.organizations FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Admins can update organization"
  ON public.organizations FOR UPDATE
  USING (public.has_org_role(id, ARRAY['owner', 'admin']::public.membership_role[]));

CREATE POLICY "Owners can delete organization"
  ON public.organizations FOR DELETE
  USING (owner_id = auth.uid());

-- RLS Policies for organization_members
CREATE POLICY "Members can view org members"
  ON public.organization_members FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Admins can invite members"
  ON public.organization_members FOR INSERT
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin']::public.membership_role[]));

CREATE POLICY "Admins can update member roles"
  ON public.organization_members FOR UPDATE
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin']::public.membership_role[]) 
    AND (role != 'owner' OR auth.uid() = user_id));

CREATE POLICY "Admins can remove members"
  ON public.organization_members FOR DELETE
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin']::public.membership_role[]) 
    OR user_id = auth.uid());

-- RLS Policies for orders
CREATE POLICY "Users can view their orders"
  ON public.orders FOR SELECT
  USING (buyer_id = auth.uid() OR 
    EXISTS (SELECT 1 FROM public.listings l WHERE l.id = listing_id AND l.breeder_id = auth.uid()) OR
    (organization_id IS NOT NULL AND public.is_org_member(organization_id)));

CREATE POLICY "Users can create orders"
  ON public.orders FOR INSERT
  WITH CHECK (buyer_id = auth.uid());

CREATE POLICY "Order participants can update"
  ON public.orders FOR UPDATE
  USING (buyer_id = auth.uid() OR 
    EXISTS (SELECT 1 FROM public.listings l WHERE l.id = listing_id AND l.breeder_id = auth.uid()) OR
    (organization_id IS NOT NULL AND public.has_org_role(organization_id, ARRAY['owner', 'admin']::public.membership_role[])));

-- Update existing listings RLS for organizations
DROP POLICY IF EXISTS "Breeders can manage their own listings" ON public.listings;
CREATE POLICY "Breeders can manage their own listings"
  ON public.listings FOR ALL
  USING (breeder_id = auth.uid() OR 
    (organization_id IS NOT NULL AND public.has_org_role(organization_id, ARRAY['owner', 'admin', 'member']::public.membership_role[])));

-- Add updated_at trigger for new tables
CREATE TRIGGER update_organizations_updated_at
  BEFORE UPDATE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for performance
CREATE INDEX idx_organization_members_org_id ON public.organization_members(organization_id);
CREATE INDEX idx_organization_members_user_id ON public.organization_members(user_id);
CREATE INDEX idx_orders_buyer_id ON public.orders(buyer_id);
CREATE INDEX idx_orders_listing_id ON public.orders(listing_id);
CREATE INDEX idx_orders_organization_id ON public.orders(organization_id);
CREATE INDEX idx_profiles_organization_id ON public.profiles(organization_id);
CREATE INDEX idx_listings_organization_id ON public.listings(organization_id);