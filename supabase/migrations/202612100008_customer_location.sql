-- Non-destructive addition of customer location on public.profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS location text NOT NULL DEFAULT '';

CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
declare
  v_starter_border_id uuid;
  v_full_name text;
  v_avatar_url text;
  v_location text;
begin
  v_full_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    split_part(coalesce(new.email, ''), '@', 1)
  );
  v_avatar_url := new.raw_user_meta_data ->> 'avatar_url';
  v_location := trim(coalesce(new.raw_user_meta_data ->> 'location', ''));

  select pb.id into v_starter_border_id
  from public.profile_borders pb
  where pb.slug = 'ridecoffee-starter-border'
  limit 1;

  insert into public.profiles (id, email, full_name, avatar_url, location, equipped_border_id)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(v_full_name, ''),
    v_avatar_url,
    v_location,
    v_starter_border_id
  )
  on conflict (id) do update
  set email = excluded.email,
      full_name = case when public.profiles.full_name = '' then excluded.full_name else public.profiles.full_name end,
      avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url),
      location = case when public.profiles.location = '' then excluded.location else public.profiles.location end,
      equipped_border_id = coalesce(public.profiles.equipped_border_id, excluded.equipped_border_id);

  if v_starter_border_id is not null then
    insert into public.user_borders (user_id, border_id, source_type)
    values (new.id, v_starter_border_id, 'starter')
    on conflict (user_id, border_id) do nothing;
  end if;

  return new;
end;
$$;
