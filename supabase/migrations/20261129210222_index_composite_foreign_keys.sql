-- =====================================================================
-- Rumbo · Indexes for the composite foreign keys
-- duty_shifts, fares, shared_rides and availabilities reference
-- drivers (id, town_id), and fares also references destinations
-- (id, town_id). Postgres does not index foreign keys, so deleting a
-- driver or a destination scanned the child table. Found by the
-- performance advisor (unindexed_foreign_keys); pinned by pgTAP test 11
-- (11_foreign_key_indexes_test.sql), which keeps every foreign key in
-- public covered.
-- availabilities already has its primary key on driver_id; its index is
-- added anyway so the rule has no exceptions (one row per driver).
-- The single-column driver indexes of fares and shared_rides are a
-- prefix of the new ones, so they are dropped. duty_shifts_driver_idx
-- (driver_id, date) is not a prefix of the new one and is left as is.
-- Plain CREATE INDEX: the tables are small and the lock is brief.
-- =====================================================================

create index availabilities_driver_town_idx on public.availabilities (driver_id, town_id);
create index duty_shifts_driver_town_idx on public.duty_shifts (driver_id, town_id);
create index fares_destination_town_idx on public.fares (destination_id, town_id);
create index fares_driver_town_idx on public.fares (driver_id, town_id);
create index shared_rides_driver_town_idx on public.shared_rides (driver_id, town_id);

drop index public.fares_driver_idx;
drop index public.shared_rides_driver_idx;
