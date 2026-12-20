-- replica/schema.sql
-- Source: replica/recon.md section 6. Target: Supabase Postgres.
-- Access: Row Level Security on every table. Policies are in section 2 of architecture.md.

create extension if not exists btree_gist;

-- Users. id mirrors auth.users.id (Supabase Auth).
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('host','cleaner','admin')),
  full_name text,
  email text not null,
  locale text not null default 'en-US',
  timezone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  address text not null,
  timezone text not null,
  default_prefs jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on properties (owner_id);

create table calendar_feeds (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties(id) on delete cascade,
  source text not null check (source in ('airbnb','vrbo','booking','pms','ical')),
  url text not null,
  status text not null default 'active' check (status in ('active','error','paused')),
  last_synced_at timestamptz,
  last_error text,
  created_at timestamptz not null default now()
);
create index on calendar_feeds (property_id);

create table bookings (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties(id) on delete cascade,
  feed_id uuid references calendar_feeds(id) on delete set null,
  external_uid text not null,
  guest_name text,
  checkin_at timestamptz not null,
  checkout_at timestamptz not null,
  status text not null default 'confirmed' check (status in ('confirmed','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint booking_window check (checkout_at > checkin_at),
  -- same event from the feed is stored once
  constraint booking_uid_unique unique (feed_id, external_uid)
);
create index on bookings (property_id, checkout_at);

create table teams (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references profiles(id) on delete cascade,
  cleaner_id uuid references profiles(id) on delete cascade,
  invite_email text,
  status text not null default 'invited' check (status in ('invited','active','removed')),
  created_at timestamptz not null default now(),
  constraint team_needs_cleaner_or_email check (cleaner_id is not null or invite_email is not null)
);
create index on teams (host_id);
create index on teams (cleaner_id);

create table cleaning_jobs (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties(id) on delete cascade,
  booking_id uuid references bookings(id) on delete set null,
  cleaner_id uuid references profiles(id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'unassigned'
    check (status in ('unassigned','assigned','in_progress','completed','cancelled','no_show')),
  recurring_rule text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint job_window check (ends_at > starts_at),
  -- one cleaner cannot hold two overlapping jobs
  constraint no_cleaner_overlap exclude using gist (
    cleaner_id with =,
    tstzrange(starts_at, ends_at) with &&
  ) where (cleaner_id is not null and status not in ('cancelled','no_show'))
);
create index on cleaning_jobs (property_id, starts_at);
create index on cleaning_jobs (cleaner_id, starts_at);
create unique index on cleaning_jobs (booking_id) where booking_id is not null;

create table checklists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references profiles(id) on delete cascade,
  property_id uuid references properties(id) on delete cascade,
  is_template boolean not null default false,
  name text not null,
  items jsonb not null default '[]',
  created_at timestamptz not null default now(),
  constraint checklist_scope check (
    (is_template and owner_id is null and property_id is null)
    or (not is_template and property_id is not null)
  )
);
create index on checklists (property_id);

create table checklist_runs (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references cleaning_jobs(id) on delete cascade,
  item_key text not null,
  done_at timestamptz,
  done_by uuid references profiles(id) on delete set null,
  photo_paths text[] not null default '{}',
  unique (job_id, item_key)
);

create table inventory_items (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties(id) on delete cascade,
  name text not null,
  quantity integer not null default 0 check (quantity >= 0),
  low_threshold integer not null default 1 check (low_threshold >= 0),
  updated_at timestamptz not null default now()
);
create index on inventory_items (property_id);

create table messages (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references cleaning_jobs(id) on delete cascade,
  sender_id uuid not null references profiles(id) on delete cascade,
  body text,
  attachment_paths text[] not null default '{}',
  created_at timestamptz not null default now(),
  constraint message_has_content check (body is not null or cardinality(attachment_paths) > 0)
);
create index on messages (job_id, created_at);

create table problem_reports (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references cleaning_jobs(id) on delete cascade,
  reporter_id uuid not null references profiles(id) on delete cascade,
  description text not null,
  photo_paths text[] not null default '{}',
  status text not null default 'open' check (status in ('open','resolved')),
  created_at timestamptz not null default now()
);
create index on problem_reports (job_id);

-- Money in integer minor units (cents). Provider state is the source of truth; this mirrors it.
create table payments (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references cleaning_jobs(id) on delete restrict,
  payer_id uuid not null references profiles(id) on delete restrict,
  payee_id uuid not null references profiles(id) on delete restrict,
  amount_minor integer not null check (amount_minor > 0),
  currency char(3) not null,
  status text not null default 'pending' check (status in ('pending','paid','failed','refunded')),
  provider_ref text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on payments (job_id);
create index on payments (payee_id, created_at);

create table ratings (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references cleaning_jobs(id) on delete cascade,
  rater_id uuid not null references profiles(id) on delete cascade,
  ratee_id uuid not null references profiles(id) on delete cascade,
  score smallint not null check (score between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  unique (job_id, rater_id)
);
create index on ratings (ratee_id);

-- Processed webhook events, for idempotency (section 4 of architecture.md).
create table webhook_events (
  provider text not null,
  event_id text not null,
  received_at timestamptz not null default now(),
  primary key (provider, event_id)
);
