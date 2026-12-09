-- RideCoffee Migration 0004: Supabase Storage Buckets & Strict RLS Policies

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('business-media', 'business-media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('event-images', 'event-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('border-assets', 'border-assets', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('verification-documents', 'verification-documents', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Public read policies for public asset buckets
create policy "storage_public_assets_select"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id in ('avatars', 'business-media', 'product-images', 'event-images', 'border-assets'));

-- Avatars: scoped strictly to {auth.uid()}/...
create policy "storage_avatars_self_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "storage_avatars_self_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "storage_avatars_self_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Business Media: scoped strictly to {business_id}/... for owners or settings managers
create policy "storage_business_media_write"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'business-media'
    and (
      (select private.is_business_owner(((storage.foldername(name))[1])::uuid))
      or (select private.has_business_permission(((storage.foldername(name))[1])::uuid, 'can_manage_settings'))
    )
  );

create policy "storage_business_media_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'business-media'
    and (
      (select private.is_business_owner(((storage.foldername(name))[1])::uuid))
      or (select private.has_business_permission(((storage.foldername(name))[1])::uuid, 'can_manage_settings'))
    )
  )
  with check (
    bucket_id = 'business-media'
    and (
      (select private.is_business_owner(((storage.foldername(name))[1])::uuid))
      or (select private.has_business_permission(((storage.foldername(name))[1])::uuid, 'can_manage_settings'))
    )
  );

create policy "storage_business_media_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'business-media'
    and (
      (select private.is_business_owner(((storage.foldername(name))[1])::uuid))
      or (select private.has_business_permission(((storage.foldername(name))[1])::uuid, 'can_manage_settings'))
    )
  );

-- Product Images: scoped strictly to {business_id}/... for product managers
create policy "storage_product_images_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'product-images'
    and (select private.has_business_permission(((storage.foldername(name))[1])::uuid, 'can_manage_products'))
  );

create policy "storage_product_images_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'product-images'
    and (select private.has_business_permission(((storage.foldername(name))[1])::uuid, 'can_manage_products'))
  )
  with check (
    bucket_id = 'product-images'
    and (select private.has_business_permission(((storage.foldername(name))[1])::uuid, 'can_manage_products'))
  );

create policy "storage_product_images_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'product-images'
    and (select private.has_business_permission(((storage.foldername(name))[1])::uuid, 'can_manage_products'))
  );

-- Event Images: scoped strictly to {business_id}/... for promotion/event managers
create policy "storage_event_images_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'event-images'
    and (select private.has_business_permission(((storage.foldername(name))[1])::uuid, 'can_manage_promotions'))
  );

create policy "storage_event_images_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'event-images'
    and (select private.has_business_permission(((storage.foldername(name))[1])::uuid, 'can_manage_promotions'))
  )
  with check (
    bucket_id = 'event-images'
    and (select private.has_business_permission(((storage.foldername(name))[1])::uuid, 'can_manage_promotions'))
  );

create policy "storage_event_images_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'event-images'
    and (select private.has_business_permission(((storage.foldername(name))[1])::uuid, 'can_manage_promotions'))
  );

-- Verification Documents (PRIVATE BUCKET): strictly business owner only
create policy "storage_verification_docs_owner_select"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'verification-documents'
    and (select private.is_business_owner(((storage.foldername(name))[1])::uuid))
  );

create policy "storage_verification_docs_owner_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'verification-documents'
    and (select private.is_business_owner(((storage.foldername(name))[1])::uuid))
  );

create policy "storage_verification_docs_owner_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'verification-documents'
    and (select private.is_business_owner(((storage.foldername(name))[1])::uuid))
  );
