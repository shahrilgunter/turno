-- Only an active member of the property owner's team may be assigned to a job.
create or replace function public.guard_team_cleaner_assignment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.cleaner_id is null then
    return new;
  end if;
  if tg_op = 'UPDATE' and new.cleaner_id is not distinct from old.cleaner_id then
    return new;
  end if;
  if not exists (
    select 1
    from properties p
    join teams t on t.host_id = p.owner_id
    where p.id = new.property_id
      and t.cleaner_id = new.cleaner_id
      and t.status = 'active'
  ) then
    raise exception 'Cleaner is not an active member of this host''s team';
  end if;
  return new;
end;
$$;

create trigger cleaning_jobs_guard_team_cleaner
  before insert or update of cleaner_id on cleaning_jobs
  for each row execute function public.guard_team_cleaner_assignment();
