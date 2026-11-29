-- =====================================================================
-- Rumbo · Security
-- Helper functions, column protection, privileges (GRANT) and RLS
-- policies. See the spec, section 9.2.
-- =====================================================================

grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------
-- Helper functions for policies (SECURITY DEFINER to avoid recursing
-- into RLS; unexposed schema; empty search_path)
-- ---------------------------------------------------------------------
create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

create function private.my_driver_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select d.id from public.drivers d where d.user_id = (select auth.uid());
$$;

-- Same as my_driver_id(), but null when suspended: a suspended driver writes nothing.
create function private.my_editable_driver_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select d.id from public.drivers d
  where d.user_id = (select auth.uid()) and d.status <> 'suspended';
$$;

grant execute on function private.is_admin() to authenticated;
grant execute on function private.my_driver_id() to authenticated;
grant execute on function private.my_editable_driver_id() to authenticated;

-- ---------------------------------------------------------------------
-- Protection of the admin-managed columns of drivers.
-- The admin and the drivers share the "authenticated" role, so column
-- privileges are not enough: this trigger takes care of it.
-- ---------------------------------------------------------------------
create function private.protect_driver_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Migrations, seed and SECURITY DEFINER functions are not restricted.
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;

  if (select private.is_admin()) then
    return new;
  end if;

  if tg_op = 'INSERT' then
    -- Self signup: always pending, hidden and owned by whoever signs up.
    new.user_id := (select auth.uid());
    new.status := 'pending';
    new.visible := false;
    new.source := 'signup';
    new.consented_at := now();
    return new;
  end if;

  if new.status is distinct from old.status
     or new.visible is distinct from old.visible
     or new.town_id is distinct from old.town_id
     or new.user_id is distinct from old.user_id
     or new.source is distinct from old.source
     or new.slug is distinct from old.slug
     or new.consented_at is distinct from old.consented_at then
    raise exception 'Cannot modify admin-managed driver fields'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger drivers_protect_columns
  before insert or update on public.drivers
  for each row execute function private.protect_driver_columns();

-- ---------------------------------------------------------------------
-- Privileges (new tables are not exposed to the Data API on their own)
-- ---------------------------------------------------------------------
grant select on
  public.towns,
  public.services,
  public.driver_services,
  public.duty_shifts,
  public.destinations,
  public.fares,
  public.shared_rides,
  public.availabilities
to anon, authenticated;

-- anon only sees the public columns of drivers.
grant select (
  id, town_id, slug, name, photo_path, phone, whatsapp, bio,
  vehicle_make, vehicle_model, vehicle_color, vehicle_seats,
  status, visible, created_at, updated_at
) on public.drivers to anon;
grant select on public.drivers to authenticated;

-- Writes: the table privilege belongs to authenticated; policies decide who.
grant insert, update, delete on
  public.towns,
  public.services,
  public.drivers,
  public.driver_services,
  public.duty_shifts,
  public.destinations,
  public.fares,
  public.shared_rides,
  public.availabilities
to authenticated;

-- profiles: read only (the role is changed through SQL only).
grant select on public.profiles to authenticated;

-- invitations: admin only (by policy).
grant select, insert, update, delete on public.invitations to authenticated;

-- claim_attempts: no privileges. Only claim_invitation() uses it.

-- ---------------------------------------------------------------------
-- Policies: town catalogs (public read, the admin writes)
-- ---------------------------------------------------------------------
create policy "towns: public read" on public.towns
  for select to anon, authenticated using (true);
create policy "towns: admin manages" on public.towns
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "services: public read" on public.services
  for select to anon, authenticated using (true);
create policy "services: admin manages" on public.services
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "destinations: public read" on public.destinations
  for select to anon, authenticated using (true);
create policy "destinations: admin manages" on public.destinations
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "duty_shifts: public read" on public.duty_shifts
  for select to anon, authenticated using (true);
