-- =====================================================================
-- transporte · Esquema base
-- Tablas, tipos, restricciones e índices. Todas las tablas quedan con
-- RLS habilitado y SIN políticas (cerradas). Las políticas y los GRANT
-- están en la migración "seguridad".
-- =====================================================================

-- Ninguna función creada a partir de ahora es ejecutable por PUBLIC.
-- Cada función que deba poder llamarse declara sus GRANT explícitos.
alter default privileges revoke execute on functions from public;

create schema if not exists private;
revoke all on schema private from public;

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type public.rol_usuario as enum ('conductor', 'admin');
create type public.estado_conductor as enum ('pendiente', 'activo', 'suspendido');
create type public.origen_conductor as enum ('admin', 'registro');
create type public.franja_turno as enum ('dia', 'noche');
create type public.estado_viaje as enum ('publicado', 'cancelado');

-- ---------------------------------------------------------------------
-- Utilidades
-- ---------------------------------------------------------------------
create function private.tocar_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create function private.tocar_actualizado_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.actualizado_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- localidades
-- ---------------------------------------------------------------------
create table public.localidades (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    constraint localidades_slug_formato check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nombre text not null
    constraint localidades_nombre_largo check (char_length(nombre) between 2 and 80),
  provincia text not null
    constraint localidades_provincia_largo check (char_length(provincia) between 2 and 80),
  zona_horaria text not null default 'America/Argentina/Buenos_Aires',
  inicio_turno_dia time not null default '06:00',
  inicio_turno_noche time not null default '22:00',
  activa boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint localidades_turnos_orden check (inicio_turno_dia < inicio_turno_noche)
);

create trigger localidades_updated_at
  before update on public.localidades
  for each row execute function private.tocar_updated_at();

-- ---------------------------------------------------------------------
-- perfiles (1 a 1 con auth.users)
-- ---------------------------------------------------------------------
create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  rol public.rol_usuario not null default 'conductor',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger perfiles_updated_at
  before update on public.perfiles
  for each row execute function private.tocar_updated_at();

create function private.crear_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function private.crear_perfil();

-- ---------------------------------------------------------------------
-- conductores
-- ---------------------------------------------------------------------
create table public.conductores (
  id uuid primary key default gen_random_uuid(),
  localidad_id uuid not null references public.localidades (id),
  user_id uuid unique references auth.users (id) on delete set null,
  slug text not null
    constraint conductores_slug_formato check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  nombre text not null
    constraint conductores_nombre_largo check (char_length(nombre) between 2 and 80),
  foto_path text
    constraint conductores_foto_path_largo check (char_length(foto_path) <= 200),
  telefono text not null
    constraint conductores_telefono_e164 check (telefono ~ '^\+[1-9][0-9]{7,14}$'),
  whatsapp text
    constraint conductores_whatsapp_e164 check (whatsapp ~ '^\+[1-9][0-9]{7,14}$'),
  bio text
    constraint conductores_bio_largo check (char_length(bio) <= 500),
  vehiculo_marca text
    constraint conductores_vehiculo_marca_largo check (char_length(vehiculo_marca) <= 40),
  vehiculo_modelo text
    constraint conductores_vehiculo_modelo_largo check (char_length(vehiculo_modelo) <= 40),
  vehiculo_color text
    constraint conductores_vehiculo_color_largo check (char_length(vehiculo_color) <= 30),
  vehiculo_lugares smallint
    constraint conductores_vehiculo_lugares_rango check (vehiculo_lugares between 1 and 20),
  estado public.estado_conductor not null default 'pendiente',
  visible boolean not null default false,
  origen public.origen_conductor not null default 'registro',
  consentimiento_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint conductores_slug_unico unique (localidad_id, slug),
  -- Permite claves foráneas compuestas que garantizan la misma localidad.
  constraint conductores_id_localidad unique (id, localidad_id),
  constraint conductores_visible_requiere_consentimiento check (not visible or consentimiento_at is not null)
);

create trigger conductores_updated_at
  before update on public.conductores
  for each row execute function private.tocar_updated_at();

-- ---------------------------------------------------------------------
-- servicios y conductor_servicios
-- ---------------------------------------------------------------------
create table public.servicios (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    constraint servicios_slug_formato check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nombre text not null
    constraint servicios_nombre_largo check (char_length(nombre) between 2 and 60),
  icono text
    constraint servicios_icono_largo check (char_length(icono) <= 40),
  created_at timestamptz not null default now()
);

create table public.conductor_servicios (
  conductor_id uuid not null references public.conductores (id) on delete cascade,
  servicio_id uuid not null references public.servicios (id) on delete cascade,
  primary key (conductor_id, servicio_id)
);

create index conductor_servicios_servicio_idx on public.conductor_servicios (servicio_id);

-- ---------------------------------------------------------------------
-- turnos_guardia
-- ---------------------------------------------------------------------
create table public.turnos_guardia (
  id uuid primary key default gen_random_uuid(),
  localidad_id uuid not null references public.localidades (id),
  fecha date not null,
  franja public.franja_turno not null,
  conductor_id uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint turnos_guardia_unico unique (localidad_id, fecha, franja),
  constraint turnos_guardia_conductor_fk foreign key (conductor_id, localidad_id)
    references public.conductores (id, localidad_id)
);

create index turnos_guardia_conductor_idx on public.turnos_guardia (conductor_id, fecha);

create trigger turnos_guardia_updated_at
  before update on public.turnos_guardia
  for each row execute function private.tocar_updated_at();

