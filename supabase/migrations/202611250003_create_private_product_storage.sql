insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'skillory-product-files',
  'skillory-product-files',
  false,
  26214400,
  array[
    'application/pdf',
    'application/zip',
    'application/x-zip-compressed',
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
)
on conflict (id) do update
set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Admins can manage private product files"
  on storage.objects for all
  using (
    bucket_id = 'skillory-product-files'
    and public.is_admin()
  )
  with check (
    bucket_id = 'skillory-product-files'
    and public.is_admin()
  );
