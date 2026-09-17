
-- 1. Brands: restrict insert to admins (manual approval flow). Brand owners are created by admin.
DROP POLICY IF EXISTS "Authenticated users can create brand" ON public.brands;
CREATE POLICY "Admins create brands"
ON public.brands
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 2. order_items: lock down consumer insert columns
DROP POLICY IF EXISTS "Users insert own order items" ON public.order_items;
CREATE POLICY "Users insert own order items"
ON public.order_items
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_items.order_id AND o.user_id = auth.uid())
  AND delivery_status = 'awaiting_balance'::item_delivery_status
  AND rider_id IS NULL
  AND delivery_code IS NULL
  AND deposit_paid_at IS NULL
  AND balance_paid_at IS NULL
  AND delivered_at IS NULL
);

-- 3. orders: prevent consumers from changing sensitive fields via trigger
CREATE OR REPLACE FUNCTION public.guard_order_user_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Admins and service role bypass
  IF public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  IF NEW.user_id <> OLD.user_id
     OR NEW.status IS DISTINCT FROM OLD.status
     OR NEW.subtotal_cents IS DISTINCT FROM OLD.subtotal_cents
     OR NEW.total_cents IS DISTINCT FROM OLD.total_cents
     OR NEW.shipping_cents IS DISTINCT FROM OLD.shipping_cents
     OR NEW.tax_cents IS DISTINCT FROM OLD.tax_cents
     OR NEW.currency IS DISTINCT FROM OLD.currency
     OR NEW.order_number IS DISTINCT FROM OLD.order_number THEN
    RAISE EXCEPTION 'Not allowed to modify protected order fields';
  END IF;

  -- Only allow edits before payment progresses
  IF OLD.status <> 'pending_deposit' THEN
    RAISE EXCEPTION 'Order can no longer be edited';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_order_user_update ON public.orders;
CREATE TRIGGER guard_order_user_update
BEFORE UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.guard_order_user_update();

-- 4. Storage: restrict uploads to {auth.uid()}/... path within these buckets
DROP POLICY IF EXISTS "Brand owners upload product images" ON storage.objects;
CREATE POLICY "Brand owners upload product images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'product-images'
  AND public.has_role(auth.uid(), 'brand_owner')
  AND owner = auth.uid()
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "Brand owners upload brand assets" ON storage.objects;
CREATE POLICY "Brand owners upload brand assets"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'brand-assets'
  AND public.has_role(auth.uid(), 'brand_owner')
  AND owner = auth.uid()
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Also restrict update/delete to own folder
DROP POLICY IF EXISTS "Owners update product images" ON storage.objects;
CREATE POLICY "Owners update product images"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'product-images' AND owner = auth.uid() AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Owners update brand assets" ON storage.objects;
CREATE POLICY "Owners update brand assets"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'brand-assets' AND owner = auth.uid() AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Owners delete product images" ON storage.objects;
CREATE POLICY "Owners delete product images"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'product-images' AND owner = auth.uid() AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Owners delete brand assets" ON storage.objects;
CREATE POLICY "Owners delete brand assets"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'brand-assets' AND owner = auth.uid() AND (storage.foldername(name))[1] = auth.uid()::text);

-- 5. Block enumeration of storage.objects rows for these buckets (public CDN URLs still work)
CREATE POLICY "Deny listing product-images"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'product-images' AND false);

CREATE POLICY "Deny listing brand-assets"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'brand-assets' AND false);