create policy "duty_shifts: admin manages" on public.duty_shifts
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- ---------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------
create policy "profiles: users read their own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles: admin reads all" on public.profiles
  for select to authenticated using ((select private.is_admin()));

-- ---------------------------------------------------------------------
-- drivers
-- ---------------------------------------------------------------------
create policy "drivers: public read of active visible" on public.drivers
  for select to anon, authenticated using (status = 'active' and visible);
create policy "drivers: each driver reads their own" on public.drivers
  for select to authenticated using (user_id = (select auth.uid()));
create policy "drivers: self signup" on public.drivers
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "drivers: self edit" on public.drivers
  for update to authenticated
  using (id = (select private.my_editable_driver_id()))
  with check (id = (select private.my_editable_driver_id()));
create policy "drivers: admin manages" on public.drivers
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- ---------------------------------------------------------------------
-- driver_services
-- ---------------------------------------------------------------------
create policy "driver_services: public read" on public.driver_services
  for select to anon, authenticated using (
    exists (select 1 from public.drivers d
            where d.id = driver_id and d.status = 'active' and d.visible)
  );
create policy "driver_services: driver reads their own" on public.driver_services
  for select to authenticated using (driver_id = (select private.my_driver_id()));
create policy "driver_services: driver manages their own" on public.driver_services
  for all to authenticated
  using (driver_id = (select private.my_editable_driver_id()))
  with check (driver_id = (select private.my_editable_driver_id()));
create policy "driver_services: admin manages" on public.driver_services
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- ---------------------------------------------------------------------
-- fares
-- ---------------------------------------------------------------------
create policy "fares: public read" on public.fares
  for select to anon, authenticated using (
    driver_id is null
    or exists (select 1 from public.drivers d
               where d.id = driver_id and d.status = 'active' and d.visible)
  );
create policy "fares: driver reads their own" on public.fares
  for select to authenticated using (driver_id = (select private.my_driver_id()));
create policy "fares: driver manages their own" on public.fares
  for all to authenticated
  using (driver_id = (select private.my_editable_driver_id()))
  with check (driver_id = (select private.my_editable_driver_id()));
create policy "fares: admin manages" on public.fares
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- ---------------------------------------------------------------------
-- shared_rides
-- ---------------------------------------------------------------------
create policy "shared_rides: public read" on public.shared_rides
  for select to anon, authenticated using (
    status = 'published'
    and departs_at > now()
    and exists (select 1 from public.drivers d
                where d.id = driver_id and d.status = 'active' and d.visible)
  );
create policy "shared_rides: driver reads their own" on public.shared_rides
  for select to authenticated using (driver_id = (select private.my_driver_id()));
create policy "shared_rides: driver manages their own" on public.shared_rides
  for all to authenticated
  using (driver_id = (select private.my_editable_driver_id()))
  with check (driver_id = (select private.my_editable_driver_id()));
create policy "shared_rides: admin manages" on public.shared_rides
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- ---------------------------------------------------------------------
-- availabilities
-- ---------------------------------------------------------------------
create policy "availabilities: public read" on public.availabilities
  for select to anon, authenticated using (
    exists (select 1 from public.drivers d
            where d.id = driver_id and d.status = 'active' and d.visible)
  );
create policy "availabilities: driver reads their own" on public.availabilities
  for select to authenticated using (driver_id = (select private.my_driver_id()));
create policy "availabilities: driver manages their own" on public.availabilities
  for all to authenticated
  using (driver_id = (select private.my_editable_driver_id()))
  with check (driver_id = (select private.my_editable_driver_id()));
create policy "availabilities: admin manages" on public.availabilities
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- ---------------------------------------------------------------------
-- invitations (admin only; claiming goes through a function)
-- ---------------------------------------------------------------------
create policy "invitations: admin manages" on public.invitations
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- claim_attempts: RLS enabled and no policies (closed).

-- ---------------------------------------------------------------------
-- Realtime: only availabilities (its rows hold no private data)
-- ---------------------------------------------------------------------
alter publication supabase_realtime add table public.availabilities;
