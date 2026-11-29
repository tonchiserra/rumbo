-- =====================================================================
-- Rumbo · Driver photos storage
-- Public read (public URL). Writes: the driver (not suspended) in their
-- own {driver_id}/ folder, or the admin.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('driver-photos', 'driver-photos', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "driver-photos: upload to own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'driver-photos'
    and (
      (storage.foldername(name))[1] = (select private.my_editable_driver_id())::text
      or (select private.is_admin())
    )
  );

create policy "driver-photos: read own folder" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'driver-photos'
    and (
      (storage.foldername(name))[1] = (select private.my_editable_driver_id())::text
      or (select private.is_admin())
    )
  );

create policy "driver-photos: replace in own folder" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'driver-photos'
    and (
      (storage.foldername(name))[1] = (select private.my_editable_driver_id())::text
      or (select private.is_admin())
    )
  )
  with check (
    bucket_id = 'driver-photos'
    and (
      (storage.foldername(name))[1] = (select private.my_editable_driver_id())::text
      or (select private.is_admin())
    )
  );

create policy "driver-photos: delete in own folder" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'driver-photos'
    and (
      (storage.foldername(name))[1] = (select private.my_editable_driver_id())::text
      or (select private.is_admin())
    )
  );