-- ---------------------------------------------------------------------
-- destinos
-- ---------------------------------------------------------------------
create table public.destinos (
  id uuid primary key default gen_random_uuid(),
  localidad_id uuid not null references public.localidades (id),
  nombre text not null
    constraint destinos_nombre_largo check (char_length(nombre) between 2 and 60),
  orden smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint destinos_nombre_unico unique (localidad_id, nombre),
  constraint destinos_id_localidad unique (id, localidad_id)
);

create trigger destinos_updated_at
  before update on public.destinos
  for each row execute function private.tocar_updated_at();

-- ---------------------------------------------------------------------
-- tarifas (conductor_id null = tarifa base de la localidad)
-- ---------------------------------------------------------------------
create table public.tarifas (
  id uuid primary key default gen_random_uuid(),
  localidad_id uuid not null references public.localidades (id),
  destino_id uuid not null,
  conductor_id uuid,
  precio integer not null
    constraint tarifas_precio_rango check (precio between 0 and 100000000),
  nota text
    constraint tarifas_nota_largo check (char_length(nota) <= 140),
  created_at timestamptz not null default now(),
  actualizado_at timestamptz not null default now(),
  constraint tarifas_unica unique nulls not distinct (destino_id, conductor_id),
  constraint tarifas_destino_fk foreign key (destino_id, localidad_id)
    references public.destinos (id, localidad_id) on delete cascade,
  constraint tarifas_conductor_fk foreign key (conductor_id, localidad_id)
    references public.conductores (id, localidad_id) on delete cascade
);

create index tarifas_conductor_idx on public.tarifas (conductor_id);
create index tarifas_localidad_idx on public.tarifas (localidad_id);

create trigger tarifas_actualizado_at
  before update on public.tarifas
  for each row execute function private.tocar_actualizado_at();

-- ---------------------------------------------------------------------
-- viajes_compartidos
-- ---------------------------------------------------------------------
create table public.viajes_compartidos (
  id uuid primary key default gen_random_uuid(),
  localidad_id uuid not null references public.localidades (id),
  conductor_id uuid not null,
  origen text not null
    constraint viajes_origen_largo check (char_length(origen) between 2 and 80),
  destino text not null
    constraint viajes_destino_largo check (char_length(destino) between 2 and 80),
  sale_at timestamptz not null,
  lugares_total smallint not null
    constraint viajes_lugares_total_rango check (lugares_total between 1 and 20),
  lugares_libres smallint not null,
  precio_por_persona integer not null
    constraint viajes_precio_rango check (precio_por_persona between 0 and 100000000),
  punto_encuentro text
    constraint viajes_punto_encuentro_largo check (char_length(punto_encuentro) <= 120),
  notas text
    constraint viajes_notas_largo check (char_length(notas) <= 300),
  estado public.estado_viaje not null default 'publicado',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint viajes_lugares_libres_rango check (lugares_libres between 0 and lugares_total),
  constraint viajes_conductor_fk foreign key (conductor_id, localidad_id)
    references public.conductores (id, localidad_id) on delete cascade
);

create index viajes_localidad_sale_idx on public.viajes_compartidos (localidad_id, sale_at);
create index viajes_conductor_idx on public.viajes_compartidos (conductor_id);

create trigger viajes_updated_at
  before update on public.viajes_compartidos
  for each row execute function private.tocar_updated_at();

-- ---------------------------------------------------------------------
-- disponibilidades (tabla publicada en Realtime; solo datos públicos)
-- ---------------------------------------------------------------------
create table public.disponibilidades (
  conductor_id uuid primary key,
  localidad_id uuid not null,
  hasta timestamptz not null,
  updated_at timestamptz not null default now(),
  constraint disponibilidades_conductor_fk foreign key (conductor_id, localidad_id)
    references public.conductores (id, localidad_id) on delete cascade
);

create index disponibilidades_localidad_idx on public.disponibilidades (localidad_id, hasta);

create trigger disponibilidades_updated_at
  before update on public.disponibilidades
  for each row execute function private.tocar_updated_at();

-- ---------------------------------------------------------------------
-- invitaciones (solo se guarda el hash del token)
-- ---------------------------------------------------------------------
create table public.invitaciones (
  id uuid primary key default gen_random_uuid(),
  conductor_id uuid not null references public.conductores (id) on delete cascade,
  token_hash text not null unique,
  expira_at timestamptz not null,
  usado_at timestamptz,
  creado_por uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index invitaciones_conductor_idx on public.invitaciones (conductor_id);
create index invitaciones_creado_por_idx on public.invitaciones (creado_por);

-- ---------------------------------------------------------------------
-- intentos_reclamo (límite de intentos de reclamar invitaciones)
-- ---------------------------------------------------------------------
create table public.intentos_reclamo (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  exitoso boolean not null,
  creado_at timestamptz not null default now()
);

create index intentos_reclamo_usuario_idx on public.intentos_reclamo (user_id, creado_at);

-- ---------------------------------------------------------------------
-- RLS habilitado en todas las tablas (cerradas hasta definir políticas)
-- ---------------------------------------------------------------------
alter table public.localidades enable row level security;
alter table public.perfiles enable row level security;
alter table public.conductores enable row level security;
alter table public.servicios enable row level security;
alter table public.conductor_servicios enable row level security;
alter table public.turnos_guardia enable row level security;
alter table public.destinos enable row level security;
alter table public.tarifas enable row level security;
alter table public.viajes_compartidos enable row level security;
alter table public.disponibilidades enable row level security;
alter table public.invitaciones enable row level security;
alter table public.intentos_reclamo enable row level security;
