-- RideCoffee Migration 0006: Break RLS mutual recursion between events and event_participations

create or replace function private.user_participates_in_event(p_event_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.event_participations ep
    where ep.event_id = p_event_id
      and ep.user_id = (select auth.uid())
  );
$$;

revoke all on function private.user_participates_in_event(uuid) from public, anon;
grant execute on function private.user_participates_in_event(uuid) to authenticated;

drop policy if exists "events_auth_read" on public.events;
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
    or (select private.user_participates_in_event(id))
  );
