begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

truncate public.towns, public.services, public.claim_attempts cascade;

insert into auth.users (id, email) values
  ('30000000-0000-4000-8000-000000000001', 'uno@prueba.local'),
  ('30000000-0000-4000-8000-000000000002', 'dos@prueba.local'),
  ('30000000-0000-4000-8000-00000000000f', 'admin@prueba.local');

update public.profiles set role = 'admin' where id = '30000000-0000-4000-8000-00000000000f';

insert into public.towns (id, slug, name, province) values
  ('10000000-0000-4000-8000-000000000001', 'pueblo-prueba', 'Pueblo Prueba', 'Santa Fe');

insert into public.drivers (id, town_id, slug, name, phone, status, visible, source) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'xavier', 'Xavier Invitado', '+5493476000001', 'active', false, 'admin'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'yanina', 'Yanina Invitada', '+5493476000002', 'active', false, 'admin');

-- A regular user cannot create invitations
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select throws_ok($$select public.create_invitation('20000000-0000-4000-8000-000000000001')$$,
  '42501', null, 'only an admin creates invitations');

-- The admin creates Xavier's invitation
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000f","role":"authenticated"}', true);
select lives_ok($$select set_config('test.token_x', public.create_invitation('20000000-0000-4000-8000-000000000001'), true)$$,
  'the admin creates an invitation');
select is((select count(*)::int from public.invitations where driver_id = '20000000-0000-4000-8000-000000000001'), 1,
  'there is one invitation for Xavier');
select isnt((select token_hash from public.invitations where driver_id = '20000000-0000-4000-8000-000000000001'),
  current_setting('test.token_x'), 'the hash is stored, not the token');
select is(length(current_setting('test.token_x')), 43, 'the token is 32 bytes in base64url without padding');

-- Anonymous preview
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select results_eq($$select name from public.preview_invitation(current_setting('test.token_x'))$$,
  array['Xavier Invitado'], 'the preview shows the name');
select is((select count(*)::int from public.preview_invitation('fake-token')), 0, 'a fake token shows nothing');
select throws_ok($$select public.claim_invitation(current_setting('test.token_x'))$$,
  '42501', null, 'anon cannot claim');

-- User one claims the profile
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select is(public.claim_invitation(current_setting('test.token_x')), '20000000-0000-4000-8000-000000000001'::uuid,
  'the user claims their profile');

reset role;
select results_eq(
  $$select user_id::text || '/' || visible::text || '/' || (consented_at is not null)::text
      from public.drivers where id = '20000000-0000-4000-8000-000000000001'$$,
  array['30000000-0000-4000-8000-000000000001/true/true'],
  'the profile is assigned, visible and with consent');
select ok((select used_at is not null from public.invitations where driver_id = '20000000-0000-4000-8000-000000000001'),
  'the invitation is marked as used');

-- User two tries to reuse the link
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select is(public.claim_invitation(current_setting('test.token_x')), null::uuid, 'a used link does not work again');

reset role;
select is((select count(*)::int from public.claim_attempts
            where user_id = '30000000-0000-4000-8000-000000000002' and not succeeded), 1,
  'the failed attempt is recorded');

-- An already claimed profile cannot be invited
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000f","role":"authenticated"}', true);
select throws_ok($$select public.create_invitation('20000000-0000-4000-8000-000000000001')$$,
  'P0002', null, 'an already claimed profile is not invited');

-- Creating a new invitation invalidates the previous one
select lives_ok($$select set_config('test.token_y1', public.create_invitation('20000000-0000-4000-8000-000000000002'), true)$$,
  'first invitation for Yanina');
select lives_ok($$select set_config('test.token_y2', public.create_invitation('20000000-0000-4000-8000-000000000002'), true)$$,
  'second invitation for Yanina');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*)::int from public.preview_invitation(current_setting('test.token_y1'))), 0,
  'the previous invitation is invalidated');
select is((select count(*)::int from public.preview_invitation(current_setting('test.token_y2'))), 1,
  'the new invitation is valid');

-- Expiration
reset role;
update public.invitations set expires_at = now() - interval '1 minute'
 where driver_id = '20000000-0000-4000-8000-000000000002';
set local role anon;
select is((select count(*)::int from public.preview_invitation(current_setting('test.token_y2'))), 0,
  'an expired invitation is not valid');

-- Attempt limit
reset role;
insert into public.claim_attempts (user_id, succeeded)
select '30000000-0000-4000-8000-000000000002', false from generate_series(1, 10);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select throws_ok($$select public.claim_invitation('any-token')$$,
  '54000', null, 'too many attempts block the claim');

select * from finish();
rollback;
