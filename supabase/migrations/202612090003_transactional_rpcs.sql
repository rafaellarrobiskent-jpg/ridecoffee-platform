-- RideCoffee Migration 0003: Transactional RPCs (Orders, Payments, Inventory, Borders, Invites, Ownership)

-- ============================================================================
-- 1. INTERNAL INVENTORY DELTA HELPER (CONSISTENT LOCK ORDERING)
-- ============================================================================

create or replace function private.apply_order_inventory_delta(
  p_order_id uuid,
  p_direction integer, -- -1 = deduct, +1 = reverse
  p_reason text,
  p_actor_id uuid,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_business_id uuid;
  v_rec record;
begin
  select o.business_id into v_business_id
  from public.orders o
  where o.id = p_order_id;

  if v_business_id is null then
    raise exception 'Order not found.';
  end if;

  -- Aggregate required quantities per ingredient and lock in deterministic ID order to avoid deadlocks
  for v_rec in
    with item_needs as (
      select
        pr.ingredient_id,
        sum(pr.quantity_required * oi.quantity)::numeric(12,3) as total_qty
      from public.order_items oi
      join public.products p on p.id = oi.product_id and p.business_id = oi.business_id
      join public.product_recipes pr
        on pr.product_id = oi.product_id
       and pr.business_id = oi.business_id
       and (
         pr.size_id = oi.size_id
         or (
           pr.size_id is null
           and not exists (
             select 1 from public.product_recipes pr_sz
             where pr_sz.product_id = oi.product_id
               and pr_sz.business_id = oi.business_id
               and pr_sz.size_id = oi.size_id
               and pr_sz.ingredient_id = pr.ingredient_id
           )
         )
       )
      where oi.order_id = p_order_id
        and p.requires_recipe_inventory = true
      group by pr.ingredient_id
    )
    select i.id as ingredient_id, i.name, i.current_quantity, item_needs.total_qty
    from item_needs
    join public.ingredients i on i.id = item_needs.ingredient_id and i.business_id = v_business_id
    order by i.id
    for update of i
  loop
    if p_direction < 0 and v_rec.current_quantity < v_rec.total_qty then
      raise exception 'Insufficient stock for ingredient "%": available %, required %.',
        v_rec.name, v_rec.current_quantity, v_rec.total_qty;
    end if;

    update public.ingredients
    set current_quantity = current_quantity + (p_direction * v_rec.total_qty)
    where id = v_rec.ingredient_id;

    insert into public.inventory_transactions (
      business_id,
      ingredient_id,
      order_id,
      delta_quantity,
      reason,
      note,
      created_by
    )
    values (
      v_business_id,
      v_rec.ingredient_id,
      p_order_id,
      p_direction * v_rec.total_qty,
      p_reason,
      coalesce(p_note, ''),
      p_actor_id
    );
  end loop;
end;
$$;

revoke all on function private.apply_order_inventory_delta(uuid, integer, text, uuid, text) from public, anon, authenticated;

-- ============================================================================
-- 2. STARTER BORDER BACKFILL & EQUIPPING
-- ============================================================================

create or replace function public.ensure_starter_border()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text;
  v_starter_border_id uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select u.email into v_email from auth.users u where u.id = v_uid;

  select pb.id into v_starter_border_id
  from public.profile_borders pb
  where pb.slug = 'ridecoffee-starter-border'
  limit 1;

  insert into public.profiles (id, email, equipped_border_id)
  values (v_uid, coalesce(v_email, ''), v_starter_border_id)
  on conflict (id) do update
  set equipped_border_id = coalesce(public.profiles.equipped_border_id, v_starter_border_id);

  if v_starter_border_id is not null then
    insert into public.user_borders (user_id, border_id, source_type)
    values (v_uid, v_starter_border_id, 'starter')
    on conflict (user_id, border_id) do nothing;
  end if;

  return v_starter_border_id;
end;
$$;

create or replace function public.equip_profile_border(p_border_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  if p_border_id is not null and not exists (
    select 1 from public.user_borders ub
    where ub.user_id = v_uid and ub.border_id = p_border_id
  ) then
    raise exception 'You do not own this profile border.';
  end if;

  update public.profiles
  set equipped_border_id = p_border_id
  where id = v_uid;
end;
$$;

-- ============================================================================
-- 3. PICKUP ORDER CREATION (CASH ON PICKUP ONLY, SINGLE BUSINESS)
-- ============================================================================

create or replace function public.create_pickup_order(
  p_business_id uuid,
  p_promotion_code text default null,
  p_customer_note text default ''
)
returns table (order_id uuid, order_number text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_cart_id uuid;
  v_cart_business_id uuid;
  v_business_status text;
  v_item_count integer := 0;
  v_subtotal_cents integer := 0;
  v_discount_cents integer := 0;
  v_total_cents integer := 0;
  v_promo record;
  v_promo_id uuid := null;
  v_order_id uuid;
  v_order_number text;
  v_ci record;
  v_product record;
  v_size_delta integer;
  v_size_name text;
  v_addon_sum integer;
  v_unit_total integer;
  v_line_total integer;
  v_order_item_id uuid;
  v_addon record;
  v_stock_rec record;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select b.status into v_business_status
  from public.businesses b
  where b.id = p_business_id;

  if v_business_status is null then
    raise exception 'Business not found.';
  end if;
  if v_business_status <> 'active' then
    raise exception 'This coffee shop is not currently accepting pickup orders.';
  end if;

  select c.id, c.business_id into v_cart_id, v_cart_business_id
  from public.carts c
  where c.user_id = v_uid
  for update;

  if v_cart_id is null then
    raise exception 'Your cart is empty.';
  end if;

  if v_cart_business_id is distinct from p_business_id then
    raise exception 'Cart items must belong to a single business matching your checkout shop.';
  end if;

  select count(*) into v_item_count
  from public.cart_items ci
  where ci.cart_id = v_cart_id;

  if v_item_count = 0 then
    raise exception 'Your cart is empty.';
  end if;

  if exists (
    select 1 from public.cart_items ci
    where ci.cart_id = v_cart_id and ci.business_id <> p_business_id
  ) then
    raise exception 'Cannot combine products from multiple businesses in one order.';
  end if;

  -- Verify recipe stock upfront for items requiring recipe inventory
  for v_stock_rec in
    with cart_needs as (
      select
        pr.ingredient_id,
        sum(pr.quantity_required * ci.quantity)::numeric(12,3) as needed_qty
      from public.cart_items ci
      join public.products p on p.id = ci.product_id and p.business_id = ci.business_id
      join public.product_recipes pr
        on pr.product_id = ci.product_id
       and pr.business_id = ci.business_id
       and (
         pr.size_id = ci.size_id
         or (
           pr.size_id is null
           and not exists (
             select 1 from public.product_recipes pr_sz
             where pr_sz.product_id = ci.product_id
               and pr_sz.business_id = ci.business_id
               and pr_sz.size_id = ci.size_id
               and pr_sz.ingredient_id = pr.ingredient_id
           )
         )
       )
      where ci.cart_id = v_cart_id
        and p.requires_recipe_inventory = true
      group by pr.ingredient_id
    )
    select i.name, i.current_quantity, cart_needs.needed_qty
    from cart_needs
    join public.ingredients i on i.id = cart_needs.ingredient_id and i.business_id = p_business_id
  loop
    if v_stock_rec.current_quantity < v_stock_rec.needed_qty then
      raise exception 'Insufficient stock for ingredient "%" to fulfill this order.', v_stock_rec.name;
    end if;
  end loop;

  v_order_number := 'RC-' || to_char(now() at time zone 'UTC', 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  insert into public.orders (
    order_number,
    business_id,
    customer_id,
    status,
    payment_method,
    payment_status,
    subtotal_cents,
    discount_cents,
    total_cents,
    customer_note
  )
  values (
    v_order_number,
    p_business_id,
    v_uid,
    'pending',
    'cash_on_pickup',
    'unpaid',
    0,
    0,
    0,
    left(coalesce(trim(p_customer_note), ''), 400)
  )
  returning id into v_order_id;

  for v_ci in
    select * from public.cart_items ci
    where ci.cart_id = v_cart_id
    order by ci.created_at
  loop
    select * into v_product
    from public.products p
    where p.id = v_ci.product_id
      and p.business_id = p_business_id
      and p.is_archived = false
      and p.is_available = true;

    if not found then
      raise exception 'One of the selected products is no longer available.';
    end if;

    v_size_delta := 0;
    v_size_name := null;
    if v_ci.size_id is not null then
      select ps.name, ps.price_delta_cents
      into v_size_name, v_size_delta
      from public.product_sizes ps
      where ps.id = v_ci.size_id
        and ps.product_id = v_product.id
        and ps.business_id = p_business_id
        and ps.is_available = true;

      if not found then
        raise exception 'Selected size for "%" is unavailable.', v_product.name;
      end if;
    end if;

    select coalesce(sum(pa.price_cents), 0)::integer
    into v_addon_sum
    from unnest(coalesce(v_ci.addon_ids, '{}')) as req_addon_id
    join public.product_addon_links pal
      on pal.addon_id = req_addon_id
     and pal.product_id = v_product.id
     and pal.business_id = p_business_id
    join public.product_addons pa
      on pa.id = pal.addon_id
     and pa.business_id = p_business_id
     and pa.is_available = true;

    if array_length(v_ci.addon_ids, 1) is not null then
      if (
        select count(distinct req_id)
        from unnest(v_ci.addon_ids) as req_id
      ) <> (
        select count(*)
        from unnest(v_ci.addon_ids) as req_id
        join public.product_addon_links pal
          on pal.addon_id = req_id
         and pal.product_id = v_product.id
         and pal.business_id = p_business_id
        join public.product_addons pa
          on pa.id = pal.addon_id
         and pa.business_id = p_business_id
         and pa.is_available = true
      ) then
        raise exception 'One or more selected add-ons for "%" are unavailable.', v_product.name;
      end if;
    end if;

    v_unit_total := greatest(0, v_product.price_cents + v_size_delta + v_addon_sum);
    v_line_total := v_unit_total * v_ci.quantity;
    v_subtotal_cents := v_subtotal_cents + v_line_total;

    insert into public.order_items (
      order_id,
      business_id,
      product_id,
      size_id,
      product_name_snapshot,
      size_name_snapshot,
      unit_base_price_cents,
      size_delta_cents,
      sugar_level,
      ice_level,
      quantity,
      unit_total_cents,
      line_total_cents
    )
    values (
      v_order_id,
      p_business_id,
      v_product.id,
      v_ci.size_id,
      v_product.name,
      v_size_name,
      v_product.price_cents,
      v_size_delta,
      case when v_product.allow_customization then v_ci.sugar_level else null end,
      case when v_product.allow_customization then v_ci.ice_level else null end,
      v_ci.quantity,
      v_unit_total,
      v_line_total
    )
    returning id into v_order_item_id;

    for v_addon in
      select pa.id, pa.name, pa.price_cents
      from unnest(coalesce(v_ci.addon_ids, '{}')) as req_addon_id
      join public.product_addon_links pal
        on pal.addon_id = req_addon_id
       and pal.product_id = v_product.id
       and pal.business_id = p_business_id
      join public.product_addons pa
        on pa.id = pal.addon_id
       and pa.business_id = p_business_id
    loop
      insert into public.order_item_addons (
        order_item_id,
        business_id,
        addon_id,
        addon_name_snapshot,
        addon_price_cents
      )
      values (
        v_order_item_id,
        p_business_id,
        v_addon.id,
        v_addon.name,
        v_addon.price_cents
      );
    end loop;
  end loop;

  if p_promotion_code is not null and trim(p_promotion_code) <> '' then
    select * into v_promo
    from public.promotions pr
    where pr.business_id = p_business_id
      and upper(pr.code) = upper(trim(p_promotion_code))
      and pr.is_active = true
      and (pr.starts_at is null or pr.starts_at <= now())
      and (pr.ends_at is null or pr.ends_at >= now())
    limit 1;

    if not found then
      raise exception 'Promotion code "%" is invalid or expired.', trim(p_promotion_code);
    end if;

    if v_subtotal_cents < v_promo.min_order_cents then
      raise exception 'Order subtotal does not meet the minimum amount for promotion "%".', v_promo.title;
    end if;

    v_promo_id := v_promo.id;
    if v_promo.discount_type = 'percentage' then
      v_discount_cents := round((v_subtotal_cents * least(100, v_promo.discount_value)) / 100.0)::integer;
    else
      v_discount_cents := v_promo.discount_value;
    end if;
    v_discount_cents := least(v_subtotal_cents, greatest(0, v_discount_cents));
  end if;

  v_total_cents := greatest(0, v_subtotal_cents - v_discount_cents);

  update public.orders
  set subtotal_cents = v_subtotal_cents,
      discount_cents = v_discount_cents,
      total_cents = v_total_cents,
      promotion_id = v_promo_id
  where id = v_order_id;

  insert into public.order_payments (order_id, business_id, method, amount_cents, status)
  values (v_order_id, p_business_id, 'cash_on_pickup', v_total_cents, 'pending');

  insert into public.order_status_events (order_id, business_id, from_status, to_status, changed_by, note)
  values (v_order_id, p_business_id, null, 'pending', v_uid, 'Order placed (Cash on Pickup)');

  delete from public.cart_items where cart_id = v_cart_id;
  update public.carts set business_id = null where id = v_cart_id;

  return query select v_order_id, v_order_number;
end;
$$;

-- ============================================================================
-- 4. ORDER STATUS TRANSITIONS & CASH PAYMENT COMPLETION
-- ============================================================================

create or replace function public.transition_order_status(
  p_order_id uuid,
  p_next_status text,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_order record;
  v_allowed boolean := false;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_order
  from public.orders o
  where o.id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found.';
  end if;

  if not private.has_business_permission(v_order.business_id, 'can_manage_orders') then
    raise exception 'You do not have permission to update orders for this business.';
  end if;

  if p_next_status = 'completed' then
    raise exception 'Use confirm_cash_payment_and_complete to finalize cash payment and complete the order.';
  end if;

  v_allowed := case v_order.status
    when 'pending' then p_next_status in ('accepted', 'cancelled')
    when 'accepted' then p_next_status in ('preparing', 'cancelled')
    when 'preparing' then p_next_status in ('ready_for_pickup', 'cancelled')
    when 'ready_for_pickup' then p_next_status in ('cancelled')
    else false
  end;

  if not v_allowed then
    raise exception 'Invalid order status transition from "%" to "%".', v_order.status, p_next_status;
  end if;

  if p_next_status = 'preparing' and v_order.inventory_deducted = false then
    perform private.apply_order_inventory_delta(
      p_order_id,
      -1,
      'order_deduction',
      v_uid,
      coalesce(nullif(trim(p_note), ''), 'Deducted when preparing order ' || v_order.order_number)
    );
    update public.orders set inventory_deducted = true where id = p_order_id;
  elsif p_next_status = 'cancelled' then
    if v_order.inventory_deducted = true then
      perform private.apply_order_inventory_delta(
        p_order_id,
        1,
        'order_reversal',
        v_uid,
        coalesce(nullif(trim(p_note), ''), 'Reversed after cancelling order ' || v_order.order_number)
      );
      update public.orders set inventory_deducted = false where id = p_order_id;
    end if;

    update public.order_payments
    set status = 'voided'
    where order_id = p_order_id;
  end if;

  update public.orders
  set status = p_next_status,
      accepted_at = case when p_next_status = 'accepted' then coalesce(accepted_at, now()) else accepted_at end,
      preparing_at = case when p_next_status = 'preparing' then coalesce(preparing_at, now()) else preparing_at end,
      ready_at = case when p_next_status = 'ready_for_pickup' then coalesce(ready_at, now()) else ready_at end,
      cancelled_at = case when p_next_status = 'cancelled' then coalesce(cancelled_at, now()) else cancelled_at end,
      cancelled_reason = case when p_next_status = 'cancelled' then left(coalesce(trim(p_note), ''), 300) else cancelled_reason end
  where id = p_order_id;

  insert into public.order_status_events (order_id, business_id, from_status, to_status, changed_by, note)
  values (p_order_id, v_order.business_id, v_order.status, p_next_status, v_uid, coalesce(trim(p_note), ''));
end;
$$;

create or replace function public.confirm_cash_payment_and_complete(
  p_order_id uuid,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_order record;
  v_event record;
  v_new_progress integer;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_order
  from public.orders o
  where o.id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found.';
  end if;

  if not private.has_business_permission(v_order.business_id, 'can_confirm_payments') then
    raise exception 'You do not have permission to confirm cash payments for this business.';
  end if;

  if v_order.status <> 'ready_for_pickup' then
    raise exception 'Order must be Ready for Pickup before confirming cash payment.';
  end if;

  if v_order.inventory_deducted = false then
    perform private.apply_order_inventory_delta(
      p_order_id,
      -1,
      'order_deduction',
      v_uid,
      'Deducted on completion for order ' || v_order.order_number
    );
    update public.orders set inventory_deducted = true where id = p_order_id;
  end if;

  update public.order_payments
  set status = 'confirmed',
      confirmed_by = v_uid,
      confirmed_at = now()
  where order_id = p_order_id;

  update public.orders
  set status = 'completed',
      payment_status = 'paid',
      completed_at = now()
  where id = p_order_id;

  insert into public.order_status_events (order_id, business_id, from_status, to_status, changed_by, note)
  values (
    p_order_id,
    v_order.business_id,
    v_order.status,
    'completed',
    v_uid,
    coalesce(nullif(trim(p_note), ''), 'Cash payment collected at counter')
  );

  -- Update customer's active event participations for this business and award eligible borders
  for v_event in
    select e.*, ep.id as participation_id, ep.progress_value, ep.reward_granted
    from public.events e
    join public.event_participations ep
      on ep.event_id = e.id
     and ep.user_id = v_order.customer_id
    where e.business_id = v_order.business_id
      and e.is_active = true
      and now() between e.starts_at and e.ends_at
    for update of ep
  loop
    v_new_progress := v_event.progress_value + case v_event.requirement_type
      when 'spend_amount' then greatest(1, round(v_order.total_cents / 100.0)::integer)
      else 1
    end;

    update public.event_participations
    set progress_value = v_new_progress,
        completed_at = case
          when v_new_progress >= v_event.requirement_value then coalesce(completed_at, now())
          else completed_at
        end
    where id = v_event.participation_id;

    if v_new_progress >= v_event.requirement_value
      and v_event.reward_border_id is not null
      and v_event.reward_granted = false
    then
      insert into public.user_borders (user_id, border_id, source_type, source_event_id)
      values (v_order.customer_id, v_event.reward_border_id, 'event_reward', v_event.id)
      on conflict (user_id, border_id) do nothing;

      insert into public.reward_grants (user_id, event_id, border_id)
      values (v_order.customer_id, v_event.id, v_event.reward_border_id)
      on conflict (user_id, event_id, border_id) do nothing;

      update public.event_participations
      set reward_granted = true
      where id = v_event.participation_id;
    end if;
  end loop;
end;
$$;

-- ============================================================================
-- 5. INVENTORY ADJUSTMENTS, STAFF INVITES, OWNERSHIP TRANSFER & EVENTS
-- ============================================================================

create or replace function public.adjust_ingredient_stock(
  p_ingredient_id uuid,
  p_delta numeric,
  p_reason text,
  p_note text default ''
)
returns numeric
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_ing record;
  v_next_qty numeric(12,3);
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  if p_reason not in ('restock', 'manual_adjustment') then
    raise exception 'Invalid manual inventory adjustment reason.';
  end if;

  select * into v_ing
  from public.ingredients i
  where i.id = p_ingredient_id
  for update;

  if not found then
    raise exception 'Ingredient not found.';
  end if;

  if not private.has_business_permission(v_ing.business_id, 'can_manage_inventory') then
    raise exception 'You do not have permission to manage inventory for this business.';
  end if;

  v_next_qty := v_ing.current_quantity + p_delta;
  if v_next_qty < 0 then
    raise exception 'Stock level cannot become negative.';
  end if;

  update public.ingredients
  set current_quantity = v_next_qty
  where id = p_ingredient_id;

  insert into public.inventory_transactions (
    business_id,
    ingredient_id,
    delta_quantity,
    reason,
    note,
    created_by
  )
  values (
    v_ing.business_id,
    p_ingredient_id,
    p_delta,
    p_reason,
    coalesce(trim(p_note), ''),
    v_uid
  );

  return v_next_qty;
end;
$$;

create or replace function public.accept_staff_invitation(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text;
  v_hash text;
  v_inv record;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select p.email into v_email from public.profiles p where p.id = v_uid;
  v_hash := encode(pg_catalog.sha256(convert_to(trim(p_token), 'UTF8')), 'hex');

  select * into v_inv
  from public.staff_invitations si
  where si.token_hash = v_hash
  for update;

  if not found then
    raise exception 'Invitation link is invalid.';
  end if;

  if v_inv.revoked_at is not null then
    raise exception 'This staff invitation has been revoked.';
  end if;

  if v_inv.used_at is not null then
    raise exception 'This staff invitation has already been used.';
  end if;

  if v_inv.expires_at <= now() then
    raise exception 'This staff invitation has expired.';
  end if;

  if v_inv.email is not null and trim(v_inv.email) <> '' and lower(trim(v_inv.email)) <> lower(coalesce(v_email, '')) then
    raise exception 'This invitation was issued for a different email address.';
  end if;

  if exists (
    select 1 from public.businesses b
    where b.id = v_inv.business_id and b.owner_id = v_uid
  ) then
    raise exception 'You are already the owner of this business.';
  end if;

  insert into public.business_memberships (
    business_id,
    user_id,
    role,
    permissions,
    status,
    invited_by
  )
  values (
    v_inv.business_id,
    v_uid,
    v_inv.role,
    v_inv.permissions,
    'active',
    v_inv.created_by
  )
  on conflict (business_id, user_id) do update
  set role = excluded.role,
      permissions = excluded.permissions,
      status = 'active',
      invited_by = excluded.invited_by;

  update public.staff_invitations
  set used_at = now(),
      used_by = v_uid
  where id = v_inv.id;

  return v_inv.business_id;
end;
$$;

create or replace function public.respond_ownership_transfer(
  p_token text,
  p_accept boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text;
  v_hash text;
  v_tr record;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select p.email into v_email from public.profiles p where p.id = v_uid;
  v_hash := encode(pg_catalog.sha256(convert_to(trim(p_token), 'UTF8')), 'hex');

  select * into v_tr
  from public.business_ownership_transfers t
  where t.token_hash = v_hash
  for update;

  if not found then
    raise exception 'Ownership transfer link is invalid.';
  end if;

  if v_tr.status <> 'pending' then
    raise exception 'This ownership transfer is no longer pending.';
  end if;

  if v_tr.expires_at <= now() then
    update public.business_ownership_transfers set status = 'expired' where id = v_tr.id;
    raise exception 'This ownership transfer invitation has expired.';
  end if;

  if (v_tr.to_user_id is not null and v_tr.to_user_id <> v_uid)
     or lower(trim(v_tr.to_email)) <> lower(coalesce(v_email, '')) then
    raise exception 'You are not the designated recipient for this ownership transfer.';
  end if;

  if p_accept = false then
    update public.business_ownership_transfers
    set status = 'declined',
        to_user_id = v_uid
    where id = v_tr.id;
    return v_tr.business_id;
  end if;

  perform set_config('ridecoffee.allow_ownership_transfer', 'on', true);

  update public.businesses
  set owner_id = v_uid
  where id = v_tr.business_id;

  update public.business_ownership_transfers
  set status = 'accepted',
      to_user_id = v_uid,
      accepted_at = now()
  where id = v_tr.id;

  -- If the new owner previously held a staff membership on this business, retire it cleanly
  delete from public.business_memberships
  where business_id = v_tr.business_id and user_id = v_uid;

  return v_tr.business_id;
end;
$$;

create or replace function public.create_business_event(
  p_business_id uuid,
  p_name text,
  p_description text,
  p_image_url text,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_requirement_type text,
  p_requirement_value integer,
  p_border_name text default null,
  p_border_description text default '',
  p_border_variant text default 'gold'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_border_id uuid := null;
  v_event_id uuid;
  v_slug text;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  if not private.has_business_permission(p_business_id, 'can_manage_promotions') then
    raise exception 'You do not have permission to create events for this business.';
  end if;

  if p_border_name is not null and trim(p_border_name) <> '' then
    v_slug := regexp_replace(lower(trim(p_border_name)), '[^a-z0-9]+', '-', 'g')
      || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);

    insert into public.profile_borders (slug, name, description, css_config, is_default, is_active)
    values (
      v_slug,
      trim(p_border_name),
      coalesce(trim(p_border_description), ''),
      jsonb_build_object(
        'variant', case when p_border_variant in ('starter', 'matcha', 'gold', 'obsidian') then p_border_variant else 'gold' end,
        'ringClass', case when p_border_variant in ('starter', 'matcha', 'gold', 'obsidian') then p_border_variant else 'gold' end
      ),
      false,
      true
    )
    returning id into v_border_id;
  end if;

  insert into public.events (
    business_id,
    name,
    description,
    image_url,
    starts_at,
    ends_at,
    requirement_type,
    requirement_value,
    reward_border_id,
    is_active
  )
  values (
    p_business_id,
    trim(p_name),
    coalesce(trim(p_description), ''),
    nullif(trim(coalesce(p_image_url, '')), ''),
    p_starts_at,
    p_ends_at,
    p_requirement_type,
    greatest(1, p_requirement_value),
    v_border_id,
    true
  )
  returning id into v_event_id;

  return v_event_id;
end;
$$;

-- Restrict RPC execution strictly to authenticated users (never PUBLIC/anon)
revoke all on function
  public.ensure_starter_border(),
  public.equip_profile_border(uuid),
  public.create_pickup_order(uuid, text, text),
  public.transition_order_status(uuid, text, text),
  public.confirm_cash_payment_and_complete(uuid, text),
  public.adjust_ingredient_stock(uuid, numeric, text, text),
  public.accept_staff_invitation(text),
  public.respond_ownership_transfer(text, boolean),
  public.create_business_event(uuid, text, text, text, timestamptz, timestamptz, text, integer, text, text, text)
from public, anon;

grant execute on function
  public.ensure_starter_border(),
  public.equip_profile_border(uuid),
  public.create_pickup_order(uuid, text, text),
  public.transition_order_status(uuid, text, text),
  public.confirm_cash_payment_and_complete(uuid, text),
  public.adjust_ingredient_stock(uuid, numeric, text, text),
  public.accept_staff_invitation(text),
  public.respond_ownership_transfer(text, boolean),
  public.create_business_event(uuid, text, text, text, timestamptz, timestamptz, text, integer, text, text, text)
to authenticated;
