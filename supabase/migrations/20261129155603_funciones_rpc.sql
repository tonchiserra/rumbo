-- =====================================================================
-- transporte · Funciones RPC
-- Son endpoints intencionales: cada una declara sus GRANT EXECUTE.
-- (La revocación por defecto a PUBLIC está en la migración esquema_base.)
-- =====================================================================

-- ---------------------------------------------------------------------
-- Guardias públicas: nombre y teléfono del conductor de turno aunque su
-- perfil no sea visible (esa información ya se publica oficialmente).
-- Spec 8.5.
-- ---------------------------------------------------------------------
create function public.turnos_publicos(p_localidad_slug text, p_desde date, p_hasta date)
returns table (
  fecha date,
  franja public.franja_turno,
  conductor_id uuid,
  nombre text,
  telefono text,
  whatsapp text,
  slug text,
  foto_path text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if p_hasta < p_desde or p_hasta - p_desde > 62 then
    raise exception 'Rango de fechas inválido (máximo 62 días)' using errcode = '22023';
  end if;

  return query
    select t.fecha,
           t.franja,
           c.id,
           c.nombre,
           c.telefono,
           c.whatsapp,
           case when c.estado = 'activo' and c.visible then c.slug end,
           case when c.estado = 'activo' and c.visible then c.foto_path end
      from public.turnos_guardia t
      join public.localidades l on l.id = t.localidad_id
      join public.conductores c on c.id = t.conductor_id
     where l.slug = p_localidad_slug
       and t.fecha between p_desde and p_hasta
       and c.estado <> 'suspendido'
     order by t.fecha, t.franja;
end;
$$;

revoke execute on function public.turnos_publicos(text, date, date) from public;
grant execute on function public.turnos_publicos(text, date, date) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Crear invitación (solo admin). Devuelve el token UNA sola vez;
-- en la base queda solo su hash. Spec 9.3.
-- ---------------------------------------------------------------------
create function public.crear_invitacion(p_conductor_id uuid)
returns text
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_token text;
begin
  if not (select private.es_admin()) then
    raise exception 'Solo un admin puede crear invitaciones' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.conductores c
    where c.id = p_conductor_id and c.user_id is null
  ) then
    raise exception 'El conductor no existe o ya tiene cuenta' using errcode = 'P0002';
  end if;

  -- Una invitación nueva invalida las anteriores sin usar.
  delete from public.invitaciones
   where conductor_id = p_conductor_id and usado_at is null;

  -- 32 bytes aleatorios en base64url sin padding (43 caracteres).
  v_token := translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/=', '-_');

  insert into public.invitaciones (conductor_id, token_hash, expira_at, creado_por)
  values (
    p_conductor_id,
    encode(extensions.digest(v_token, 'sha256'), 'hex'),
    now() + interval '7 days',
    (select auth.uid())
  );

  return v_token;
end;
$$;

revoke execute on function public.crear_invitacion(uuid) from public;
grant execute on function public.crear_invitacion(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Vista previa de una invitación ("¿Sos {nombre}?")
-- ---------------------------------------------------------------------
create function public.ver_invitacion(p_token text)
returns table (conductor_id uuid, nombre text, foto_path text, localidad text)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.nombre, c.foto_path, l.nombre
    from public.invitaciones i
    join public.conductores c on c.id = i.conductor_id
    join public.localidades l on l.id = c.localidad_id
   where i.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
     and i.usado_at is null
     and i.expira_at > now()
     and c.user_id is null
     and c.estado <> 'suspendido';
$$;

revoke execute on function public.ver_invitacion(text) from public;
grant execute on function public.ver_invitacion(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Reclamar invitación. Si el token no sirve devuelve null (no lanza
-- error) para que el intento fallido quede registrado. Spec 9.3.
-- ---------------------------------------------------------------------
create function public.reclamar_invitacion(p_token text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_invitacion public.invitaciones%rowtype;
  v_fallidos int;
begin
  if v_uid is null then
    raise exception 'Necesitás iniciar sesión' using errcode = '42501';
  end if;

  select count(*) into v_fallidos
    from public.intentos_reclamo
   where user_id = v_uid
     and not exitoso
     and creado_at > now() - interval '1 hour';

  if v_fallidos >= 10 then
    raise exception 'Demasiados intentos. Probá de nuevo en un rato.' using errcode = '54000';
  end if;

  select i.* into v_invitacion
    from public.invitaciones i
    join public.conductores c on c.id = i.conductor_id
   where i.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
     and i.usado_at is null
     and i.expira_at > now()
     and c.user_id is null
     and c.estado <> 'suspendido'
     for update of i;

  if not found or exists (select 1 from public.conductores where user_id = v_uid) then
    insert into public.intentos_reclamo (user_id, exitoso) values (v_uid, false);
    return null;
  end if;

  update public.conductores
     set user_id = v_uid,
         visible = true,
         consentimiento_at = now()
   where id = v_invitacion.conductor_id;

  update public.invitaciones set usado_at = now() where id = v_invitacion.id;

  insert into public.intentos_reclamo (user_id, exitoso) values (v_uid, true);

  return v_invitacion.conductor_id;
end;
$$;

revoke execute on function public.reclamar_invitacion(text) from public;
grant execute on function public.reclamar_invitacion(text) to authenticated;
