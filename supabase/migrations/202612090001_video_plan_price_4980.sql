begin;

create or replace function public.memory_plan_price(p_plan_id text)
returns integer language plpgsql immutable set search_path = public as $$
begin
  case p_plan_id
    when 'memory-film' then return 12800;
    when 'video-only' then return 4980;
    else raise exception 'invalid memory plan';
  end case;
end;
$$;

-- Refresh standard drafts before submission. Submitted quotes and their
-- checkout amounts are already tied to a customer order.
update public.orders as draft
set quoted_price = public.memory_plan_price(draft.plan_id),
    regular_price = public.memory_plan_price(draft.plan_id)
where draft.plan_id = 'video-only'
  and draft.status = 'awaiting_materials'
  and draft.payment_status = 'pending'
  and draft.campaign_id is null
  and draft.quoted_price = 7800
  and draft.regular_price = 7800
  and not exists (
    select 1 from public.stripe_checkout_sessions as checkout
    where checkout.order_id = draft.id
      and checkout.status in ('creating', 'open', 'paid', 'refunded')
  );

commit;
