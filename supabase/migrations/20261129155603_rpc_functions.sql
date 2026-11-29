-- =====================================================================
-- Rumbo · RPC functions
-- These are intentional endpoints: each one declares its GRANT EXECUTE.
-- (The default revoke from PUBLIC is in the base_schema migration.)
-- =====================================================================

-- ---------------------------------------------------------------------
-- Public duty shifts: name and phone of the driver on duty even when
-- their profile is not visible (that information is already published
-- officially). Spec 8.5.
-- ---------------------------------------------------------------------
create function public.public_duty_shifts(p_town_slug text, p_from date, p_to date)
returns table (
  date date,
  period public.shift_period,
  driver_id uuid,
  name text,
  phone text,
  whatsapp text,
  slug text,
  photo_path text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if p_to < p_from or p_to - p_from > 62 then
    raise exception 'Invalid date range (62 days max)' using errcode = '22023';
  end if;

  return query
    select s.date,
           s.period,
           d.id,
           d.name,
           d.phone,
           d.whatsapp,
           case when d.status = 'active' and d.visible then d.slug end,
           case when d.status = 'active' and d.visible then d.photo_path end
      from public.duty_shifts s
      join public.towns t on t.id = s.town_id
      join public.drivers d on d.id = s.driver_id
     where t.slug = p_town_slug
       and s.date between p_from and p_to
       and d.status <> 'suspended'
     order by s.date, s.period;
end;
$$;

revoke execute on function public.public_duty_shifts(text, date, date) from public;
grant execute on function public.public_duty_shifts(text, date, date) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Create an invitation (admin only). Returns the token ONLY once;
-- the database keeps only its hash. Spec 9.3.
-- ---------------------------------------------------------------------
create function public.create_invitation(p_driver_id uuid)
returns text
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_token text;
begin
  if not (select private.is_admin()) then
    raise exception 'Only an admin can create invitations' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.drivers d
    where d.id = p_driver_id and d.user_id is null
  ) then
    raise exception 'Driver not found or already has an account' using errcode = 'P0002';
  end if;

  -- A new invitation invalidates the previous unused ones.
  delete from public.invitations
   where driver_id = p_driver_id and used_at is null;

  -- 32 random bytes in base64url without padding (43 characters).
  v_token := translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/=', '-_');

  insert into public.invitations (driver_id, token_hash, expires_at, created_by)
  values (
    p_driver_id,
    encode(extensions.digest(v_token, 'sha256'), 'hex'),
    now() + interval '7 days',
    (select auth.uid())
  );

  return v_token;
end;
$$;

revoke execute on function public.create_invitation(uuid) from public;
grant execute on function public.create_invitation(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Invitation preview (the claim page asks "are you {name}?")
-- ---------------------------------------------------------------------
create function public.preview_invitation(p_token text)
returns table (driver_id uuid, name text, photo_path text, town text)
language sql
stable
security definer
set search_path = ''
as $$
  select d.id, d.name, d.photo_path, t.name
    from public.invitations i
    join public.drivers d on d.id = i.driver_id
    join public.towns t on t.id = d.town_id
   where i.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
     and i.used_at is null
     and i.expires_at > now()
     and d.user_id is null
     and d.status <> 'suspended';
$$;

revoke execute on function public.preview_invitation(text) from public;
grant execute on function public.preview_invitation(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Claim an invitation. If the token is not valid it returns null (it does
-- not raise) so that the failed attempt is recorded. Spec 9.3.
-- ---------------------------------------------------------------------
create function public.claim_invitation(p_token text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_invitation public.invitations%rowtype;
  v_failed int;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select count(*) into v_failed
    from public.claim_attempts
   where user_id = v_uid
     and not succeeded
     and created_at > now() - interval '1 hour';

  if v_failed >= 10 then
    raise exception 'Too many claim attempts, try again later' using errcode = '54000';
  end if;

  select i.* into v_invitation
    from public.invitations i
    join public.drivers d on d.id = i.driver_id
   where i.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
     and i.used_at is null
     and i.expires_at > now()
     and d.user_id is null
     and d.status <> 'suspended'
     for update of i;

  if not found or exists (select 1 from public.drivers where user_id = v_uid) then
    insert into public.claim_attempts (user_id, succeeded) values (v_uid, false);
    return null;
  end if;

  update public.drivers
     set user_id = v_uid,
         visible = true,
         consented_at = now()
   where id = v_invitation.driver_id;

  update public.invitations set used_at = now() where id = v_invitation.id;

  insert into public.claim_attempts (user_id, succeeded) values (v_uid, true);

  return v_invitation.driver_id;
end;
$$;

revoke execute on function public.claim_invitation(text) from public;
grant execute on function public.claim_invitation(text) to authenticated;
