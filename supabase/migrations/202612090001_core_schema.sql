-- RideCoffee Migration 0001: Core Normalized Schema, Composite FKs, Indexes & System Reference Data
-- Note: Zero fake businesses, products, customers, staff, or orders are seeded.

create schema if not exists private;

-- ============================================================================
-- 1. PROFILE BORDERS & IDENTITY
-- ============================================================================

create table if not exists public.profile_borders (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  css_config jsonb not null default '{"variant":"starter"}'::jsonb,
  image_url text,
  is_default boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  avatar_url text,
  equipped_border_id uuid references public.profile_borders(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_equipped_border_id_idx on public.profiles (equipped_border_id);
create index if not exists profiles_email_idx on public.profiles (lower(email));

create table if not exists public.user_borders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  border_id uuid not null references public.profile_borders(id) on delete cascade,
  source_type text not null check (source_type in ('starter', 'event_reward', 'system')),
  source_event_id uuid,
  acquired_at timestamptz not null default now(),
  constraint user_borders_user_border_unique unique (user_id, border_id)
);

create index if not exists user_borders_user_id_idx on public.user_borders (user_id);
create index if not exists user_borders_border_id_idx on public.user_borders (border_id);

-- ============================================================================
-- 2. BUSINESSES, OWNERSHIP TRANSFERS & STAFF MEMBERSHIPS
-- ============================================================================

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  slug text not null unique,
  name text not null check (char_length(trim(name)) between 2 and 120),
  tagline text not null default '',
  description text not null default '',
  logo_url text,
  cover_image_url text,
  address text not null default '',
  phone text not null default '',
  contact_email text not null default '',
  operating_hours jsonb not null default '{
    "monday": {"open": "08:00", "close": "18:00", "closed": false},
    "tuesday": {"open": "08:00", "close": "18:00", "closed": false},
    "wednesday": {"open": "08:00", "close": "18:00", "closed": false},
    "thursday": {"open": "08:00", "close": "18:00", "closed": false},
    "friday": {"open": "08:00", "close": "18:00", "closed": false},
    "saturday": {"open": "08:00", "close": "18:00", "closed": false},
    "sunday": {"open": "09:00", "close": "17:00", "closed": false}
  }'::jsonb,
  status text not null default 'active' check (status in ('active', 'paused', 'closed')),
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists businesses_owner_id_idx on public.businesses (owner_id);
create index if not exists businesses_status_idx on public.businesses (status);

create table if not exists public.business_ownership_transfers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  from_owner_id uuid not null references public.profiles(id) on delete restrict,
  to_user_id uuid references public.profiles(id) on delete set null,
  to_email text not null,
  token_hash text not null unique,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled', 'expired')),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists business_ownership_transfers_business_id_idx on public.business_ownership_transfers (business_id);
create index if not exists business_ownership_transfers_from_owner_id_idx on public.business_ownership_transfers (from_owner_id);
create index if not exists business_ownership_transfers_to_user_id_idx on public.business_ownership_transfers (to_user_id);

create table if not exists public.business_memberships (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('manager', 'barista', 'staff')),
  permissions jsonb not null default '{
    "can_manage_orders": true,
    "can_confirm_payments": false,
    "can_manage_products": false,
    "can_manage_inventory": false,
    "can_manage_staff": false,
    "can_view_reports": false,
    "can_manage_promotions": false,
    "can_manage_settings": false
  }'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'active', 'rejected', 'removed')),
  invited_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint business_memberships_business_user_unique unique (business_id, user_id)
);

create index if not exists business_memberships_business_id_idx on public.business_memberships (business_id);
create index if not exists business_memberships_user_id_idx on public.business_memberships (user_id);
create index if not exists business_memberships_invited_by_idx on public.business_memberships (invited_by);
create index if not exists business_memberships_active_lookup_idx on public.business_memberships (user_id, business_id) where status = 'active';

