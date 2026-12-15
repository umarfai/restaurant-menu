-- DES-2: админу нужен SELECT на файлы bucket products — без него Storage не даёт
-- удалять и перезаписывать (remove/upsert). Публичное чтение по ссылке работает и так.

drop policy if exists "Product images: admin select" on storage.objects;

create policy "Product images: admin select" on storage.objects
  for select to authenticated
  using (bucket_id = 'products' and public.is_admin());
