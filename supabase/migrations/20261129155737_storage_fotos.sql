-- =====================================================================
-- transporte · Storage de fotos de conductores
-- Lectura pública (URL pública). Escritura: el conductor (no suspendido)
-- en su carpeta {conductor_id}/, o el admin.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos-conductores', 'fotos-conductores', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "fotos-conductores: subir a la carpeta propia" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'fotos-conductores'
    and (
      (storage.foldername(name))[1] = (select private.mi_conductor_editable())::text
      or (select private.es_admin())
    )
  );

create policy "fotos-conductores: ver la carpeta propia" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'fotos-conductores'
    and (
      (storage.foldername(name))[1] = (select private.mi_conductor_editable())::text
      or (select private.es_admin())
    )
  );

create policy "fotos-conductores: reemplazar en la carpeta propia" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'fotos-conductores'
    and (
      (storage.foldername(name))[1] = (select private.mi_conductor_editable())::text
      or (select private.es_admin())
    )
  )
  with check (
    bucket_id = 'fotos-conductores'
    and (
      (storage.foldername(name))[1] = (select private.mi_conductor_editable())::text
      or (select private.es_admin())
    )
  );

create policy "fotos-conductores: borrar en la carpeta propia" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'fotos-conductores'
    and (
      (storage.foldername(name))[1] = (select private.mi_conductor_editable())::text
      or (select private.es_admin())
    )
  );
