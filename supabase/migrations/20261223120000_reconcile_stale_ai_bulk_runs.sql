-- ============================================================
-- Migration: 20261223120000_reconcile_stale_ai_bulk_runs
-- Description: Bulk AI runs (AI tab "Backfill missing metadata" and "Generate
--              content for all entries") could sit on status 'running'
--              forever. Found 2026-12-23: UK Associations on production had
--              seo_metadata_backfill_status = 'running' since 2026-11-13
--              with zero open jobs, shown to every user as a permanent
--              "Drafting SEO metadata / Working..." card.
--
--              Causes this closes:
--                1. A run that queued zero jobs (enqueue sets 'running' before
--                   it knows nothing qualified) is only ever finalised by a
--                   completed job, so it never finished.
--                2. A job stuck in 'processing' that has used its 3 attempts
--                   (claim_* only re-claims while attempt_count < 3) stays
--                   'processing' for good and keeps its run open.
--                3. Any other path that leaves a run 'running' with nothing
--                   left to process (e.g. jobs removed when entries were
--                   deleted).
--
--              Adds reconcile_stale_ai_bulk_runs(), service-role only, called
--              at the start of every worker tick (process_entry_seo_metadata_jobs
--              and process_entry_content_jobs). It:
--                a. marks exhausted 'processing' jobs (3 attempts, 15+ minutes
--                   since last start) 'failed' so the user can use "Retry failed";
--                b. closes any run still 'running' with no pending/processing
--                   jobs, as 'failed' if any of its bulk jobs failed, else
--                   'succeeded'.
--              Functions only: no table or column changes, no data rewritten
--              except stale job/run status rows as described.
--
-- Affected tables: entry_seo_metadata_jobs, entry_content_jobs, directories (status rows only)
-- Rollback: _20261223120000_reconcile_stale_ai_bulk_runs.rollback.sql
-- Author: Claude Code
-- Date: 2026-12-23
-- ============================================================
--
-- DRY-RUN BLOCK (run this first — it makes NO persistent changes):
--   BEGIN;
--   <paste the "THE MIGRATION" body below here>
--   ROLLBACK;
--
-- RUN ORDER: dry-run -> staging (beqejxneehilplrtpntn) -> deploy both worker
-- Edge Functions on staging -> verify -> production (gxixwdjfmegxcxfeflro)
-- only after explicit sign-off.
-- ============================================================


-- ------------------------------------------------------------
-- PRE-MIGRATION INTEGRITY CHECKS
-- ------------------------------------------------------------

do $$
begin
  if not exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'entry_seo_metadata_jobs') then
    raise exception 'ABORT: entry_seo_metadata_jobs does not exist';
  end if;
  if not exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'entry_content_jobs') then
    raise exception 'ABORT: entry_content_jobs does not exist';
  end if;
  if exists (select 1 from pg_proc where proname = 'reconcile_stale_ai_bulk_runs') then
    raise exception 'ABORT: reconcile_stale_ai_bulk_runs already exists — migration may have already run';
  end if;
end $$;

select 'directories' as tbl, count(*) as rows from public.directories union all
select 'entry_seo_metadata_jobs', count(*) from public.entry_seo_metadata_jobs union all
select 'entry_content_jobs', count(*) from public.entry_content_jobs
order by tbl;
-- Save this output. Row counts must be UNCHANGED after.


-- ------------------------------------------------------------
-- THE MIGRATION
-- ------------------------------------------------------------

create or replace function public.reconcile_stale_ai_bulk_runs()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_closed integer := 0;
  v_n      integer;
  r        record;
  v_failed integer;
  v_error  text;
