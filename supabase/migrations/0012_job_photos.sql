-- Private photo bucket for job checklists. Path: <job_id>/<item_key>/<file>. Cleaner uploads for own jobs;
-- host and assigned cleaner can read. Limits: 5 MB, jpeg/png/webp.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('job-photos', 'job-photos', false, 5242880, array['image/jpeg','image/png','image/webp','image/heic','image/heif'])
on conflict (id) do nothing;

create policy job_photos_read on storage.objects for select
  using (bucket_id = 'job-photos' and exists (
    select 1 from cleaning_jobs j join properties p on p.id = j.property_id
    where j.id::text = (storage.foldername(storage.objects.name))[1] and (j.cleaner_id = auth.uid() or p.owner_id = auth.uid())));

create policy job_photos_insert on storage.objects for insert
  with check (bucket_id = 'job-photos' and exists (
    select 1 from cleaning_jobs j where j.id::text = (storage.foldername(storage.objects.name))[1] and j.cleaner_id = auth.uid()));

-- Fix: bare 'name' inside the subquery resolved to properties.name. Use storage.objects.name (applied live as a re-create).
-- Also allow heic and heif (iPhone and Mac photos). Applied live with: update storage.buckets set allowed_mime_types = ... where id = 'job-photos'.
