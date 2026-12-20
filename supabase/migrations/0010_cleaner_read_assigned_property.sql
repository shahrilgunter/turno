-- Cleaner reads the property of any job assigned to them (name and address for the job screen).
create policy properties_cleaner_read on properties for select
  using (exists (select 1 from cleaning_jobs j where j.property_id = properties.id and j.cleaner_id = auth.uid()));
