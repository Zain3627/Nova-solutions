-- Migration 3: nightly cleanup of abandoned uploads.
--
-- Sherif starts an upload on Mon 1 Dec at 9 pm and never finishes. His row stays "uploading"
-- and holds one of Al Ahly's monthly slots. Amazon S3 deletes his half video after 7 days
-- (bucket rule, set on the S3 side). This file makes Supabase delete the row too, so the slot
-- returns (Database.pdf decisions 36-37, Website.pdf decisions 45-46).
--
-- Runs every night with Supabase Cron (pg_cron). Schedules are in GMT:
--   '0 1 * * *' = 01:00 GMT = 3:00 am Cairo in winter (4:00 am in summer time).
--
-- Sources:
--   https://supabase.com/docs/guides/cron/install     (enable pg_cron)
--   https://supabase.com/docs/guides/cron/quickstart  (cron.schedule, GMT, run-history cleanup)

-- ---------- the cleanup step ----------
-- Deletes rows still "uploading" 7 days after Upload was pressed; returns how many it deleted.
create function private.delete_abandoned_uploads()
returns int
language plpgsql
set search_path = ''
as $$
declare
  v_deleted int;
begin
  delete from public.uploaded_matches
   where status = 'uploading'
     and uploaded_at < now() - interval '7 days';
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke execute on function private.delete_abandoned_uploads() from public, anon, authenticated;

-- ---------- the nightly schedule ----------
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

select cron.schedule(
  'nova-delete-abandoned-uploads',
  '0 1 * * *',
  $$ select private.delete_abandoned_uploads() $$
);

-- Supabase docs: the run history table is never emptied by itself; keep 7 days of it.
select cron.schedule(
  'nova-cron-history-cleanup',
  '30 1 * * *',
  $$ delete from cron.job_run_details where end_time < now() - interval '7 days' $$
);