create table if not exists public.staff_invitations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  email text,
  role text not null check (role in ('manager', 'barista', 'staff')),
  permissions jsonb not null default '{}'::jsonb,
  token_hash text not null unique,
  created_by uuid not null references public.profiles(id) on delete restrict,
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by uuid references public.profiles(id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists staff_invitations_business_id_idx on public.staff_invitations (business_id);
create index if not exists staff_invitations_created_by_idx on public.staff_invitations (created_by);
create index if not exists staff_invitations_used_by_idx on public.staff_invitations (used_by);

-- ============================================================================
-- 3. PRODUCT CATALOG & DRINK CUSTOMIZATION
-- ============================================================================

create table if not exists public.product_categories (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references public.businesses(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 60),
  slug text not null,
  sort_order integer not null default 0,
  is_system boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index if not exists product_categories_system_slug_uidx
  on public.product_categories (slug)
  where business_id is null;

create unique index if not exists product_categories_business_slug_uidx
  on public.product_categories (business_id, slug)
  where business_id is not null;

create index if not exists product_categories_business_id_idx on public.product_categories (business_id);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  category_id uuid not null references public.product_categories(id) on delete restrict,
  name text not null check (char_length(trim(name)) between 1 and 120),
  price_cents integer not null check (price_cents >= 0),
  image_url text,
  is_available boolean not null default true,
  is_featured boolean not null default false,
  requires_recipe_inventory boolean not null default false,
  allow_customization boolean not null default true,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_id_business_unique unique (id, business_id)
);

create index if not exists products_business_id_idx on public.products (business_id);
create index if not exists products_category_id_idx on public.products (category_id);
create index if not exists products_public_featured_idx on public.products (is_featured, is_available) where is_archived = false;

create table if not exists public.product_sizes (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  product_id uuid not null,
  name text not null check (char_length(trim(name)) between 1 and 40),
  price_delta_cents integer not null default 0,
  sort_order integer not null default 0,
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  constraint product_sizes_id_business_unique unique (id, business_id),
  constraint product_sizes_product_business_fkey foreign key (product_id, business_id)
    references public.products(id, business_id) on delete cascade
);

create index if not exists product_sizes_product_id_idx on public.product_sizes (product_id);
create index if not exists product_sizes_business_id_idx on public.product_sizes (business_id);

create table if not exists public.product_addons (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 60),
  price_cents integer not null check (price_cents >= 0),
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  constraint product_addons_id_business_unique unique (id, business_id)
);

create index if not exists product_addons_business_id_idx on public.product_addons (business_id);

create table if not exists public.product_addon_links (
  product_id uuid not null,
  business_id uuid not null,
  addon_id uuid not null,
  primary key (product_id, addon_id),
  constraint product_addon_links_product_fkey foreign key (product_id, business_id)
    references public.products(id, business_id) on delete cascade,
  constraint product_addon_links_addon_fkey foreign key (addon_id, business_id)
    references public.product_addons(id, business_id) on delete cascade
);

create index if not exists product_addon_links_addon_id_idx on public.product_addon_links (addon_id);
create index if not exists product_addon_links_business_id_idx on public.product_addon_links (business_id);

create table if not exists public.product_customization_rules (
  product_id uuid primary key,
  business_id uuid not null,
  allow_sugar_level boolean not null default true,
  sugar_levels jsonb not null default '["0%","25%","50%","75%","100%"]'::jsonb,
  allow_ice_level boolean not null default true,
  ice_levels jsonb not null default '["No Ice","Less Ice","Regular","Extra Ice"]'::jsonb,
  constraint product_customization_rules_product_fkey foreign key (product_id, business_id)
    references public.products(id, business_id) on delete cascade
);

create index if not exists product_customization_rules_business_id_idx on public.product_customization_rules (business_id);

-- ============================================================================
-- 4. INVENTORY & PRODUCT RECIPES
-- ============================================================================

