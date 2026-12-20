-- Hosts and their active team cleaners can read each other's profile name and email (for the cleaner list).
-- Profiles stay self-only otherwise.

create policy profiles_team_read on profiles for select
  using (
    exists (
      select 1 from teams t
      where t.status = 'active'
        and ((t.host_id = auth.uid() and t.cleaner_id = profiles.id)
          or (t.cleaner_id = auth.uid() and t.host_id = profiles.id))
    )
  );
