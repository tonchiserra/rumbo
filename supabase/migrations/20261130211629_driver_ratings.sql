-- =====================================================================
-- Rumbo · Driver ratings, read side only
--
-- Passengers will rate drivers from 1 to 5 stars in stage 2 (spec 3), with
-- passenger accounts and the rating flow in their own spec. This migration
-- only adds the table and its public read, so the directory can show the
-- stars: nobody can write a rating through the API yet (no write grants and
-- no write policies). Until stage 2, rows exist only in development, loaded
-- by the fake seed; production has the table and no rows, so it shows no stars.
--
-- The directory reads one summary per driver (average and count) through
-- driver_rating_summaries(), a SECURITY INVOKER function: RLS decides which
-- rows count, and only ratings of active, visible drivers are readable.
-- =====================================================================

create table public.driver_ratings (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.drivers (id) on delete cascade,
  score smallint not null,
  created_at timestamptz not null default now(),
  constraint driver_ratings_score_range check (score between 1 and 5)
);

comment on table public.driver_ratings is
  'One passenger rating of a driver, 1 to 5 stars. Read-only for the API until stage 2 (passenger accounts).';

create index driver_ratings_driver_idx on public.driver_ratings (driver_id);

alter table public.driver_ratings enable row level security;

create policy "driver_ratings: public read of active visible drivers" on public.driver_ratings
  for select to anon, authenticated using (
    exists (select 1 from public.drivers d
            where d.id = driver_id and d.status = 'active' and d.visible)
  );

-- Only the columns the summary needs. Stage 2 adds the author and its own grants.
grant select (driver_id, score) on public.driver_ratings to anon, authenticated;

-- ---------------------------------------------------------------------
-- Average (one decimal) and number of ratings per driver of a town.
-- Drivers without ratings are not returned.
-- ---------------------------------------------------------------------
create function public.driver_rating_summaries(p_town_id uuid)
returns table (driver_id uuid, average_score numeric, rating_count integer)
language sql
stable
security invoker
set search_path = ''
as $$
  select r.driver_id, round(avg(r.score), 1), count(*)::integer
    from public.driver_ratings r
    join public.drivers d on d.id = r.driver_id
   where d.town_id = p_town_id
   group by r.driver_id;
$$;

revoke execute on function public.driver_rating_summaries(uuid) from public;
grant execute on function public.driver_rating_summaries(uuid) to anon, authenticated;