create table if not exists public.ingredients (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 100),
  unit text not null check (char_length(trim(unit)) between 1 and 24),
  current_quantity numeric(12,3) not null default 0 check (current_quantity >= 0),
  low_stock_threshold numeric(12,3) not null default 10 check (low_stock_threshold >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ingredients_id_business_unique unique (id, business_id)
);

create index if not exists ingredients_business_id_idx on public.ingredients (business_id);

create table if not exists public.product_recipes (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  product_id uuid not null,
  size_id uuid,
  ingredient_id uuid not null,
  quantity_required numeric(12,3) not null check (quantity_required > 0),
  created_at timestamptz not null default now(),
  constraint product_recipes_product_fkey foreign key (product_id, business_id)
    references public.products(id, business_id) on delete cascade,
  constraint product_recipes_size_fkey foreign key (size_id, business_id)
    references public.product_sizes(id, business_id) on delete cascade,
  constraint product_recipes_ingredient_fkey foreign key (ingredient_id, business_id)
    references public.ingredients(id, business_id) on delete restrict
);

create unique index if not exists product_recipes_unique_default_idx
  on public.product_recipes (product_id, ingredient_id)
  where size_id is null;

create unique index if not exists product_recipes_unique_sized_idx
  on public.product_recipes (product_id, size_id, ingredient_id)
  where size_id is not null;

create index if not exists product_recipes_business_id_idx on public.product_recipes (business_id);
create index if not exists product_recipes_ingredient_id_idx on public.product_recipes (ingredient_id);
create index if not exists product_recipes_size_id_idx on public.product_recipes (size_id);

-- ============================================================================
-- 5. PROMOTIONS, EVENTS & REWARD GRANTS
-- ============================================================================

create table if not exists public.promotions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 2 and 120),
  description text not null default '',
  code text,
  discount_type text not null check (discount_type in ('percentage', 'fixed')),
  discount_value integer not null check (discount_value > 0),
  min_order_cents integer not null default 0 check (min_order_cents >= 0),
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint promotions_id_business_unique unique (id, business_id)
);

create unique index if not exists promotions_business_code_uidx
  on public.promotions (business_id, upper(code))
  where code is not null and trim(code) <> '';

create index if not exists promotions_business_id_idx on public.promotions (business_id);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 120),
  description text not null default '',
  image_url text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  requirement_type text not null default 'completed_orders' check (requirement_type in ('visit_order', 'completed_orders', 'spend_amount')),
  requirement_value integer not null default 1 check (requirement_value >= 1),
  reward_border_id uuid references public.profile_borders(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint events_date_range_check check (ends_at >= starts_at),
  constraint events_id_business_unique unique (id, business_id)
);

create index if not exists events_business_id_idx on public.events (business_id);
create index if not exists events_reward_border_id_idx on public.events (reward_border_id);

create table if not exists public.event_participations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null,
  business_id uuid not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  progress_value integer not null default 0 check (progress_value >= 0),
  reward_granted boolean not null default false,
  joined_at timestamptz not null default now(),
  completed_at timestamptz,
  constraint event_participations_event_user_unique unique (event_id, user_id),
  constraint event_participations_event_fkey foreign key (event_id, business_id)
    references public.events(id, business_id) on delete cascade
);

create index if not exists event_participations_user_id_idx on public.event_participations (user_id);
create index if not exists event_participations_business_id_idx on public.event_participations (business_id);

create table if not exists public.reward_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  border_id uuid not null references public.profile_borders(id) on delete cascade,
  granted_at timestamptz not null default now(),
  constraint reward_grants_unique unique (user_id, event_id, border_id)
);

create index if not exists reward_grants_user_id_idx on public.reward_grants (user_id);
create index if not exists reward_grants_event_id_idx on public.reward_grants (event_id);
create index if not exists reward_grants_border_id_idx on public.reward_grants (border_id);

