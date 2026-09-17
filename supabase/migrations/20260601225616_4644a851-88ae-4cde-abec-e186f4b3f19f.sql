-- Relax storage upload policies so any user who OWNS a brand can upload
-- (the previous policies required the brand_owner role, which is granted
-- after brand registration; this caused a race where users uploading their
-- logo from the brand settings page got "row-level security policy" errors
-- if their JWT or role hadn't propagated yet).

DROP POLICY IF EXISTS "Brand owners upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Brand owners upload brand assets" ON storage.objects;

CREATE POLICY "Brand owners upload product images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'product-images'
  AND (storage.foldername(name))[1] = (auth.uid())::text
  AND (
    has_role(auth.uid(), 'brand_owner'::app_role)
    OR EXISTS (SELECT 1 FROM public.brands b WHERE b.owner_id = auth.uid())
  )
);

CREATE POLICY "Brand owners upload brand assets"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'brand-assets'
  AND (storage.foldername(name))[1] = (auth.uid())::text
  AND (
    has_role(auth.uid(), 'brand_owner'::app_role)
    OR EXISTS (SELECT 1 FROM public.brands b WHERE b.owner_id = auth.uid())
  )
);
