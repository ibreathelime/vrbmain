-- Vrbania — payments, escrow ledger, and RLS hardening
-- Run with: supabase db push   (or paste into the Supabase SQL editor)
--
-- What this fixes:
--   1. Orders currently only exist in localStorage. This makes them real.
--   2. `*_cents` + currency 'USD' is replaced by integer kobo, NGN only.
--   3. Customers can currently UPDATE their own orders. That is removed.
--   4. Adds a payments table so a charge is only trusted after Paystack
--      confirms it server-side.
--   5. Adds the escrow ledger that admin/escrow and brand/payouts read from.

begin;

-- ── 1. Brand-level settings ──────────────────────────────────────────────

alter table public.brands
  add column if not exists commission_bps int not null default 1000
    check (commission_bps between 0 and 5000),
  add column if not exists is_active boolean not null default true;

-- Paystack subaccount, if you later move to instant split for a given brand.
alter table public.payout_accounts
  add column if not exists paystack_subaccount_code text;

-- ── 2. Product prices in kobo ────────────────────────────────────────────
--
-- READ THIS BEFORE RUNNING.
--
-- products.price_cents currently holds a USD-ish base number (e.g. 1390),
-- which the app multiplies by 133 for display, showing ~₦184,870.
--
-- So: price_kobo = price_cents * 133 * 100 = price_cents * 13300.
--
-- The 133 was a hardcoded guess in currency-context.tsx, not a real FX rate.
-- After running this, open /admin or /brand/products and spot-check ten
-- products against what the brands actually want to charge. It is far easier
-- to correct prices now than to refund customers later.

alter table public.products
  add column if not exists price_kobo bigint;

update public.products
   set price_kobo = price_cents::bigint * 13300
 where price_kobo is null;

alter table public.products
  alter column price_kobo set not null;

do $$
begin
  alter table public.products
    add constraint products_price_kobo_nonneg check (price_kobo >= 0);
exception
  when duplicate_object then null;
end $$;

alter table public.products
  alter column currency set default 'NGN';

-- ── 3. Order money in kobo ───────────────────────────────────────────────

alter table public.orders
  add column if not exists subtotal_kobo        bigint,
  add column if not exists delivery_kobo        bigint not null default 0,
  add column if not exists service_fee_kobo     bigint not null default 0,
  add column if not exists vat_kobo             bigint not null default 0,
  add column if not exists total_kobo           bigint,
  add column if not exists commission_kobo      bigint not null default 0,
  add column if not exists paystack_reference   text,
  add column if not exists paystack_fee_kobo    bigint,
  add column if not exists payment_status       text not null default 'pending'
    check (payment_status in ('pending','paid','failed','refunded','partially_refunded'));

-- One order per Paystack reference. This is your idempotency key.
create unique index if not exists orders_paystack_reference_key
  on public.orders (paystack_reference)
  where paystack_reference is not null;

alter table public.orders
  alter column currency set default 'NGN';

alter table public.order_items
  add column if not exists unit_price_kobo  bigint,
  add column if not exists commission_bps   int,
  add column if not exists commission_kobo  bigint,
  add column if not exists net_payable_kobo bigint;

-- Backfill from the old *_cents columns if you have any test rows.
update public.orders
   set subtotal_kobo = coalesce(subtotal_kobo, subtotal_cents),
       total_kobo    = coalesce(total_kobo, total_cents)
 where subtotal_kobo is null;

update public.order_items
   set unit_price_kobo = coalesce(unit_price_kobo, unit_price_cents)
 where unit_price_kobo is null;

-- ── 4. Payments: the server's record of what Paystack actually confirmed ──

