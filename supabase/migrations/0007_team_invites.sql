-- Team invites. Host creates a teams row with invite_email; the invited cleaner (matched by account email)
-- can read it and accept, which sets cleaner_id and status = 'active'. No email is sent yet.

-- Same email cannot be invited twice to the same host while pending.
create unique index teams_pending_invite_unique
  on teams (host_id, lower(invite_email))
  where status = 'invited' and invite_email is not null;

-- Invited cleaner reads invites addressed to their account email.
create policy teams_invitee_read on teams for select
  using (
    status = 'invited'
    and lower(invite_email) = lower((select email from profiles where id = auth.uid()))
  );

-- Invited cleaner accepts: they become the cleaner and the row goes active.
create policy teams_invitee_accept on teams for update
  using (
    status = 'invited'
    and lower(invite_email) = lower((select email from profiles where id = auth.uid()))
  )
  with check (
    cleaner_id = auth.uid()
    and status = 'active'
  );
