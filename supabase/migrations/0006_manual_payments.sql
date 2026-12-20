-- Manual payments: the host records a cash or bank payment they made to a cleaner for a completed job.
-- No payment provider yet. The row has no provider_ref, status is 'paid'.

create policy payments_host_insert on payments for insert
  with check (
    payer_id = auth.uid()
    and status = 'paid'
    and provider_ref is null
    and exists (
      select 1 from cleaning_jobs j
      join properties p on p.id = j.property_id
      where j.id = job_id
        and p.owner_id = auth.uid()
        and j.cleaner_id = payee_id
        and j.status = 'completed'
    )
  );
