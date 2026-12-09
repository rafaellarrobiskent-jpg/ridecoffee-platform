-- RideCoffee Migration 0002: Private Security Helpers, Triggers & Strict Multi-Tenant RLS

-- ============================================================================
-- 1. UPDATED_AT & LIFECYCLE TRIGGERS
-- ============================================================================

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function private.guard_business_lifecycle()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_allow_transfer text := current_setting('ridecoffee.allow_ownership_transfer', true);
begin
  if old.status = 'closed' and new.status <> 'closed' then
    raise exception 'Permanently closed businesses cannot be reopened.';
  end if;

  if new.status = 'closed' and old.status <> 'closed' then
    if old.owner_id <> (select auth.uid()) then
      raise exception 'Only the business owner can permanently close a business.';
    end if;
    new.closed_at := coalesce(new.closed_at, now());
  end if;

  if new.owner_id is distinct from old.owner_id and coalesce(v_allow_transfer, '') <> 'on' then
    raise exception 'Business ownership must be transferred through the acceptance workflow.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function private.touch_updated_at();

drop trigger if exists trg_businesses_updated_at on public.businesses;
create trigger trg_businesses_updated_at
  before update on public.businesses
  for each row execute function private.touch_updated_at();

drop trigger if exists trg_businesses_lifecycle on public.businesses;
create trigger trg_businesses_lifecycle
  before update on public.businesses
  for each row execute function private.guard_business_lifecycle();

drop trigger if exists trg_business_memberships_updated_at on public.business_memberships;
create trigger trg_business_memberships_updated_at
  before update on public.business_memberships
  for each row execute function private.touch_updated_at();

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function private.touch_updated_at();

drop trigger if exists trg_ingredients_updated_at on public.ingredients;
create trigger trg_ingredients_updated_at
  before update on public.ingredients
  for each row execute function private.touch_updated_at();

drop trigger if exists trg_promotions_updated_at on public.promotions;
create trigger trg_promotions_updated_at
  before update on public.promotions
  for each row execute function private.touch_updated_at();

drop trigger if exists trg_events_updated_at on public.events;
create trigger trg_events_updated_at
  before update on public.events
  for each row execute function private.touch_updated_at();

drop trigger if exists trg_carts_updated_at on public.carts;
create trigger trg_carts_updated_at
  before update on public.carts
  for each row execute function private.touch_updated_at();

drop trigger if exists trg_cart_items_updated_at on public.cart_items;
create trigger trg_cart_items_updated_at
  before update on public.cart_items
  for each row execute function private.touch_updated_at();

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function private.touch_updated_at();

-- Enforce single-business cart invariant on cart_items insert/update
create or replace function private.guard_single_business_cart()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_cart_business_id uuid;
begin
  select c.business_id into v_cart_business_id
  from public.carts c
  where c.id = new.cart_id
  for update;

  if v_cart_business_id is null then
    update public.carts set business_id = new.business_id where id = new.cart_id;
  elsif v_cart_business_id <> new.business_id then
    raise exception 'Your cart currently contains items from another coffee shop. Clear your cart before adding items from a different shop.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_cart_items_single_business on public.cart_items;
create trigger trg_cart_items_single_business
  before insert or update on public.cart_items
  for each row execute function private.guard_single_business_cart();

-- ============================================================================
-- 2. AUTH.USERS SIGNUP TRIGGER (PROFILE + RIDECOFFEE STARTER BORDER)
-- ============================================================================

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_starter_border_id uuid;
  v_full_name text;
  v_avatar_url text;
