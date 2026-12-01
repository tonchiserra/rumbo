begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

truncate public.towns, public.services, public.claim_attempts, public.bus_companies cascade;

insert into auth.users (id, email) values ('30000000-0000-4000-8000-00000000000a', 'ana@prueba.local');

insert into public.towns (id, slug, name, province) values
  ('10000000-0000-4000-8000-000000000001', 'pueblo-prueba', 'Pueblo Prueba', 'Santa Fe');

-- Loaded as the table owner, the way the admin does it with SQL.
insert into public.bus_companies (id, name, cash_only) values
  ('40000000-0000-4000-8000-000000000001', 'Expreso Prueba', true);
insert into public.bus_companies (name) values ('Otra Empresa');
insert into public.bus_fares (company_id, town_id, destination_locality, price, updated_on) values
  ('40000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Rosario', 13800, '2026-11-05');

select ok((select relrowsecurity from pg_class where oid = 'public.bus_fares'::regclass), 'bus_fares has RLS enabled');
select is(
  (select cash_only from public.bus_companies where name = 'Expreso Prueba'), true, 'a company can take cash only');
select is(
  (select cash_only from public.bus_companies where name = 'Otra Empresa'), false, 'companies take any payment unless they say otherwise');
select throws_ok(
  $$insert into public.bus_fares (company_id, town_id, destination_locality, price, updated_on)
    values ('40000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Rosario', 15000, '2026-12-01')$$,
  '23505', null, 'one price per company, town and destination');
select throws_ok(
  $$insert into public.bus_fares (company_id, town_id, destination_locality, price, updated_on)
    values ('40000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Larguía', 0, '2026-11-05')$$,
  '23514', null, 'a price is at least 1 peso');

set local role anon;
select is(
  (select price from public.bus_fares where destination_locality = 'Rosario'), 13800, 'anyone reads the fares');
select is(
  (select cash_only from public.bus_companies where name = 'Expreso Prueba'), true, 'anyone reads that a company takes cash only');
select throws_ok(
  $$insert into public.bus_fares (company_id, town_id, destination_locality, price, updated_on)
    values ('40000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Clason', 5500, '2026-11-05')$$,
  '42501', null, 'anon cannot load fares');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
select throws_ok(
  $$update public.bus_fares set price = 1$$,
  '42501', null, 'a signed-in user cannot change fares');
reset role;

select * from finish();
rollback;
