-- Vrbania — Task 0 Payment & Order Fixes & Proposals (Tunde)
-- (a) Stop buyers editing order rows, cancel via server (RPC)
-- (b) Webhook finishes processing before 200 / returns error on failure (implemented in webhook edge function)
-- (c) Made-to-order charges 50% deposit (Proposal & architecture notes for Aisha)

begin;

-- 1. Stop buyers editing order rows directly (remove any remaining update policies for users except secure RPCs)
drop policy if exists "Users update own orders" on public.orders;
drop policy if exists "Users cancel own unpaid orders" on public.orders;

-- 2. Server-side order cancellation RPC function
create or replace function public.cancel_order(p_order_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_payment_status text;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  select payment_status into v_payment_status
    from public.orders
   where id = p_order_id and user_id = v_user_id;

  if not found then
    raise exception 'Order not found or unauthorized';
  end if;

  if v_payment_status != 'pending' then
    raise exception 'Cannot cancel order after payment processing has started or completed';
  end if;

  update public.orders
     set status = 'cancelled',
         payment_status = 'failed',
         updated_at = now()
   where id = p_order_id;

  return true;
end;
$$;

revoke execute on function public.cancel_order(uuid) from anon, public;
grant execute on function public.cancel_order(uuid) to authenticated;

-- 3. Proposal notes for Aisha regarding made-to-order 50% deposit and balance collection:
-- Proposal:
-- - Made-to-order products calculate 50% deposit (`depositKobo`) via `quoteOrder()`.
-- - Checkout initializes Paystack transaction for `depositKobo` (or total if ready_to_ship).
-- - Escrow entries track deposit state ('held', 'releasable', etc.) and balance due.
-- - Balance collection: when brand marks item ready for production / dispatch, a secondary payment trigger/link or webhook collects the remaining 50% balance before final dispatch.
-- Aisha to review payment flow changes and escrow balance collection integration.

commit;
