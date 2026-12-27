-- Dry run in BEGIN; ... ROLLBACK; verify unchanged run, attempt and task counts.
-- Pause all dispatch. Drain leases and reconcile charges before disabling access.
update public.benchmark_runs set state='paused' where state='running';
do $$ begin
 if exists(select 1 from public.benchmark_runs where held>0) then
  raise exception 'Pause in the console and drain/reconcile active attempts before rollback';
 end if;
end $$;
select cron.unschedule('benchmark-dispatch');
revoke execute on function public.benchmark_worker(text,jsonb) from service_role;
revoke execute on function public.benchmark_execution(text,text,jsonb) from authenticated;
-- Preserve frozen inputs and guards. Verify zero active jobs and no outstanding reservations.