-- Add deferred FK on user_borders.source_event_id now that events exists
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'user_borders_source_event_fkey'
      and conrelid = 'public.user_borders'::regclass
  ) then
    alter table public.user_borders
      add constraint user_borders_source_event_fkey
      foreign key (source_event_id) references public.events(id) on delete set null;
  end if;
end $$;

create index if not exists user_borders_source_event_id_idx on public.user_borders (source_event_id);

-- ============================================================================
-- 6. PERSISTENT SINGLE-BUSINESS CART & PICKUP ORDERS (CASH ON PICKUP ONLY)
-- ============================================================================

create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  business_id uuid references public.businesses(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists carts_business_id_idx on public.carts (business_id);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  product_id uuid not null,
  size_id uuid,
  quantity integer not null check (quantity between 1 and 50),
  sugar_level text,
  ice_level text,
  addon_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cart_items_product_fkey foreign key (product_id, business_id)
    references public.products(id, business_id) on delete cascade,
  constraint cart_items_size_fkey foreign key (size_id, business_id)
    references public.product_sizes(id, business_id) on delete set null
);

create index if not exists cart_items_cart_id_idx on public.cart_items (cart_id);
create index if not exists cart_items_business_id_idx on public.cart_items (business_id);
create index if not exists cart_items_product_id_idx on public.cart_items (product_id);
create index if not exists cart_items_size_id_idx on public.cart_items (size_id);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  business_id uuid not null references public.businesses(id) on delete restrict,
  customer_id uuid not null references public.profiles(id) on delete restrict,
  status text not null default 'pending' check (
    status in ('pending', 'accepted', 'preparing', 'ready_for_pickup', 'completed', 'cancelled')
  ),
  payment_method text not null default 'cash_on_pickup' check (payment_method = 'cash_on_pickup'),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'paid')),
  subtotal_cents integer not null check (subtotal_cents >= 0),
  discount_cents integer not null default 0 check (discount_cents >= 0),
  total_cents integer not null check (total_cents >= 0),
  promotion_id uuid,
  customer_note text not null default '',
  inventory_deducted boolean not null default false,
  accepted_at timestamptz,
  preparing_at timestamptz,
  ready_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  cancelled_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_id_business_unique unique (id, business_id),
  constraint orders_promotion_fkey foreign key (promotion_id, business_id)
    references public.promotions(id, business_id) on delete set null
);

create index if not exists orders_business_id_created_at_idx on public.orders (business_id, created_at desc);
create index if not exists orders_customer_id_created_at_idx on public.orders (customer_id, created_at desc);
create index if not exists orders_status_idx on public.orders (business_id, status);
create index if not exists orders_promotion_id_idx on public.orders (promotion_id);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null,
  business_id uuid not null,
  product_id uuid not null,
  size_id uuid,
  product_name_snapshot text not null,
  size_name_snapshot text,
  unit_base_price_cents integer not null check (unit_base_price_cents >= 0),
  size_delta_cents integer not null default 0,
  sugar_level text,
  ice_level text,
  quantity integer not null check (quantity >= 1),
  unit_total_cents integer not null check (unit_total_cents >= 0),
  line_total_cents integer not null check (line_total_cents >= 0),
  created_at timestamptz not null default now(),
  constraint order_items_order_fkey foreign key (order_id, business_id)
    references public.orders(id, business_id) on delete cascade,
  constraint order_items_product_fkey foreign key (product_id, business_id)
    references public.products(id, business_id) on delete restrict,
  constraint order_items_size_fkey foreign key (size_id, business_id)
    references public.product_sizes(id, business_id) on delete set null
);

create index if not exists order_items_order_id_idx on public.order_items (order_id);
create index if not exists order_items_business_id_idx on public.order_items (business_id);
create index if not exists order_items_product_id_idx on public.order_items (product_id);
create index if not exists order_items_size_id_idx on public.order_items (size_id);

