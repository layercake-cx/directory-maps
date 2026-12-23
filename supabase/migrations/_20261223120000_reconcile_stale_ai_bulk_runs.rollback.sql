-- ============================================================
-- Rollback: 20261223120000_reconcile_stale_ai_bulk_runs
-- Reverses: drops reconcile_stale_ai_bulk_runs(). No tables or columns were
--           changed by the forward migration. Job/run status rows that the
--           function already closed are not reopened (they were stale).
-- Redeploy the previous process_entry_seo_metadata_jobs and
-- process_entry_content_jobs first, or their ticks will error calling it.
-- ============================================================

do $$
begin
  if not exists (select 1 from pg_proc where proname = 'reconcile_stale_ai_bulk_runs') then
    raise exception 'ABORT: reconcile_stale_ai_bulk_runs does not exist — nothing to roll back';
  end if;
end $$;

drop function public.reconcile_stale_ai_bulk_runs();

do $$
begin
  if exists (select 1 from pg_proc where proname = 'reconcile_stale_ai_bulk_runs') then
    raise exception 'VERIFY FAILED: function still exists';
  end if;
  raise notice 'ROLLBACK VERIFIED';
end $$;