begin
  v_full_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    split_part(coalesce(new.email, ''), '@', 1)
  );
  v_avatar_url := new.raw_user_meta_data ->> 'avatar_url';

  select pb.id into v_starter_border_id
  from public.profile_borders pb
  where pb.slug = 'ridecoffee-starter-border'
  limit 1;

  insert into public.profiles (id, email, full_name, avatar_url, equipped_border_id)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(v_full_name, ''),
    v_avatar_url,
    v_starter_border_id
  )
  on conflict (id) do update
  set email = excluded.email,
      full_name = case when public.profiles.full_name = '' then excluded.full_name else public.profiles.full_name end,
      avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url),
      equipped_border_id = coalesce(public.profiles.equipped_border_id, excluded.equipped_border_id);

  if v_starter_border_id is not null then
    insert into public.user_borders (user_id, border_id, source_type)
    values (new.id, v_starter_border_id, 'starter')
    on conflict (user_id, border_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ============================================================================
-- 3. PRIVATE AUTHORIZATION PREDICATES (SECURITY DEFINER, NON-EXPOSED SCHEMA)
-- ============================================================================

create or replace function private.is_business_owner(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.businesses b
    where b.id = p_business_id
      and b.owner_id = (select auth.uid())
  );
$$;

create or replace function private.is_business_member(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.businesses b
    where b.id = p_business_id
      and b.owner_id = (select auth.uid())
  )
  or exists (
    select 1
    from public.business_memberships bm
    where bm.business_id = p_business_id
      and bm.user_id = (select auth.uid())
      and bm.status = 'active'
  );
$$;

create or replace function private.has_business_permission(p_business_id uuid, p_perm text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.businesses b
    where b.id = p_business_id
      and b.owner_id = (select auth.uid())
  )
  or exists (
    select 1
    from public.business_memberships bm
    where bm.business_id = p_business_id
      and bm.user_id = (select auth.uid())
      and bm.status = 'active'
      and coalesce((bm.permissions ->> p_perm)::boolean, false) = true
  );
$$;

create or replace function private.customer_has_order_at_business(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.orders o
    where o.business_id = p_business_id
      and o.customer_id = (select auth.uid())
  );
$$;

create or replace function private.is_order_customer(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.orders o
    where o.id = p_order_id
      and o.customer_id = (select auth.uid())
  );
$$;

create or replace function private.can_view_profile(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    p_profile_id = (select auth.uid())
    or exists (
      select 1
      from public.business_memberships bm
      where bm.user_id = p_profile_id
        and (
          exists (
            select 1 from public.businesses b
            where b.id = bm.business_id and b.owner_id = (select auth.uid())
          )
          or exists (
            select 1 from public.business_memberships self_bm
            where self_bm.business_id = bm.business_id
              and self_bm.user_id = (select auth.uid())
              and self_bm.status = 'active'
              and coalesce((self_bm.permissions ->> 'can_manage_staff')::boolean, false) = true
          )
        )
    )
    or exists (
      select 1
      from public.orders o
      where o.customer_id = p_profile_id
        and (
          exists (
            select 1 from public.businesses b
            where b.id = o.business_id and b.owner_id = (select auth.uid())
          )
          or exists (
            select 1 from public.business_memberships self_bm
            where self_bm.business_id = o.business_id
              and self_bm.user_id = (select auth.uid())
              and self_bm.status = 'active'
          )
        )
    );
$$;

revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function
  private.is_business_owner(uuid),
  private.is_business_member(uuid),
  private.has_business_permission(uuid, text),
  private.customer_has_order_at_business(uuid),
  private.is_order_customer(uuid),
  private.can_view_profile(uuid)
to authenticated;

-- ============================================================================
-- 4. ENABLE ROW LEVEL SECURITY ON ALL PUBLIC TABLES
-- ============================================================================

alter table public.profile_borders enable row level security;
alter table public.profiles enable row level security;
alter table public.user_borders enable row level security;
alter table public.businesses enable row level security;
alter table public.business_ownership_transfers enable row level security;
alter table public.business_memberships enable row level security;
alter table public.staff_invitations enable row level security;
alter table public.product_categories enable row level security;
alter table public.products enable row level security;
alter table public.product_sizes enable row level security;
alter table public.product_addons enable row level security;
alter table public.product_addon_links enable row level security;
alter table public.product_customization_rules enable row level security;
alter table public.ingredients enable row level security;
alter table public.product_recipes enable row level security;
alter table public.inventory_transactions enable row level security;
alter table public.promotions enable row level security;
alter table public.events enable row level security;
alter table public.event_participations enable row level security;
alter table public.reward_grants enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_item_addons enable row level security;
alter table public.order_payments enable row level security;
alter table public.order_status_events enable row level security;

-- ============================================================================
-- 5. RLS POLICIES
-- ============================================================================

-- PROFILE BORDERS
create policy "profile_borders_public_read"
  on public.profile_borders for select
  to anon, authenticated
  using (is_active = true);

-- PROFILES
create policy "profiles_scoped_select"
  on public.profiles for select
  to authenticated
  using ((select private.can_view_profile(id)));

create policy "profiles_self_update"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    and (
      equipped_border_id is null
      or exists (
        select 1 from public.user_borders ub
        where ub.user_id = (select auth.uid())
          and ub.border_id = equipped_border_id
      )
    )
  );

-- USER BORDERS
create policy "user_borders_self_select"
  on public.user_borders for select
  to authenticated
  using (user_id = (select auth.uid()));

-- BUSINESSES
create policy "businesses_anon_select"
  on public.businesses for select
  to anon
  using (status in ('active', 'paused'));

create policy "businesses_auth_select"
  on public.businesses for select
  to authenticated
  using (
    status in ('active', 'paused')
    or (select private.is_business_member(id))
    or (select private.customer_has_order_at_business(id))
  );

create policy "businesses_owner_insert"
  on public.businesses for insert
  to authenticated
  with check (
    owner_id = (select auth.uid())
    and status = 'active'
  );

create policy "businesses_owner_or_settings_update"
  on public.businesses for update
  to authenticated
  using (
    (select private.is_business_owner(id))
    or (select private.has_business_permission(id, 'can_manage_settings'))
  )
  with check (
    (select private.is_business_owner(id))
    or (select private.has_business_permission(id, 'can_manage_settings'))
  );

-- BUSINESS OWNERSHIP TRANSFERS
create policy "transfers_select_parties"
  on public.business_ownership_transfers for select
  to authenticated
  using (
    from_owner_id = (select auth.uid())
    or to_user_id = (select auth.uid())
    or lower(to_email) = lower((select p.email from public.profiles p where p.id = (select auth.uid())))
  );

create policy "transfers_owner_insert"
  on public.business_ownership_transfers for insert
  to authenticated
  with check (
    from_owner_id = (select auth.uid())
    and (select private.is_business_owner(business_id))
  );

create policy "transfers_owner_cancel"
  on public.business_ownership_transfers for update
  to authenticated
  using (from_owner_id = (select auth.uid()))
  with check (from_owner_id = (select auth.uid()) and status = 'cancelled');

-- BUSINESS MEMBERSHIPS
create policy "memberships_select_scoped"
  on public.business_memberships for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.is_business_owner(business_id))
    or (select private.has_business_permission(business_id, 'can_manage_staff'))
  );