create table if not exists public.order_item_addons (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null references public.order_items(id) on delete cascade,
  business_id uuid not null,
  addon_id uuid not null,
  addon_name_snapshot text not null,
  addon_price_cents integer not null check (addon_price_cents >= 0),
  constraint order_item_addons_addon_fkey foreign key (addon_id, business_id)
    references public.product_addons(id, business_id) on delete restrict
);

create index if not exists order_item_addons_order_item_id_idx on public.order_item_addons (order_item_id);
create index if not exists order_item_addons_addon_id_idx on public.order_item_addons (addon_id);
create index if not exists order_item_addons_business_id_idx on public.order_item_addons (business_id);

create table if not exists public.order_payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null,
  business_id uuid not null,
  method text not null default 'cash_on_pickup' check (method = 'cash_on_pickup'),
  amount_cents integer not null check (amount_cents >= 0),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'voided')),
  confirmed_by uuid references public.profiles(id) on delete set null,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint order_payments_order_unique unique (order_id),
  constraint order_payments_order_fkey foreign key (order_id, business_id)
    references public.orders(id, business_id) on delete cascade
);

create index if not exists order_payments_business_id_idx on public.order_payments (business_id);
create index if not exists order_payments_confirmed_by_idx on public.order_payments (confirmed_by);

create table if not exists public.order_status_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null,
  business_id uuid not null,
  from_status text,
  to_status text not null,
  changed_by uuid references public.profiles(id) on delete set null,
  note text not null default '',
  created_at timestamptz not null default now(),
  constraint order_status_events_order_fkey foreign key (order_id, business_id)
    references public.orders(id, business_id) on delete cascade
);

create index if not exists order_status_events_order_id_idx on public.order_status_events (order_id);
create index if not exists order_status_events_business_id_idx on public.order_status_events (business_id);
create index if not exists order_status_events_changed_by_idx on public.order_status_events (changed_by);

create table if not exists public.inventory_transactions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  ingredient_id uuid not null,
  order_id uuid,
  delta_quantity numeric(12,3) not null,
  reason text not null check (reason in ('restock', 'manual_adjustment', 'order_deduction', 'order_reversal')),
  note text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint inventory_transactions_ingredient_fkey foreign key (ingredient_id, business_id)
    references public.ingredients(id, business_id) on delete cascade,
  constraint inventory_transactions_order_fkey foreign key (order_id, business_id)
    references public.orders(id, business_id) on delete set null
);

create index if not exists inventory_transactions_business_id_idx on public.inventory_transactions (business_id, created_at desc);
create index if not exists inventory_transactions_ingredient_id_idx on public.inventory_transactions (ingredient_id);
create index if not exists inventory_transactions_order_id_idx on public.inventory_transactions (order_id);
create index if not exists inventory_transactions_created_by_idx on public.inventory_transactions (created_by);

-- ============================================================================
-- 7. NON-FAKE SYSTEM REFERENCE SEED (CATEGORIES & RIDECOFFEE STARTER BORDER)
-- ============================================================================

insert into public.product_categories (business_id, name, slug, sort_order, is_system)
values
  (null, 'Hot Coffee', 'hot-coffee', 1, true),
  (null, 'Iced Coffee', 'iced-coffee', 2, true),
  (null, 'Matcha', 'matcha', 3, true),
  (null, 'Non-Coffee', 'non-coffee', 4, true),
  (null, 'Frappe', 'frappe', 5, true)
on conflict do nothing;

insert into public.profile_borders (slug, name, description, css_config, is_default, is_active)
values (
  'ridecoffee-starter-border',
  'RideCoffee Starter Border',
  'A warm roasted espresso and crema frame awarded to every RideCoffee member.',
  '{"variant":"starter","ringClass":"starter","badgeText":"Starter Roast"}'::jsonb,
  true,
  true
)
on conflict (slug) do nothing;
