-- Fix: properties_cleaner_read (0010) reads cleaning_jobs, and jobs_host reads properties. Postgres reports
-- "infinite recursion detected in policy for relation cleaning_jobs". A security definer helper breaks the cycle.
create or replace function public.cleaner_has_job_at(prop uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from cleaning_jobs j where j.property_id = prop and j.cleaner_id = auth.uid())
$$;

revoke all on function public.cleaner_has_job_at(uuid) from public, anon;
grant execute on function public.cleaner_has_job_at(uuid) to authenticated;

drop policy if exists properties_cleaner_read on properties;
create policy properties_cleaner_read on properties for select
  using (public.cleaner_has_job_at(properties.id));
