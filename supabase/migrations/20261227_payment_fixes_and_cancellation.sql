-- Payment fixes: stop buyers editing order rows, add server-side cancel_order RPC function.

begin;

-- Drop direct client update / cancel policy on orders
drop policy if exists "Users cancel own unpaid orders" on public.orders;

-- Server-side RPC function for buyer order cancellation
create or replace function public.cancel_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_payment_status text;
begin
  select user_id, payment_status into v_user_id, v_payment_status
    from public.orders
   where id = p_order_id;

  if not found then
    raise exception 'Order not found';
  end if;

  if v_user_id <> auth.uid() then
    raise exception 'Not authorized to cancel this order';
  end if;

  if v_payment_status <> 'pending' then
    raise exception 'Only pending (unpaid) orders can be cancelled';
  end if;

  update public.orders
     set status = 'cancelled',
         updated_at = now()
   where id = p_order_id;
end;
$$;

revoke execute on function public.cancel_order(uuid) from anon, public;
grant execute on function public.cancel_order(uuid) to authenticated;

commit;
