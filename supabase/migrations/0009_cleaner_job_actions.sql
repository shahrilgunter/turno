-- Cleaner job actions: check in, check out, complete. The cleaner can change only status and the
-- check-in times on jobs assigned to them. The trigger blocks any change to other columns.

alter table cleaning_jobs
  add column checked_in_at timestamptz,
  add column checked_out_at timestamptz;

create policy jobs_cleaner_update on cleaning_jobs for update
  using (cleaner_id = auth.uid() and status in ('assigned', 'in_progress'))
  with check (cleaner_id = auth.uid() and status in ('in_progress', 'completed'));

create or replace function public.guard_cleaner_job_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Hosts (the property owner) may change anything. Only the cleaner path is restricted.
  if exists (select 1 from properties p where p.id = new.property_id and p.owner_id = auth.uid()) then
    return new;
  end if;
  if new.property_id is distinct from old.property_id
     or new.booking_id is distinct from old.booking_id
     or new.cleaner_id is distinct from old.cleaner_id
     or new.starts_at is distinct from old.starts_at
     or new.ends_at is distinct from old.ends_at
     or new.recurring_rule is distinct from old.recurring_rule then
    raise exception 'Cleaner may only change status and check-in times';
  end if;
  return new;
end;
$$;

create trigger cleaning_jobs_guard_update
  before update on cleaning_jobs
  for each row execute function public.guard_cleaner_job_update();
