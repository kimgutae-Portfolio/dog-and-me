begin;

alter table public.orders
  add column customer_locale text not null default 'ja'
  check (customer_locale in ('ja', 'en'));

-- Preserve the current order validation and stage gates on each deployment.
do $migration$
declare
  definition text;
  create_anchor text := '  return query select v_order_id, v_order_number, v_regular_price;';
  save_anchor text := '  if not found then raise exception ''draft order not found''; end if;';
begin
  definition := pg_get_functiondef('public.create_memory_order(jsonb)'::regprocedure);
  if strpos(definition, create_anchor) = 0 then
    raise exception 'Unexpected create_memory_order locale anchor';
  end if;
  execute replace(definition, create_anchor,
    $code$  if p_data ->> 'customer_locale' = 'en' then
    update public.orders set customer_locale = 'en' where id = v_order_id;
  end if;
$code$ || create_anchor);

  definition := pg_get_functiondef('public.save_memory_order_draft(uuid,jsonb)'::regprocedure);
  if strpos(definition, save_anchor) = 0 then
    raise exception 'Unexpected save_memory_order_draft locale anchor';
  end if;
  execute replace(definition, save_anchor, save_anchor ||
    $code$
  if p_data ->> 'customer_locale' in ('ja', 'en') then
    update public.orders set customer_locale = p_data ->> 'customer_locale'
    where id = p_order_id and user_id = auth.uid() and status = 'awaiting_materials';
  end if;$code$);
end;
$migration$;

notify pgrst, 'reload schema';
commit;
