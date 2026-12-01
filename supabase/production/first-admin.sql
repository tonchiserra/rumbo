-- =====================================================================
-- Rumbo · First admin of the PRODUCTION project (spec 2 and 7: the role
-- is only changed through SQL).
-- 1. Create your account on the production site (/crear-cuenta) and
--    confirm the email, so your user exists.
-- 2. Run this in the SQL editor of rumbo-produccion.
-- It refuses unless exactly one user exists, so it can only promote the
-- first person who signed up. If someone else signed up first, promote
-- by id instead: update public.profiles set role = 'admin' where id = '<id from auth.users>';
-- =====================================================================

do $$
declare
  v_users int;
begin
  select count(*) into v_users from auth.users;
  if v_users <> 1 then
    raise exception 'Expected exactly 1 user in auth.users, found %', v_users;
  end if;
  update public.profiles set role = 'admin' where id = (select id from auth.users);
  if not found then
    raise exception 'The user has no profile (the on_auth_user_created trigger did not run)';
  end if;
end $$;

select u.email, p.role from public.profiles p join auth.users u on u.id = p.id;
