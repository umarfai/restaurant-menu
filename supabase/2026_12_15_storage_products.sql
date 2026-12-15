-- DES-2: bucket для изображений товаров, stories и промо.
-- Чтение — публичное (public bucket, ссылки /storage/v1/object/public/products/...).
-- Запись, замена и удаление — только админ (public.is_admin()).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Product images: admin insert" on storage.objects;
drop policy if exists "Product images: admin update" on storage.objects;
drop policy if exists "Product images: admin delete" on storage.objects;

create policy "Product images: admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'products' and public.is_admin());

create policy "Product images: admin update" on storage.objects
  for update to authenticated
  using (bucket_id = 'products' and public.is_admin())
  with check (bucket_id = 'products' and public.is_admin());

create policy "Product images: admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'products' and public.is_admin());