create table if not exists public.payments (
  id                uuid primary key default gen_random_uuid(),
  order_id          uuid not null references public.orders(id) on delete cascade,
  reference         text not null unique,
  amount_kobo       bigint not null check (amount_kobo > 0),
  currency          text not null default 'NGN',
  channel           text,
  status            text not null default 'pending'
                      check (status in ('pending','success','failed','abandoned')),
  paystack_fee_kobo bigint,
  gateway_response  text,
  raw_payload       jsonb,
  verified_at       timestamptz,
  created_at        timestamptz not null default now()
);

alter table public.payments enable row level security;

drop policy if exists "Users view own payments" on public.payments;
create policy "Users view own payments" on public.payments
  for select using (
    exists (select 1 from public.orders o
             where o.id = payments.order_id and o.user_id = auth.uid())
  );

drop policy if exists "Admins manage payments" on public.payments;
create policy "Admins manage payments" on public.payments
  for all using (public.has_role(auth.uid(), 'admin'));

-- No INSERT/UPDATE policy for regular users on purpose.
-- Only the service-role webhook writes here.

-- ── 5. Escrow ledger ─────────────────────────────────────────────────────

create type public.escrow_state as enum ('held','releasable','released','refunded','disputed');

create table if not exists public.escrow_entries (
  id               uuid primary key default gen_random_uuid(),
  order_id         uuid not null references public.orders(id) on delete cascade,
  brand_id         uuid not null references public.brands(id),
  gross_kobo       bigint not null check (gross_kobo >= 0),
  commission_kobo  bigint not null default 0,
  net_payable_kobo bigint not null check (net_payable_kobo >= 0),
  state            public.escrow_state not null default 'held',
  releasable_at    timestamptz,
  released_at      timestamptz,
  payout_id        uuid references public.payouts(id),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (order_id, brand_id)
);

create index if not exists escrow_entries_brand_state_idx
  on public.escrow_entries (brand_id, state);

alter table public.escrow_entries enable row level security;

drop policy if exists "Brand owners view own escrow" on public.escrow_entries;
create policy "Brand owners view own escrow" on public.escrow_entries
  for select using (public.owns_brand(auth.uid(), brand_id));

drop policy if exists "Buyers view escrow on own orders" on public.escrow_entries;
create policy "Buyers view escrow on own orders" on public.escrow_entries
  for select using (
    exists (select 1 from public.orders o
             where o.id = escrow_entries.order_id and o.user_id = auth.uid())
  );

drop policy if exists "Admins manage escrow" on public.escrow_entries;
create policy "Admins manage escrow" on public.escrow_entries
  for all using (public.has_role(auth.uid(), 'admin'));

-- ── 6. Close the order-tampering hole ────────────────────────────────────

-- This policy let any customer UPDATE their own order rows — including
-- payment_status and total. Replace it with nothing: buyers don't edit orders.
drop policy if exists "Users update own orders" on public.orders;

-- Cancellation is the one thing a buyer may do, and only before payment.
drop policy if exists "Users cancel own unpaid orders" on public.orders;
create policy "Users cancel own unpaid orders" on public.orders
  for update
  using (auth.uid() = user_id and payment_status = 'pending')
  with check (auth.uid() = user_id and payment_status = 'pending');

-- Brands need to see the orders containing their items.
drop policy if exists "Brand owners view orders with their items" on public.orders;
create policy "Brand owners view orders with their items" on public.orders
  for select using (
    exists (
      select 1 from public.order_items oi
       where oi.order_id = orders.id
         and public.owns_brand(auth.uid(), oi.brand_id)
    )
  );

-- Order items are written by the server during checkout, not by the client.
drop policy if exists "Users insert own order items" on public.order_items;

-- ── 7. Brand payout balance ──────────────────────────────────────────────

create or replace function public.brand_available_balance_kobo(p_brand_id uuid)
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(sum(net_payable_kobo), 0)::bigint
    from public.escrow_entries
   where brand_id = p_brand_id
     and state = 'releasable';
$$;

revoke execute on function public.brand_available_balance_kobo(uuid) from anon, public;
grant execute on function public.brand_available_balance_kobo(uuid) to authenticated;

commit;
