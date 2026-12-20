-- Only the cleaner's Finish (which sets checked_out_at) may complete a job.
alter table cleaning_jobs
  add constraint completed_needs_checkout
  check (status <> 'completed' or checked_out_at is not null);
