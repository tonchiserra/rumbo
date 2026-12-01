-- =====================================================================
-- Rumbo · Duty shifts of December 2026 in Totoras (PRODUCTION)
--
-- At the owner's request, December repeats November day by day (December N = November N, for
-- 1 to 30). December 31 has no November match: it repeats November 1, as if the cycle went on.
-- Needs 2026-11-30-guardias-noviembre.sql loaded first.
--
-- One DO block, so it is atomic. Running it again sets the same drivers.
-- Applied with: pnpm exec supabase db query --remote=<SUPABASE_PROD_REF> -f <this file> --yes
-- =====================================================================

do $$
declare
  v_town uuid := (select id from public.towns where slug = 'totoras');
begin
  if v_town is null then
    raise exception 'The town totoras does not exist: run supabase/production/bootstrap.sql first';
  end if;
  if (select count(*) from public.duty_shifts
       where town_id = v_town and date between '2026-11-01' and '2026-11-30') <> 60 then
    raise exception 'November 2026 is not fully loaded: run 2026-11-30-guardias-noviembre.sql first';
  end if;

  insert into public.duty_shifts (town_id, date, period, driver_id)
  select v_town, make_date(2026, 12, day), s.period, s.driver_id
    from generate_series(1, 31) as day
    join public.duty_shifts s
      on s.town_id = v_town
     and s.date = make_date(2026, 11, case when day = 31 then 1 else day end)
  on conflict (town_id, date, period) do update set driver_id = excluded.driver_id;

  if (select count(*) from public.duty_shifts
       where town_id = v_town and date between '2026-12-01' and '2026-12-31') <> 62 then
    raise exception 'Expected 62 duty shifts in December 2026';
  end if;
end $$;

-- What is loaded now.
select (select count(*) from public.duty_shifts s join public.towns t on t.id = s.town_id
         where t.slug = 'totoras' and s.date between '2026-12-01' and '2026-12-31')::int as december_shifts;
