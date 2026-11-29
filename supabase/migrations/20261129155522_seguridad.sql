-- =====================================================================
-- transporte · Seguridad
-- Funciones auxiliares, protección de columnas, permisos (GRANT) y
-- políticas RLS. Ver spec, sección 9.2.
-- =====================================================================

grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------
-- Funciones auxiliares para políticas (SECURITY DEFINER para no
-- recursionar en RLS; esquema no expuesto; search_path vacío)
-- ---------------------------------------------------------------------
create function private.es_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.perfiles p
    where p.id = (select auth.uid()) and p.rol = 'admin'
  );
$$;

create function private.mi_conductor()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select c.id from public.conductores c where c.user_id = (select auth.uid());
$$;

-- Igual que mi_conductor(), pero null si está suspendido: un suspendido no escribe nada.
create function private.mi_conductor_editable()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select c.id from public.conductores c
  where c.user_id = (select auth.uid()) and c.estado <> 'suspendido';
$$;

grant execute on function private.es_admin() to authenticated;
grant execute on function private.mi_conductor() to authenticated;
grant execute on function private.mi_conductor_editable() to authenticated;

-- ---------------------------------------------------------------------
-- Protección de columnas administradas de conductores.
-- El admin y los conductores comparten el rol "authenticated", así que
-- los privilegios por columna no alcanzan: lo resuelve este trigger.
-- ---------------------------------------------------------------------
create function private.proteger_conductor()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Migraciones, seed y funciones SECURITY DEFINER no se restringen.
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;

  if (select private.es_admin()) then
    return new;
  end if;

  if tg_op = 'INSERT' then
    -- Autoregistro: siempre pendiente, oculto y a nombre de quien se registra.
    new.user_id := (select auth.uid());
    new.estado := 'pendiente';
    new.visible := false;
    new.origen := 'registro';
    new.consentimiento_at := now();
    return new;
  end if;

  if new.estado is distinct from old.estado
     or new.visible is distinct from old.visible
     or new.localidad_id is distinct from old.localidad_id
     or new.user_id is distinct from old.user_id
     or new.origen is distinct from old.origen
     or new.slug is distinct from old.slug
     or new.consentimiento_at is distinct from old.consentimiento_at then
    raise exception 'No podés modificar campos administrados del perfil'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger conductores_proteger
  before insert or update on public.conductores
  for each row execute function private.proteger_conductor();

-- ---------------------------------------------------------------------
-- Permisos (las tablas nuevas no se exponen solas a la Data API)
-- ---------------------------------------------------------------------
grant select on
  public.localidades,
  public.servicios,
  public.conductor_servicios,
  public.turnos_guardia,
  public.destinos,
  public.tarifas,
  public.viajes_compartidos,
  public.disponibilidades
to anon, authenticated;

-- anon solo ve las columnas públicas de conductores.
grant select (
  id, localidad_id, slug, nombre, foto_path, telefono, whatsapp, bio,
  vehiculo_marca, vehiculo_modelo, vehiculo_color, vehiculo_lugares,
  estado, visible, created_at, updated_at
) on public.conductores to anon;
grant select on public.conductores to authenticated;

-- Escritura: el permiso de tabla es de authenticated; las políticas deciden quién.
grant insert, update, delete on
  public.localidades,
  public.servicios,
  public.conductores,
  public.conductor_servicios,
  public.turnos_guardia,
  public.destinos,
  public.tarifas,
  public.viajes_compartidos,
  public.disponibilidades
to authenticated;

-- perfiles: solo lectura (el rol se cambia únicamente por SQL).
grant select on public.perfiles to authenticated;

-- invitaciones: solo el admin (por política).
grant select, insert, update, delete on public.invitaciones to authenticated;

-- intentos_reclamo: sin permisos. Solo la usa reclamar_invitacion().

-- ---------------------------------------------------------------------
-- Políticas: catálogos de la localidad (lectura pública, escribe el admin)
-- ---------------------------------------------------------------------
create policy "localidades: lectura pública" on public.localidades
  for select to anon, authenticated using (true);
create policy "localidades: admin gestiona" on public.localidades
  for all to authenticated
  using ((select private.es_admin())) with check ((select private.es_admin()));

create policy "servicios: lectura pública" on public.servicios
  for select to anon, authenticated using (true);
create policy "servicios: admin gestiona" on public.servicios
  for all to authenticated
  using ((select private.es_admin())) with check ((select private.es_admin()));

create policy "destinos: lectura pública" on public.destinos
  for select to anon, authenticated using (true);
create policy "destinos: admin gestiona" on public.destinos
  for all to authenticated
  using ((select private.es_admin())) with check ((select private.es_admin()));

create policy "turnos_guardia: lectura pública" on public.turnos_guardia
  for select to anon, authenticated using (true);
create policy "turnos_guardia: admin gestiona" on public.turnos_guardia
  for all to authenticated
  using ((select private.es_admin())) with check ((select private.es_admin()));

-- ---------------------------------------------------------------------
-- perfiles
-- ---------------------------------------------------------------------
create policy "perfiles: cada uno ve el suyo" on public.perfiles
  for select to authenticated using (id = (select auth.uid()));