create policy "memberships_request_insert"
  on public.business_memberships for insert
  to authenticated
  with check (
    (
      user_id = (select auth.uid())
      and status = 'pending'
      and role = 'staff'
      and permissions = '{
        "can_manage_orders": true,
        "can_confirm_payments": false,
        "can_manage_products": false,
        "can_manage_inventory": false,
        "can_manage_staff": false,
        "can_view_reports": false,
        "can_manage_promotions": false,
        "can_manage_settings": false
      }'::jsonb
    )
    or (select private.is_business_owner(business_id))
    or (select private.has_business_permission(business_id, 'can_manage_staff'))
  );

create policy "memberships_manage_update"
  on public.business_memberships for update
  to authenticated
  using (
    (select private.is_business_owner(business_id))
    or (select private.has_business_permission(business_id, 'can_manage_staff'))
  )
  with check (
    (select private.is_business_owner(business_id))
    or (select private.has_business_permission(business_id, 'can_manage_staff'))
  );

create policy "memberships_manage_delete"
  on public.business_memberships for delete
  to authenticated
  using (
    (select private.is_business_owner(business_id))
    or (select private.has_business_permission(business_id, 'can_manage_staff'))
    or (user_id = (select auth.uid()) and status = 'pending')
  );

-- STAFF INVITATIONS
create policy "invitations_manage_all"
  on public.staff_invitations for all
  to authenticated
  using (
    (select private.is_business_owner(business_id))
    or (select private.has_business_permission(business_id, 'can_manage_staff'))
  )
  with check (
    (select private.is_business_owner(business_id))
    or (select private.has_business_permission(business_id, 'can_manage_staff'))
  );

-- PRODUCT CATEGORIES
create policy "categories_anon_read"
  on public.product_categories for select
  to anon
  using (
    business_id is null
    or exists (
      select 1 from public.businesses b
      where b.id = business_id and b.status in ('active', 'paused')
    )
  );