begin
  -- a. Jobs that exhausted their attempts while 'processing' will never be claimed again.
  update public.entry_seo_metadata_jobs
  set status = 'failed',
      error = 'Timed out: the worker did not finish this entry after 3 attempts',
      completed_at = now()
  where status = 'processing' and attempt_count >= 3 and started_at < now() - interval '15 minutes';

  update public.entry_content_jobs
  set status = 'failed',
      error = 'Timed out: the worker did not finish this entry after 3 attempts',
      completed_at = now()
  where status = 'processing' and attempt_count >= 3 and started_at < now() - interval '15 minutes';

  -- b. SEO metadata backfill runs with nothing left to process.
  for r in
    select d.id, d.seo_metadata_backfill_started_at as started_at, d.seo_metadata_backfill_total as total,
           d.seo_metadata_backfill_processed as processed
    from public.directories d
    where d.seo_metadata_backfill_status = 'running'
      and d.seo_metadata_backfill_started_at is not null
      and d.seo_metadata_backfill_started_at < now() - interval '1 minute'
      and not exists (
        select 1 from public.entry_seo_metadata_jobs j
        where j.directory_id = d.id and j.status in ('pending', 'processing')
      )
  loop
    select count(*), (array_agg(error order by created_at) filter (where error is not null))[1]
      into v_failed, v_error
    from public.entry_seo_metadata_jobs
    where directory_id = r.id and requested_by = 'bulk' and status = 'failed' and created_at >= r.started_at;

    update public.directories
    set seo_metadata_backfill_status = case when v_failed > 0 then 'failed' else 'succeeded' end,
        seo_metadata_backfill_error = case when v_failed > 0
          then v_failed || ' of the queued entries failed to generate' || coalesce(': ' || left(v_error, 200), '')
          else null end,
        seo_metadata_backfill_processed = greatest(coalesce(r.total, 0), coalesce(r.processed, 0)),
        seo_metadata_backfill_completed_at = now()
    where id = r.id;
    v_closed := v_closed + 1;
  end loop;

  -- c. Content generation runs with nothing left to process.
  for r in
    select d.id, d.ai_content_generation_started_at as started_at, d.ai_content_generation_total as total,
           d.ai_content_generation_processed as processed
    from public.directories d
    where d.ai_content_generation_status = 'running'
      and d.ai_content_generation_started_at is not null
      and d.ai_content_generation_started_at < now() - interval '1 minute'
      and not exists (
        select 1 from public.entry_content_jobs j
        where j.directory_id = d.id and j.status in ('pending', 'processing')
      )
  loop
    select count(*), (array_agg(error order by created_at) filter (where error is not null))[1]
      into v_failed, v_error
    from public.entry_content_jobs
    where directory_id = r.id and requested_by = 'bulk' and status = 'failed' and created_at >= r.started_at;

    update public.directories
    set ai_content_generation_status = case when v_failed > 0 then 'failed' else 'succeeded' end,
        ai_content_generation_error = case when v_failed > 0
          then v_failed || ' of the queued entries failed to generate' || coalesce(': ' || left(v_error, 200), '')
          else null end,
        ai_content_generation_processed = greatest(coalesce(r.total, 0), coalesce(r.processed, 0)),
        ai_content_generated_at = now()
    where id = r.id;
    v_closed := v_closed + 1;
  end loop;

  return v_closed;
end;
$$;

comment on function public.reconcile_stale_ai_bulk_runs() is
  'Safety net for bulk AI runs. Fails jobs stuck in processing after 3 attempts, then closes any directory bulk run (SEO backfill or content generation) still ''running'' with no pending/processing jobs. Called every worker tick. Service role only. Returns the number of runs closed.';

revoke all on function public.reconcile_stale_ai_bulk_runs() from public, authenticated, anon;
grant execute on function public.reconcile_stale_ai_bulk_runs() to service_role;


-- ------------------------------------------------------------
-- POST-MIGRATION VERIFICATION
-- ------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_proc where proname = 'reconcile_stale_ai_bulk_runs') then
    raise exception 'VERIFY FAILED: reconcile_stale_ai_bulk_runs was not created';
  end if;
  raise notice 'VERIFY PASSED: reconcile_stale_ai_bulk_runs created';
end $$;

select 'directories' as tbl, count(*) as rows from public.directories union all
select 'entry_seo_metadata_jobs', count(*) from public.entry_seo_metadata_jobs union all
select 'entry_content_jobs', count(*) from public.entry_content_jobs
order by tbl;
-- Row counts must match the pre-migration output.

-- NOTE: creating the function does not run it. The first worker tick after the
-- Edge Functions are redeployed will close any stale run (on production this
-- includes UK Associations' 2026-11-13 run). Preview what it will touch first:
--   select id, name, seo_metadata_backfill_status, ai_content_generation_status
--   from public.directories
--   where 'running' in (seo_metadata_backfill_status, ai_content_generation_status);
