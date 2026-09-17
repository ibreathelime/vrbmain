
-- Brand suspension flag
ALTER TABLE public.brands ADD COLUMN IF NOT EXISTS is_suspended boolean NOT NULL DEFAULT false;

-- Vrbania Originals (house-label) on products
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_house_label boolean NOT NULL DEFAULT false;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS house_category text;
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_house_category_check;
ALTER TABLE public.products ADD CONSTRAINT products_house_category_check
  CHECK (house_category IS NULL OR house_category IN ('office_wear','casuals','sportswear','street_core'));

-- Add 'frozen' to payout_status enum if missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'payout_status' AND e.enumlabel = 'frozen'
  ) THEN
    ALTER TYPE public.payout_status ADD VALUE 'frozen';
  END IF;
END $$;

-- Admin: list brands with owner + stats
CREATE OR REPLACE FUNCTION public.admin_list_brands()
RETURNS TABLE(
  id uuid, name text, slug text, logo_url text, owner_id uuid, owner_email text,
  verified boolean, is_suspended boolean, product_count bigint, created_at timestamptz
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
  RETURN QUERY
  SELECT b.id, b.name, b.slug, b.logo_url, b.owner_id, p.email,
         b.verified, b.is_suspended,
         (SELECT count(*) FROM public.products pr WHERE pr.brand_id = b.id),
         b.created_at
  FROM public.brands b
  LEFT JOIN public.profiles p ON p.id = b.owner_id
  ORDER BY b.created_at DESC;
END $$;

CREATE OR REPLACE FUNCTION public.admin_set_brand_flags(_brand_id uuid, _verified boolean, _is_suspended boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
  UPDATE public.brands SET verified = _verified, is_suspended = _is_suspended, updated_at = now()
  WHERE id = _brand_id;
  RETURN true;
END $$;

-- Admin: payouts ledger with brand name
CREATE OR REPLACE FUNCTION public.admin_list_payouts()
RETURNS TABLE(
  id uuid, brand_id uuid, brand_name text, amount_cents integer, currency text,
  status text, reference text, notes text, requested_at timestamptz, paid_at timestamptz
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
  RETURN QUERY
  SELECT p.id, p.brand_id, b.name, p.amount_cents, p.currency,
         p.status::text, p.reference, p.notes, p.requested_at, p.paid_at
  FROM public.payouts p
  LEFT JOIN public.brands b ON b.id = p.brand_id
  ORDER BY p.requested_at DESC;
END $$;

CREATE OR REPLACE FUNCTION public.admin_set_payout_status(_payout_id uuid, _status text, _notes text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
  IF _status NOT IN ('requested','frozen','paid','rejected') THEN
    RAISE EXCEPTION 'Invalid status %', _status;
  END IF;
  UPDATE public.payouts
  SET status = _status::payout_status,
      notes = COALESCE(_notes, notes),
      paid_at = CASE WHEN _status = 'paid' THEN now() ELSE paid_at END,
      updated_at = now()
  WHERE id = _payout_id;
  RETURN true;
END $$;

-- Escrow summary
CREATE OR REPLACE FUNCTION public.admin_escrow_summary()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE result jsonb;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
  SELECT jsonb_build_object(
    'gmv_cents', COALESCE((SELECT sum(total_cents) FROM public.orders), 0),
    'orders_total', (SELECT count(*) FROM public.orders),
    'active_users', (SELECT count(DISTINCT user_id) FROM public.orders WHERE created_at > now() - interval '30 days'),
    'requested_cents', COALESCE((SELECT sum(amount_cents) FROM public.payouts WHERE status='requested'), 0),
    'frozen_cents', COALESCE((SELECT sum(amount_cents) FROM public.payouts WHERE status='frozen'), 0),
    'paid_cents', COALESCE((SELECT sum(amount_cents) FROM public.payouts WHERE status='paid'), 0)
  ) INTO result;
  RETURN result;
END $$;