create policy "categories_auth_read"
  on public.product_categories for select
  to authenticated
  using (
    business_id is null
    or exists (
      select 1 from public.businesses b
      where b.id = business_id and b.status in ('active', 'paused')
    )
    or (select private.is_business_member(business_id))
  );

create policy "categories_business_write"
  on public.product_categories for all
  to authenticated
  using (
    business_id is not null
    and (select private.has_business_permission(business_id, 'can_manage_products'))
  )
  with check (
    business_id is not null
    and (select private.has_business_permission(business_id, 'can_manage_products'))
  );

-- PRODUCTS & CUSTOMIZATION
create policy "products_anon_read"
  on public.products for select
  to anon
  using (
    is_archived = false
    and exists (
      select 1 from public.businesses b
      where b.id = business_id and b.status in ('active', 'paused')
    )
  );

create policy "products_auth_read"
  on public.products for select
  to authenticated
  using (
    (
      is_archived = false
      and exists (
        select 1 from public.businesses b
        where b.id = business_id and b.status in ('active', 'paused')
      )
    )
    or (select private.is_business_member(business_id))
    or (select private.customer_has_order_at_business(business_id))
  );

create policy "products_business_write"
  on public.products for all
  to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_products')))
  with check ((select private.has_business_permission(business_id, 'can_manage_products')));

create policy "product_sizes_anon_read"
  on public.product_sizes for select
  to anon
  using (
    exists (
      select 1 from public.products p
      join public.businesses b on b.id = p.business_id
      where p.id = product_id and p.is_archived = false and b.status in ('active', 'paused')
    )
  );

create policy "product_sizes_auth_read"
  on public.product_sizes for select
  to authenticated
  using (
    exists (
      select 1 from public.products p
      join public.businesses b on b.id = p.business_id
      where p.id = product_id and p.is_archived = false and b.status in ('active', 'paused')
    )
    or (select private.is_business_member(business_id))
  );

create policy "product_sizes_business_write"
  on public.product_sizes for all
  to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_products')))
  with check ((select private.has_business_permission(business_id, 'can_manage_products')));

create policy "product_addons_anon_read"
  on public.product_addons for select
  to anon
  using (
    exists (
      select 1 from public.businesses b
      where b.id = business_id and b.status in ('active', 'paused')
    )
  );

create policy "product_addons_auth_read"
  on public.product_addons for select
  to authenticated
  using (
    exists (
      select 1 from public.businesses b
      where b.id = business_id and b.status in ('active', 'paused')
    )
    or (select private.is_business_member(business_id))
  );

create policy "product_addons_business_write"
  on public.product_addons for all
  to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_products')))
  with check ((select private.has_business_permission(business_id, 'can_manage_products')));

create policy "product_addon_links_anon_read"
  on public.product_addon_links for select
  to anon
  using (
    exists (
      select 1 from public.businesses b
      where b.id = business_id and b.status in ('active', 'paused')
    )
  );

create policy "product_addon_links_auth_read"
  on public.product_addon_links for select
  to authenticated
  using (
    exists (
      select 1 from public.businesses b
      where b.id = business_id and b.status in ('active', 'paused')
    )
    or (select private.is_business_member(business_id))
  );

create policy "product_addon_links_business_write"
  on public.product_addon_links for all
  to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_products')))
  with check ((select private.has_business_permission(business_id, 'can_manage_products')));

create policy "product_customization_rules_anon_read"
  on public.product_customization_rules for select
  to anon
  using (
    exists (
      select 1 from public.businesses b
      where b.id = business_id and b.status in ('active', 'paused')
    )
  );

create policy "product_customization_rules_auth_read"
  on public.product_customization_rules for select
  to authenticated
  using (
    exists (
      select 1 from public.businesses b
      where b.id = business_id and b.status in ('active', 'paused')
    )
    or (select private.is_business_member(business_id))
  );

create policy "product_customization_rules_business_write"
  on public.product_customization_rules for all
  to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_products')))
  with check ((select private.has_business_permission(business_id, 'can_manage_products')));

-- INVENTORY & RECIPES (STRICTLY BUSINESS-SCOPED)
create policy "ingredients_member_select"
  on public.ingredients for select
  to authenticated
  using ((select private.is_business_member(business_id)));

