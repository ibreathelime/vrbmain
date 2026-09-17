
-- =====================================================
-- 1) brand-logo bucket policies (was wide open)
-- =====================================================
CREATE POLICY "brand_logo_owner_insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'brand-logo'
    AND (storage.foldername(name))[1] = (auth.uid())::text
    AND public.has_role(auth.uid(), 'brand_owner')
  );

CREATE POLICY "brand_logo_owner_select"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'brand-logo'
    AND (owner = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  );

CREATE POLICY "brand_logo_owner_update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'brand-logo'
    AND owner = auth.uid()
    AND (storage.foldername(name))[1] = (auth.uid())::text
  )
  WITH CHECK (
    bucket_id = 'brand-logo'
    AND owner = auth.uid()
    AND (storage.foldername(name))[1] = (auth.uid())::text
  );

CREATE POLICY "brand_logo_owner_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'brand-logo'
    AND owner = auth.uid()
    AND (storage.foldername(name))[1] = (auth.uid())::text
  );

-- =====================================================
-- 2) order_items — drop client INSERT; force server-side creation
-- =====================================================
DROP POLICY IF EXISTS "Users insert own order items" ON public.order_items;
-- (Admins manage order items policy remains for service/admin flows.)

-- =====================================================
-- 3) orders — remove blanket user UPDATE
--    The existing guard_order_user_update trigger already prevented modifying
--    protected fields, but a raw UPDATE surface is unnecessary. Order state
--    transitions must go through admin/service flows.
-- =====================================================
DROP POLICY IF EXISTS "Users update own orders" ON public.orders;

-- =====================================================
-- 4) Riders — restrict column set via trigger
-- =====================================================
CREATE OR REPLACE FUNCTION public.guard_rider_item_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Admins bypass
  IF public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  -- If caller is the rider on this row, only allow delivery-related columns
  IF OLD.rider_id IS NOT NULL AND OLD.rider_id = auth.uid() THEN
    IF NEW.order_id           IS DISTINCT FROM OLD.order_id
    OR NEW.product_id         IS DISTINCT FROM OLD.product_id
    OR NEW.brand_id           IS DISTINCT FROM OLD.brand_id
    OR NEW.rider_id           IS DISTINCT FROM OLD.rider_id
    OR NEW.qty                IS DISTINCT FROM OLD.qty
    OR NEW.size               IS DISTINCT FROM OLD.size
    OR NEW.unit_price_cents   IS DISTINCT FROM OLD.unit_price_cents
    OR NEW.deposit_cents      IS DISTINCT FROM OLD.deposit_cents
    OR NEW.balance_cents      IS DISTINCT FROM OLD.balance_cents
    OR NEW.currency           IS DISTINCT FROM OLD.currency
    OR NEW.availability       IS DISTINCT FROM OLD.availability
    OR NEW.lead_time_days     IS DISTINCT FROM OLD.lead_time_days
    OR NEW.deposit_paid_at    IS DISTINCT FROM OLD.deposit_paid_at
    OR NEW.balance_paid_at    IS DISTINCT FROM OLD.balance_paid_at
    OR NEW.delivery_code      IS DISTINCT FROM OLD.delivery_code THEN
      RAISE EXCEPTION 'Riders may only update delivery_status, delivery_notes, and delivered_at';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_rider_item_update_trg ON public.order_items;
CREATE TRIGGER guard_rider_item_update_trg
BEFORE UPDATE ON public.order_items
FOR EACH ROW
EXECUTE FUNCTION public.guard_rider_item_update();
