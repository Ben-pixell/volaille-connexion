-- Create user profiles table
CREATE TABLE public.profiles (
  id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  user_type TEXT NOT NULL CHECK (user_type IN ('breeder', 'buyer')),
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  location TEXT,
  farm_name TEXT, -- Only for breeders
  poultry_specialization TEXT[], -- Only for breeders
  buyer_type TEXT, -- Only for buyers (individual, restaurant, retailer)
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create regions table for Côte d'Ivoire
CREATE TABLE public.regions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Insert Côte d'Ivoire regions
INSERT INTO public.regions (name) VALUES 
  ('Abidjan'),
  ('Yamoussoukro'),
  ('Bouaké'),
  ('Daloa'),
  ('San-Pédro'),
  ('Korhogo'),
  ('Man'),
  ('Gagnoa'),
  ('Divo'),
  ('Abengourou');

-- Create poultry types table
CREATE TABLE public.poultry_types (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Insert common poultry types
INSERT INTO public.poultry_types (name, description) VALUES 
  ('Poulets de chair', 'Poulets élevés pour la viande'),
  ('Poules pondeuses', 'Poules élevées pour la production d''œufs'),
  ('Canards', 'Canards domestiques'),
  ('Dindes', 'Dindes domestiques'),
  ('Pintades', 'Pintades locales'),
  ('Coqs', 'Coqs reproducteurs'),
  ('Poulets locaux', 'Poulets de race locale');

-- Create listings table for poultry lots
CREATE TABLE public.listings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  breeder_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  poultry_type_id UUID NOT NULL REFERENCES public.poultry_types(id),
  region_id UUID NOT NULL REFERENCES public.regions(id),
  title TEXT NOT NULL,
  description TEXT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  price_per_unit DECIMAL(10,2) NOT NULL CHECK (price_per_unit > 0),
  unit TEXT NOT NULL DEFAULT 'pièce' CHECK (unit IN ('pièce', 'kg', 'lot')),
  age_weeks INTEGER CHECK (age_weeks > 0),
  weight_kg DECIMAL(5,2) CHECK (weight_kg > 0),
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'reserved', 'sold')),
  available_from DATE NOT NULL DEFAULT CURRENT_DATE,
  images TEXT[], -- Array of image URLs
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create contacts/inquiries table
CREATE TABLE public.inquiries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  listing_id UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  buyer_phone TEXT NOT NULL,
  quantity_requested INTEGER NOT NULL CHECK (quantity_requested > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'responded', 'closed')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.regions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poultry_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for profiles
CREATE POLICY "Users can view all profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Create RLS policies for regions (public read)
CREATE POLICY "Anyone can view regions" ON public.regions FOR SELECT USING (true);

-- Create RLS policies for poultry_types (public read)
CREATE POLICY "Anyone can view poultry types" ON public.poultry_types FOR SELECT USING (true);

-- Create RLS policies for listings
CREATE POLICY "Anyone can view active listings" ON public.listings FOR SELECT USING (is_active = true);
CREATE POLICY "Breeders can manage their own listings" ON public.listings FOR ALL USING (auth.uid() = breeder_id);
CREATE POLICY "Breeders can create listings" ON public.listings FOR INSERT WITH CHECK (auth.uid() = breeder_id);

-- Create RLS policies for inquiries
CREATE POLICY "Users can view their own inquiries" ON public.inquiries 
  FOR SELECT USING (
    auth.uid() = buyer_id OR 
    auth.uid() = (SELECT breeder_id FROM public.listings WHERE id = listing_id)
  );
CREATE POLICY "Buyers can create inquiries" ON public.inquiries FOR INSERT WITH CHECK (auth.uid() = buyer_id);
CREATE POLICY "Users can update their own inquiries" ON public.inquiries 
  FOR UPDATE USING (
    auth.uid() = buyer_id OR 
    auth.uid() = (SELECT breeder_id FROM public.listings WHERE id = listing_id)
  );

-- Create function to automatically create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, user_type, full_name, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'user_type', 'buyer'),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'phone', '')
  );
  RETURN NEW;
END;
$$;

-- Create trigger for automatic profile creation
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_listings_updated_at
  BEFORE UPDATE ON public.listings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_inquiries_updated_at
  BEFORE UPDATE ON public.inquiries
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for better performance
CREATE INDEX idx_listings_breeder_id ON public.listings(breeder_id);
CREATE INDEX idx_listings_poultry_type_id ON public.listings(poultry_type_id);
CREATE INDEX idx_listings_region_id ON public.listings(region_id);
CREATE INDEX idx_listings_status ON public.listings(status);
CREATE INDEX idx_listings_is_active ON public.listings(is_active);
CREATE INDEX idx_inquiries_listing_id ON public.inquiries(listing_id);
CREATE INDEX idx_inquiries_buyer_id ON public.inquiries(buyer_id);