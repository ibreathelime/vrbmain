-- Auto-verify brands by default
ALTER TABLE public.brands ALTER COLUMN verified SET DEFAULT true;
UPDATE public.brands SET verified = true WHERE verified = false;

-- Storefront fields
ALTER TABLE public.brands
  ADD COLUMN IF NOT EXISTS instagram_url text,
  ADD COLUMN IF NOT EXISTS website_url text,
  ADD COLUMN IF NOT EXISTS shipping_policy text,
  ADD COLUMN IF NOT EXISTS return_policy text;

-- Payout account (one per brand)
CREATE TABLE IF NOT EXISTS public.payout_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id uuid NOT NULL UNIQUE,
  bank_name text NOT NULL,
  account_number text NOT NULL,
  account_name text NOT NULL,
  paystack_recipient_code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.payout_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Brand owners manage own payout account"
ON public.payout_accounts FOR ALL
USING (public.owns_brand(auth.uid(), brand_id))
WITH CHECK (public.owns_brand(auth.uid(), brand_id));

CREATE POLICY "Admins manage payout accounts"
ON public.payout_accounts FOR ALL
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Payouts status enum
DO $$ BEGIN
  CREATE TYPE public.payout_status AS ENUM ('requested','approved','paid','rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id uuid NOT NULL,
  amount_cents integer NOT NULL CHECK (amount_cents > 0),
  currency text NOT NULL DEFAULT 'NGN',
  status public.payout_status NOT NULL DEFAULT 'requested',
  reference text,
  notes text,
  requested_by uuid NOT NULL,
  requested_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.payouts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Brand owners view own payouts"
ON public.payouts FOR SELECT
USING (public.owns_brand(auth.uid(), brand_id));

CREATE POLICY "Brand owners request payouts"
ON public.payouts FOR INSERT
WITH CHECK (public.owns_brand(auth.uid(), brand_id) AND requested_by = auth.uid() AND status = 'requested');

CREATE POLICY "Admins manage payouts"
ON public.payouts FOR ALL
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- updated_at triggers
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

DROP TRIGGER IF EXISTS trg_payout_accounts_touch ON public.payout_accounts;
CREATE TRIGGER trg_payout_accounts_touch BEFORE UPDATE ON public.payout_accounts
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_payouts_touch ON public.payouts;
CREATE TRIGGER trg_payouts_touch BEFORE UPDATE ON public.payouts
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE INDEX IF NOT EXISTS idx_payouts_brand ON public.payouts(brand_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_brand ON public.order_items(brand_id, created_at DESC);