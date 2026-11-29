-- =====================================================================
-- Rumbo · Availabilities realtime
-- Without REPLICA IDENTITY FULL, a DELETE only carries the primary key and
-- the Realtime filter "town_id=eq.<uuid>" drops it: a driver who turns off
-- their availability would keep showing until the page is reloaded.
-- The table holds no private data (driver_id, town_id, available_until,
-- updated_at). Realtime does not apply RLS to DELETEs, so those events
-- also arrive for hidden drivers: the client ignores them because they
-- are not in its list.
-- =====================================================================

alter table public.availabilities replica identity full;
