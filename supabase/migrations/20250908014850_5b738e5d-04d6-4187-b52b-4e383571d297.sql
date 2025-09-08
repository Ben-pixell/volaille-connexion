-- Create a function to create organizations with automatic created_by setting
CREATE OR REPLACE FUNCTION public.create_organization_with_member(
  org_name text,
  org_slug text,
  org_description text DEFAULT NULL
) 
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_org_id uuid;
  result json;
BEGIN
  -- Verify user is authenticated
  IF auth.uid() IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'User not authenticated');
  END IF;
  
  -- Create the organization
  INSERT INTO public.organizations (name, description, slug, created_by)
  VALUES (org_name, org_description, org_slug, auth.uid())
  RETURNING id INTO new_org_id;
  
  -- Add the user as owner
  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (new_org_id, auth.uid(), 'owner');
  
  -- Return success with organization data
  SELECT row_to_json(o) INTO result
  FROM public.organizations o
  WHERE o.id = new_org_id;
  
  RETURN json_build_object('success', true, 'data', result);
  
EXCEPTION
  WHEN others THEN
    RETURN json_build_object('success', false, 'error', SQLERRM);
END;
$$;