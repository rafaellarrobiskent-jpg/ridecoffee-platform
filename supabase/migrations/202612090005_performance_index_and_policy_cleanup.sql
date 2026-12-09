-- RideCoffee Migration 0005: Composite FK Covering Indexes & Split Write Policies (Zero Multiple-Permissive-Select Warnings)

-- 1. Covering composite indexes for multi-column foreign keys
create index if not exists cart_items_product_business_idx on public.cart_items (product_id, business_id);
create index if not exists cart_items_size_business_idx on public.cart_items (size_id, business_id);
create index if not exists event_participations_event_business_idx on public.event_participations (event_id, business_id);
create index if not exists inventory_transactions_ingredient_business_idx on public.inventory_transactions (ingredient_id, business_id);
create index if not exists inventory_transactions_order_business_idx on public.inventory_transactions (order_id, business_id);
create index if not exists order_item_addons_addon_business_idx on public.order_item_addons (addon_id, business_id);
create index if not exists order_items_order_business_idx on public.order_items (order_id, business_id);
create index if not exists order_items_product_business_idx on public.order_items (product_id, business_id);
create index if not exists order_items_size_business_idx on public.order_items (size_id, business_id);
create index if not exists order_payments_order_business_idx on public.order_payments (order_id, business_id);
create index if not exists order_status_events_order_business_idx on public.order_status_events (order_id, business_id);
create index if not exists orders_promotion_business_idx on public.orders (promotion_id, business_id);
create index if not exists product_addon_links_addon_business_idx on public.product_addon_links (addon_id, business_id);
create index if not exists product_addon_links_product_business_idx on public.product_addon_links (product_id, business_id);
create index if not exists product_customization_rules_product_business_idx on public.product_customization_rules (product_id, business_id);
create index if not exists product_recipes_ingredient_business_idx on public.product_recipes (ingredient_id, business_id);
create index if not exists product_recipes_product_business_idx on public.product_recipes (product_id, business_id);
create index if not exists product_recipes_size_business_idx on public.product_recipes (size_id, business_id);
create index if not exists product_sizes_product_business_idx on public.product_sizes (product_id, business_id);

-- 2. Replace FOR ALL policies with INSERT/UPDATE/DELETE policies so SELECT uses one single policy

-- product_categories
drop policy if exists "categories_business_write" on public.product_categories;
create policy "categories_business_insert" on public.product_categories for insert to authenticated
  with check (business_id is not null and (select private.has_business_permission(business_id, 'can_manage_products')));
create policy "categories_business_update" on public.product_categories for update to authenticated
  using (business_id is not null and (select private.has_business_permission(business_id, 'can_manage_products')))
  with check (business_id is not null and (select private.has_business_permission(business_id, 'can_manage_products')));
create policy "categories_business_delete" on public.product_categories for delete to authenticated
  using (business_id is not null and (select private.has_business_permission(business_id, 'can_manage_products')));

-- products
drop policy if exists "products_business_write" on public.products;
create policy "products_business_insert" on public.products for insert to authenticated
  with check ((select private.has_business_permission(business_id, 'can_manage_products')));
create policy "products_business_update" on public.products for update to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_products')))
  with check ((select private.has_business_permission(business_id, 'can_manage_products')));
create policy "products_business_delete" on public.products for delete to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_products')));

-- product_sizes
drop policy if exists "product_sizes_business_write" on public.product_sizes;
create policy "product_sizes_business_insert" on public.product_sizes for insert to authenticated
  with check ((select private.has_business_permission(business_id, 'can_manage_products')));
create policy "product_sizes_business_update" on public.product_sizes for update to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_products')))
  with check ((select private.has_business_permission(business_id, 'can_manage_products')));
create policy "product_sizes_business_delete" on public.product_sizes for delete to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_products')));

-- product_addons
drop policy if exists "product_addons_business_write" on public.product_addons;
create policy "product_addons_business_insert" on public.product_addons for insert to authenticated
  with check ((select private.has_business_permission(business_id, 'can_manage_products')));
create policy "product_addons_business_update" on public.product_addons for update to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_products')))
  with check ((select private.has_business_permission(business_id, 'can_manage_products')));
create policy "product_addons_business_delete" on public.product_addons for delete to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_products')));

-- product_addon_links
drop policy if exists "product_addon_links_business_write" on public.product_addon_links;
create policy "product_addon_links_business_insert" on public.product_addon_links for insert to authenticated
  with check ((select private.has_business_permission(business_id, 'can_manage_products')));
create policy "product_addon_links_business_update" on public.product_addon_links for update to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_products')))
  with check ((select private.has_business_permission(business_id, 'can_manage_products')));
create policy "product_addon_links_business_delete" on public.product_addon_links for delete to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_products')));

-- product_customization_rules
drop policy if exists "product_customization_rules_business_write" on public.product_customization_rules;
create policy "product_customization_rules_business_insert" on public.product_customization_rules for insert to authenticated
  with check ((select private.has_business_permission(business_id, 'can_manage_products')));
create policy "product_customization_rules_business_update" on public.product_customization_rules for update to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_products')))
  with check ((select private.has_business_permission(business_id, 'can_manage_products')));
create policy "product_customization_rules_business_delete" on public.product_customization_rules for delete to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_products')));

-- ingredients
drop policy if exists "ingredients_inventory_write" on public.ingredients;
create policy "ingredients_inventory_insert" on public.ingredients for insert to authenticated
  with check ((select private.has_business_permission(business_id, 'can_manage_inventory')));
create policy "ingredients_inventory_update" on public.ingredients for update to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_inventory')))
  with check ((select private.has_business_permission(business_id, 'can_manage_inventory')));
create policy "ingredients_inventory_delete" on public.ingredients for delete to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_inventory')));

-- product_recipes
drop policy if exists "product_recipes_inventory_write" on public.product_recipes;
create policy "product_recipes_inventory_insert" on public.product_recipes for insert to authenticated
  with check ((select private.has_business_permission(business_id, 'can_manage_inventory')));
create policy "product_recipes_inventory_update" on public.product_recipes for update to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_inventory')))
  with check ((select private.has_business_permission(business_id, 'can_manage_inventory')));
create policy "product_recipes_inventory_delete" on public.product_recipes for delete to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_inventory')));

-- promotions
drop policy if exists "promotions_business_write" on public.promotions;
create policy "promotions_business_insert" on public.promotions for insert to authenticated
  with check ((select private.has_business_permission(business_id, 'can_manage_promotions')));
create policy "promotions_business_update" on public.promotions for update to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_promotions')))
  with check ((select private.has_business_permission(business_id, 'can_manage_promotions')));
create policy "promotions_business_delete" on public.promotions for delete to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_promotions')));

-- events
drop policy if exists "events_business_write" on public.events;
create policy "events_business_insert" on public.events for insert to authenticated
  with check ((select private.has_business_permission(business_id, 'can_manage_promotions')));
create policy "events_business_update" on public.events for update to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_promotions')))
  with check ((select private.has_business_permission(business_id, 'can_manage_promotions')));
create policy "events_business_delete" on public.events for delete to authenticated
  using ((select private.has_business_permission(business_id, 'can_manage_promotions')));