create policy "ingredients_inventory_write"
  on public.ingredients for all
  to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_inventory')))
  with check ((select private.has_business_permission(business_id, 'can_manage_inventory')));

create policy "product_recipes_member_select"
  on public.product_recipes for select
  to authenticated
  using ((select private.is_business_member(business_id)));

create policy "product_recipes_inventory_write"
  on public.product_recipes for all
  to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_inventory')))
  with check ((select private.has_business_permission(business_id, 'can_manage_inventory')));

create policy "inventory_transactions_member_select"
  on public.inventory_transactions for select
  to authenticated
  using ((select private.is_business_member(business_id)));

-- PROMOTIONS & EVENTS
create policy "promotions_anon_read"
  on public.promotions for select
  to anon
  using (
    is_active = true
    and exists (
      select 1 from public.businesses b
      where b.id = business_id and b.status in ('active', 'paused')
    )
  );

create policy "promotions_auth_read"
  on public.promotions for select
  to authenticated
  using (
    (
      is_active = true
      and exists (
        select 1 from public.businesses b
        where b.id = business_id and b.status in ('active', 'paused')
      )
    )
    or (select private.is_business_member(business_id))
  );

create policy "promotions_business_write"
  on public.promotions for all
  to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_promotions')))
  with check ((select private.has_business_permission(business_id, 'can_manage_promotions')));

create policy "events_anon_read"
  on public.events for select
  to anon
  using (
    is_active = true
    and exists (
      select 1 from public.businesses b
      where b.id = business_id and b.status in ('active', 'paused')
    )
  );

create policy "events_auth_read"
  on public.events for select
  to authenticated
  using (
    (
      is_active = true
      and exists (
        select 1 from public.businesses b
        where b.id = business_id and b.status in ('active', 'paused')
      )
    )
    or (select private.is_business_member(business_id))
    or exists (
      select 1 from public.event_participations ep
      where ep.event_id = id and ep.user_id = (select auth.uid())
    )
  );

create policy "events_business_write"
  on public.events for all
  to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_promotions')))
  with check ((select private.has_business_permission(business_id, 'can_manage_promotions')));

create policy "event_participations_select"
  on public.event_participations for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.is_business_member(business_id))
  );

create policy "event_participations_join"
  on public.event_participations for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and progress_value = 0
    and reward_granted = false
    and exists (
      select 1
      from public.events e
      join public.businesses b on b.id = e.business_id
      where e.id = event_id
        and e.business_id = event_participations.business_id
        and e.is_active = true
        and b.status = 'active'
        and now() <= e.ends_at
    )
  );

create policy "reward_grants_select"
  on public.reward_grants for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.events e
      where e.id = event_id and (select private.is_business_member(e.business_id))
    )
  );

-- CARTS
create policy "carts_self_all"
  on public.carts for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "cart_items_self_all"
  on public.cart_items for all
  to authenticated
  using (
    exists (
      select 1 from public.carts c
      where c.id = cart_id and c.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.carts c
      where c.id = cart_id and c.user_id = (select auth.uid())
    )
  );

-- ORDERS & PAYMENTS (READ ONLY VIA RLS; MUTATIONS VIA TRANSACTIONAL RPCS)
create policy "orders_scoped_select"
  on public.orders for select
  to authenticated
  using (
    customer_id = (select auth.uid())
    or (select private.is_business_member(business_id))
  );

create policy "order_items_scoped_select"
  on public.order_items for select
  to authenticated
  using (
    (select private.is_order_customer(order_id))
    or (select private.is_business_member(business_id))
  );

create policy "order_item_addons_scoped_select"
  on public.order_item_addons for select
  to authenticated
  using (
    exists (
      select 1 from public.order_items oi
      where oi.id = order_item_id
        and (
          (select private.is_order_customer(oi.order_id))
          or (select private.is_business_member(oi.business_id))
        )
    )
  );

create policy "order_payments_scoped_select"
  on public.order_payments for select
  to authenticated
  using (
    (select private.is_order_customer(order_id))
    or (select private.is_business_member(business_id))
  );

create policy "order_status_events_scoped_select"
  on public.order_status_events for select
  to authenticated
  using (
    (select private.is_order_customer(order_id))
    or (select private.is_business_member(business_id))
  );
