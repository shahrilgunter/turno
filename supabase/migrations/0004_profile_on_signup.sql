-- Create a profiles row when a user signs up. Role comes from sign-up metadata; only host or cleaner allowed.
-- Admin is never self-assigned.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested text := coalesce(new.raw_user_meta_data ->> 'role', 'host');
begin
  insert into public.profiles (id, role, full_name, email)
  values (
    new.id,
    case when requested = 'cleaner' then 'cleaner' else 'host' end,
    new.raw_user_meta_data ->> 'full_name',
    coalesce(new.email, '')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
