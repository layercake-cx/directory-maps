-- Dry run: BEGIN; [whole file] ROLLBACK;
-- Disable access without deleting uploaded versions. Revert the frontend with this rollback.
revoke execute on function public.benchmark_library(text,text,jsonb) from authenticated,anon,public;
do $$ begin
 if has_function_privilege('authenticated','public.benchmark_library(text,text,jsonb)','execute')
 then raise exception 'Library still accessible'; end if;
end $$;
-- Recovery after verification: grant execute on function public.benchmark_library(text,text,jsonb) to authenticated;
