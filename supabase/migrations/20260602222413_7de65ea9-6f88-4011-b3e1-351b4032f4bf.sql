DROP POLICY IF EXISTS "Brand owners upload brand assets" ON storage.objects;

CREATE POLICY "Brand owners upload brand assets"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'brand-assets'
  AND (storage.foldername(name))[1] = auth.uid()::text
);