-- Reversible shutdown preserves all drafts. Dry run in BEGIN; ... ROLLBACK;
-- Record counts for all three benchmark tables before and after. Expect no row changes.
revoke execute on function public.benchmark_workspace(text,text,jsonb) from authenticated;
update public.feature_flag_overrides set enabled=false where flag_key='benchmarks';
-- Verify has_function_privilege('authenticated','public.benchmark_workspace(text,text,jsonb)','execute') is false.
