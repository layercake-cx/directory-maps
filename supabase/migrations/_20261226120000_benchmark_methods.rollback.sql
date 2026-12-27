-- Dry run in BEGIN; ... ROLLBACK; compare counts on all three new tables.
-- Disable Phase 2 and keep drafts, version history, grants and previews for recovery.
revoke execute on function public.benchmark_methods(text,text,jsonb) from authenticated;
-- Verify has_function_privilege('authenticated','public.benchmark_methods(text,text,jsonb)','execute') is false.
