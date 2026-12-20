-- Row Level Security for the Turno replica. Policies follow architecture.md section 2.
-- Test with two accounts: a second user must see nothing belonging to the first.

alter table profiles enable row level security;
alter table properties enable row level security;
alter table calendar_feeds enable row level security;
alter table bookings enable row level security;
alter table teams enable row level security;
alter table cleaning_jobs enable row level security;
alter table checklists enable row level security;
alter table checklist_runs enable row level security;
alter table inventory_items enable row level security;
alter table messages enable row level security;
alter table problem_reports enable row level security;
alter table payments enable row level security;
alter table ratings enable row level security;
alter table webhook_events enable row level security;

-- profiles: own row only
create policy profiles_self on profiles for all
  using (id = auth.uid()) with check (id = auth.uid());

-- properties: owner (host)
create policy properties_owner on properties for all
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- host-owned tables reached through a property
create policy feeds_owner on calendar_feeds for all
  using (exists (select 1 from properties p where p.id = property_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from properties p where p.id = property_id and p.owner_id = auth.uid()));

create policy bookings_owner on bookings for all
  using (exists (select 1 from properties p where p.id = property_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from properties p where p.id = property_id and p.owner_id = auth.uid()));

create policy inventory_owner on inventory_items for all
  using (exists (select 1 from properties p where p.id = property_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from properties p where p.id = property_id and p.owner_id = auth.uid()));

-- teams: host or invited cleaner can read; only host writes
create policy teams_read on teams for select
  using (host_id = auth.uid() or cleaner_id = auth.uid());
create policy teams_host_write on teams for all
  using (host_id = auth.uid()) with check (host_id = auth.uid());

-- cleaning_jobs: host of the property, or assigned cleaner (status changes go through the app, see architecture.md)
create policy jobs_host on cleaning_jobs for all
  using (exists (select 1 from properties p where p.id = property_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from properties p where p.id = property_id and p.owner_id = auth.uid()));
create policy jobs_cleaner_read on cleaning_jobs for select
  using (cleaner_id = auth.uid());

-- job children: host of the job's property, or the assigned cleaner
create policy checklist_runs_access on checklist_runs for all
  using (exists (select 1 from cleaning_jobs j join properties p on p.id = j.property_id
                 where j.id = job_id and (p.owner_id = auth.uid() or j.cleaner_id = auth.uid())))
  with check (exists (select 1 from cleaning_jobs j join properties p on p.id = j.property_id
                 where j.id = job_id and (p.owner_id = auth.uid() or j.cleaner_id = auth.uid())));

create policy messages_access on messages for all
  using (exists (select 1 from cleaning_jobs j join properties p on p.id = j.property_id
                 where j.id = job_id and (p.owner_id = auth.uid() or j.cleaner_id = auth.uid())))
  with check (sender_id = auth.uid() and exists (select 1 from cleaning_jobs j join properties p on p.id = j.property_id
                 where j.id = job_id and (p.owner_id = auth.uid() or j.cleaner_id = auth.uid())));

create policy problems_access on problem_reports for all
  using (exists (select 1 from cleaning_jobs j join properties p on p.id = j.property_id
                 where j.id = job_id and (p.owner_id = auth.uid() or j.cleaner_id = auth.uid())))
  with check (reporter_id = auth.uid() and exists (select 1 from cleaning_jobs j join properties p on p.id = j.property_id
                 where j.id = job_id and (p.owner_id = auth.uid() or j.cleaner_id = auth.uid())));

-- payments: payer and payee read only; written by the server (service role)
create policy payments_read on payments for select
  using (payer_id = auth.uid() or payee_id = auth.uid());

-- ratings: both sides read; rater writes own rating only
create policy ratings_read on ratings for select
  using (rater_id = auth.uid() or ratee_id = auth.uid());
create policy ratings_write on ratings for insert
  with check (rater_id = auth.uid());

-- checklists: templates readable by all signed-in users; custom ones by property owner
create policy checklists_read on checklists for select
  using (is_template or exists (select 1 from properties p where p.id = property_id and p.owner_id = auth.uid()));
create policy checklists_owner_write on checklists for all
  using (exists (select 1 from properties p where p.id = property_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from properties p where p.id = property_id and p.owner_id = auth.uid()));

-- webhook_events: no client policies; service role bypasses RLS.
