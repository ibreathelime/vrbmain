
-- Let an authenticated user create a brand they own
CREATE POLICY "Users create own brand"
ON public.brands
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = owner_id);

-- Let an authenticated user assign themselves the brand_owner role for a brand they actually own
CREATE POLICY "Users claim brand_owner role"
ON public.user_roles
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND role = 'brand_owner'::app_role
  AND brand_id IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM public.brands b WHERE b.id = brand_id AND b.owner_id = auth.uid()
  )
);
