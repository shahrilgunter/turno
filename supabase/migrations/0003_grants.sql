-- Table privileges for signed-in users. RLS (0002) still decides which rows they see.
-- Applied to project cgekhdzxkvuddlkwhxxk as "grant_authenticated_table_access".

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- anon (signed-out) gets nothing.
revoke all on all tables in schema public from anon;

-- webhook_events is written by the server (service role) only.
revoke all on webhook_events from authenticated, anon;