create policy "perfiles: admin ve todos" on public.perfiles
  for select to authenticated using ((select private.es_admin()));

-- ---------------------------------------------------------------------
-- conductores
-- ---------------------------------------------------------------------
create policy "conductores: lectura pública de activos visibles" on public.conductores
  for select to anon, authenticated using (estado = 'activo' and visible);
create policy "conductores: cada conductor ve el suyo" on public.conductores
  for select to authenticated using (user_id = (select auth.uid()));
create policy "conductores: autoregistro" on public.conductores
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "conductores: edición propia" on public.conductores
  for update to authenticated
  using (id = (select private.mi_conductor_editable()))
  with check (id = (select private.mi_conductor_editable()));
create policy "conductores: admin gestiona" on public.conductores
  for all to authenticated
  using ((select private.es_admin())) with check ((select private.es_admin()));

-- ---------------------------------------------------------------------
-- conductor_servicios
-- ---------------------------------------------------------------------
create policy "conductor_servicios: lectura pública" on public.conductor_servicios
  for select to anon, authenticated using (
    exists (select 1 from public.conductores c
            where c.id = conductor_id and c.estado = 'activo' and c.visible)
  );
create policy "conductor_servicios: el conductor ve los suyos" on public.conductor_servicios
  for select to authenticated using (conductor_id = (select private.mi_conductor()));
create policy "conductor_servicios: el conductor gestiona los suyos" on public.conductor_servicios
  for all to authenticated
  using (conductor_id = (select private.mi_conductor_editable()))
  with check (conductor_id = (select private.mi_conductor_editable()));
create policy "conductor_servicios: admin gestiona" on public.conductor_servicios
  for all to authenticated
  using ((select private.es_admin())) with check ((select private.es_admin()));

-- ---------------------------------------------------------------------
-- tarifas
-- ---------------------------------------------------------------------
create policy "tarifas: lectura pública" on public.tarifas
  for select to anon, authenticated using (
    conductor_id is null
    or exists (select 1 from public.conductores c
               where c.id = conductor_id and c.estado = 'activo' and c.visible)
  );
create policy "tarifas: el conductor ve las suyas" on public.tarifas
  for select to authenticated using (conductor_id = (select private.mi_conductor()));
create policy "tarifas: el conductor gestiona las suyas" on public.tarifas
  for all to authenticated
  using (conductor_id = (select private.mi_conductor_editable()))
  with check (conductor_id = (select private.mi_conductor_editable()));
create policy "tarifas: admin gestiona" on public.tarifas
  for all to authenticated
  using ((select private.es_admin())) with check ((select private.es_admin()));

-- ---------------------------------------------------------------------
-- viajes_compartidos
-- ---------------------------------------------------------------------
create policy "viajes: lectura pública" on public.viajes_compartidos
  for select to anon, authenticated using (
    estado = 'publicado'
    and sale_at > now()
    and exists (select 1 from public.conductores c
                where c.id = conductor_id and c.estado = 'activo' and c.visible)
  );
create policy "viajes: el conductor ve los suyos" on public.viajes_compartidos
  for select to authenticated using (conductor_id = (select private.mi_conductor()));
create policy "viajes: el conductor gestiona los suyos" on public.viajes_compartidos
  for all to authenticated
  using (conductor_id = (select private.mi_conductor_editable()))
  with check (conductor_id = (select private.mi_conductor_editable()));
create policy "viajes: admin gestiona" on public.viajes_compartidos
  for all to authenticated
  using ((select private.es_admin())) with check ((select private.es_admin()));

-- ---------------------------------------------------------------------
-- disponibilidades
-- ---------------------------------------------------------------------
create policy "disponibilidades: lectura pública" on public.disponibilidades
  for select to anon, authenticated using (
    exists (select 1 from public.conductores c
            where c.id = conductor_id and c.estado = 'activo' and c.visible)
  );
create policy "disponibilidades: el conductor ve la suya" on public.disponibilidades
  for select to authenticated using (conductor_id = (select private.mi_conductor()));
create policy "disponibilidades: el conductor gestiona la suya" on public.disponibilidades
  for all to authenticated
  using (conductor_id = (select private.mi_conductor_editable()))
  with check (conductor_id = (select private.mi_conductor_editable()));
create policy "disponibilidades: admin gestiona" on public.disponibilidades
  for all to authenticated
  using ((select private.es_admin())) with check ((select private.es_admin()));

-- ---------------------------------------------------------------------
-- invitaciones (solo admin; el reclamo va por función)
-- ---------------------------------------------------------------------
create policy "invitaciones: admin gestiona" on public.invitaciones
  for all to authenticated
  using ((select private.es_admin())) with check ((select private.es_admin()));

-- intentos_reclamo: RLS habilitado y sin políticas (cerrada).

-- ---------------------------------------------------------------------
-- Realtime: solo disponibilidades (sus filas no tienen datos privados)
-- ---------------------------------------------------------------------
alter publication supabase_realtime add table public.disponibilidades;
