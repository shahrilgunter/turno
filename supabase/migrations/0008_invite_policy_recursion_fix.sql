-- Fix: teams_invitee_* policies read profiles, and profiles_team_read reads teams. Postgres reports
-- "infinite recursion detected in policy for relation profiles". A security definer helper reads
-- profiles without RLS, which breaks the cycle.

create or replace function public.current_user_email()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select lower(email) from profiles where id = auth.uid()
$$;

revoke all on function public.current_user_email() from public, anon;
grant execute on function public.current_user_email() to authenticated;

drop policy if exists teams_invitee_read on teams;
drop policy if exists teams_invitee_accept on teams;

create policy teams_invitee_read on teams for select
  using (
    status = 'invited'
    and lower(invite_email) = public.current_user_email()
  );

create policy teams_invitee_accept on teams for update
  using (
    status = 'invited'
    and lower(invite_email) = public.current_user_email()
  )
  with check (
    cleaner_id = auth.uid()
    and status = 'active'
  );
