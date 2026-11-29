-- =====================================================================
-- Rumbo · Reset the privileges of the API roles
--
-- Hosted Supabase projects ship default privileges that give anon and
-- authenticated SELECT, INSERT, UPDATE and DELETE on every new table in
-- public, and EXECUTE on every new function. The local stack these
-- migrations were first verified on did not. RLS still filters rows, but
-- our explicit grants are part of the security model:
--   - anon only reads the public columns of drivers (never user_id);
--   - profiles are read-only; invitations and claim_attempts are closed;
--   - claim_invitation() and create_invitation() are not callable by anon.
-- This migration stops the default grants for future objects and resets
-- the current ones to exactly the intended set (same as the "security"
-- and "rpc_functions" migrations).
-- =====================================================================

-- 1. Future objects created by postgres in public get nothing by default.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;

alter default privileges for role postgres in schema public
  revoke all on functions from anon, authenticated;

alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;

-- 2. Tables: drop everything the defaults granted, then grant the intended set.
revoke all on all tables in schema public from anon, authenticated;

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

-- 3. Functions in public: drop the default EXECUTE, then grant the intended set.
revoke execute on all functions in schema public from anon, authenticated;

grant execute on function public.public_duty_shifts(text, date, date) to anon, authenticated;
grant execute on function public.preview_invitation(text) to anon, authenticated;
grant execute on function public.create_invitation(uuid) to authenticated;
grant execute on function public.claim_invitation(text) to authenticated;
