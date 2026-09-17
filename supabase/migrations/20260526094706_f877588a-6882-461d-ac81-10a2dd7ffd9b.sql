
-- order_items: rider can update only their assigned items; admins can update/delete; brand owners can delete their items
CREATE POLICY "Riders update assigned items"
ON public.order_items FOR UPDATE
USING (rider_id = auth.uid())
WITH CHECK (rider_id = auth.uid());

CREATE POLICY "Admins manage order items"
ON public.order_items FOR ALL
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- orders: explicit admin-only DELETE
CREATE POLICY "Admins delete orders"
ON public.orders FOR DELETE
USING (public.has_role(auth.uid(), 'admin'));

-- Storage: drop overly broad listing policies (public buckets still serve files via public URLs)
DROP POLICY IF EXISTS "Auth list brand assets" ON storage.objects;
DROP POLICY IF EXISTS "Auth list product images" ON storage.objects;

-- Storage: replace broad authenticated INSERT with brand_owner-scoped INSERT
DROP POLICY IF EXISTS "Authenticated upload brand assets" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated upload product images" ON storage.objects;

CREATE POLICY "Brand owners upload brand assets"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'brand-assets'
  AND public.has_role(auth.uid(), 'brand_owner')
  AND owner = auth.uid()
);

CREATE POLICY "Brand owners upload product images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'product-images'
  AND public.has_role(auth.uid(), 'brand_owner')
  AND owner = auth.uid()
);

-- Storage: add DELETE policy for brand-assets owners
CREATE POLICY "Owners delete brand assets"
ON storage.objects FOR DELETE
USING (bucket_id = 'brand-assets' AND owner = auth.uid());
