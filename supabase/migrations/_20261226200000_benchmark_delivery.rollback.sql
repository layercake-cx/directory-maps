-- BEGIN; rehearse this revoke and check has_function_privilege before ROLLBACK.
-- Pause outstanding late runs using execution controls first. Retain audit and reports.
revoke execute on function public.benchmark_delivery(text,jsonb) from authenticated;
