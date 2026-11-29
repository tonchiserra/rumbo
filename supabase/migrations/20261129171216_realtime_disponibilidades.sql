-- =====================================================================
-- transporte · Realtime de disponibilidades
-- Sin REPLICA IDENTITY FULL, el DELETE solo trae la clave primaria y el
-- filtro "localidad_id=eq.<uuid>" de Realtime lo descarta: quien apaga su
-- disponibilidad seguiría figurando hasta recargar la página.
-- La tabla no tiene datos privados (conductor_id, localidad_id, hasta,
-- updated_at). Realtime no aplica RLS a los DELETE, así que esos eventos
-- también llegan por conductores ocultos: el cliente los ignora porque no
-- están en su lista.
-- =====================================================================

alter table public.disponibilidades replica identity full;
