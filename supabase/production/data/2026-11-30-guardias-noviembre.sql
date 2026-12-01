-- =====================================================================
-- Rumbo · Duty shifts of November 2026 in Totoras (PRODUCTION)
--
-- Source: Instagram @totorasparatodos, "Guardias de Remises de Noviembre" (2026-11-02): day shift
-- 06 to 22 h, night shift 22 to 06 h (the town's default shift times).
--
-- Loaded at the admin's request (spec 8.5): the drivers are created like the admin panel does it,
-- active and HIDDEN (visible = false, no consent), so their profile is not published. The duty
-- shift calendar still shows each one's name and phone, because that schedule is already
-- published officially. A driver becomes visible when they claim an invitation or the admin
-- records their consent. Phones are stored as mobiles (+549…), so WhatsApp works.
--
-- One DO block, so it is atomic. Running it again keeps existing drivers (a later edit is not
-- overwritten) and sets each shift of the month to the published driver.
-- Applied with: pnpm exec supabase db query --remote=<SUPABASE_PROD_REF> -f <this file> --yes
-- =====================================================================

do $$
declare
  v_town uuid := (select id from public.towns where slug = 'totoras');
begin
  if v_town is null then
    raise exception 'The town totoras does not exist: run supabase/production/bootstrap.sql first';
  end if;

  insert into public.drivers (town_id, slug, name, phone, status, visible, source)
  select v_town, driver.slug, driver.name, driver.phone, 'active', false, 'admin'
    from (values
      ('diego-scattolini', 'Diego Scattolini', '+5493476656875'),
      ('emma-salvi', 'Emma Salvi', '+5493476600144'),
      ('omar-bernardi', 'Omar Bernardi', '+5493476695050'),
      ('claudia-cordoba', 'Claudia Córdoba', '+5493476609452'),
      ('miguel-baracat', 'Miguel Baracat', '+5493476547403'),
      ('fabio-diamante', 'Fabio Diamante', '+5493416677071'),
      ('nadia-veron', 'Nadia Verón', '+5493476619574'),
      ('cristian-baracat', 'Cristian Baracat', '+5493476659651'),
      ('miguel-criolani', 'Miguel Criolani', '+5493476624505'),
      ('hugo-galindo', 'Hugo Galindo', '+5493476670067'),
      ('osvaldo-carrara', 'Osvaldo Carrara', '+5493476618387'),
      ('mariano-vidal', 'Mariano Vidal', '+5493476591606'),
      ('alberto-gomez', 'Alberto Gómez', '+5493476590671'),
      ('monica-almiron', 'Mónica Almirón', '+5493476653420')
    ) as driver (slug, name, phone)
  on conflict (town_id, slug) do nothing;

  -- (day of November, day driver, night driver)
  insert into public.duty_shifts (town_id, date, period, driver_id)
  select v_town, make_date(2026, 11, shift.day), shift.period::public.shift_period, d.id
    from (values
      (1, 'diego-scattolini', 'emma-salvi'),
      (2, 'omar-bernardi', 'diego-scattolini'),
      (3, 'claudia-cordoba', 'miguel-baracat'),
      (4, 'fabio-diamante', 'nadia-veron'),
      (5, 'cristian-baracat', 'miguel-criolani'),
      (6, 'hugo-galindo', 'osvaldo-carrara'),
      (7, 'mariano-vidal', 'alberto-gomez'),
      (8, 'diego-scattolini', 'monica-almiron'),
      (9, 'omar-bernardi', 'emma-salvi'),
      (10, 'claudia-cordoba', 'diego-scattolini'),
      (11, 'fabio-diamante', 'miguel-baracat'),
      (12, 'cristian-baracat', 'nadia-veron'),
      (13, 'miguel-criolani', 'osvaldo-carrara'),
      (14, 'hugo-galindo', 'alberto-gomez'),
      (15, 'mariano-vidal', 'monica-almiron'),
      (16, 'diego-scattolini', 'emma-salvi'),
      (17, 'omar-bernardi', 'diego-scattolini'),
      (18, 'claudia-cordoba', 'miguel-baracat'),
      (19, 'fabio-diamante', 'nadia-veron'),
      (20, 'miguel-criolani', 'cristian-baracat'),
      (21, 'hugo-galindo', 'osvaldo-carrara'),
      (22, 'mariano-vidal', 'alberto-gomez'),
      (23, 'diego-scattolini', 'monica-almiron'),
      (24, 'omar-bernardi', 'emma-salvi'),
      (25, 'claudia-cordoba', 'diego-scattolini'),
      (26, 'fabio-diamante', 'miguel-baracat'),
      (27, 'nadia-veron', 'cristian-baracat'),
      (28, 'miguel-criolani', 'osvaldo-carrara'),
      (29, 'hugo-galindo', 'alberto-gomez'),
      (30, 'mariano-vidal', 'monica-almiron')
    ) as day_and_night (day, day_driver, night_driver)
   cross join lateral (values ('day', day_and_night.day, day_and_night.day_driver), ('night', day_and_night.day, day_and_night.night_driver))
     as shift (period, day, slug)
    join public.drivers d on d.town_id = v_town and d.slug = shift.slug
  on conflict (town_id, date, period) do update set driver_id = excluded.driver_id;

  if (select count(*) from public.duty_shifts
       where town_id = v_town and date between '2026-11-01' and '2026-11-30') <> 60 then
    raise exception 'Expected 60 duty shifts in November 2026';
  end if;
end $$;

-- What is loaded now.
select (select count(*) from public.drivers d join public.towns t on t.id = d.town_id
         where t.slug = 'totoras' and d.source = 'admin' and not d.visible)::int as hidden_drivers,
       (select count(*) from public.duty_shifts s join public.towns t on t.id = s.town_id
         where t.slug = 'totoras' and s.date between '2026-11-01' and '2026-11-30')::int as november_shifts;
