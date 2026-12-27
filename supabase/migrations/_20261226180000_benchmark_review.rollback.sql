-- Dry run: BEGIN; [file] ROLLBACK; compare review and approval counts.
-- Disable review while preserving all decision and report history.
revoke execute on function public.benchmark_review(text,text,jsonb) from authenticated;
-- Verify has_function_privilege('authenticated','public.benchmark_review(text,text,jsonb)','execute') is false.
