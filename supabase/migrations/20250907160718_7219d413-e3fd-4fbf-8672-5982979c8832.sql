-- Drop all tables in the correct order to handle dependencies
-- Drop tables that reference other tables first

DROP TABLE IF EXISTS inquiries CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS listings CASCADE;
DROP TABLE IF EXISTS organization_members CASCADE;
DROP TABLE IF EXISTS organizations CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;
DROP TABLE IF EXISTS poultry_types CASCADE;
DROP TABLE IF EXISTS regions CASCADE;

-- Drop the custom enum type
DROP TYPE IF EXISTS membership_role CASCADE;

-- Drop any remaining functions that might reference the tables
DROP FUNCTION IF EXISTS public.is_org_member(uuid) CASCADE;
DROP FUNCTION IF EXISTS public.has_org_role(uuid, membership_role[]) CASCADE;
DROP FUNCTION IF EXISTS public.create_breeder_organization() CASCADE;
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;