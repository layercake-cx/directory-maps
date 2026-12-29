-- Dry run: BEGIN; <rollback body> ROLLBACK;
-- Restore the earlier frontend first. Preserve plan decisions for review.
-- Keep the read view available for deployed Edge Functions with legacy semantics.
do $$
declare r record; changed integer := 0;
begin
  for r in select pg_get_functiondef(oid) as ddl from pg_proc
    where pronamespace='public'::regnamespace and prokind='f'
      and proname in ('get_my_feature_flags','benchmark_workspace','benchmark_delivery',
        'benchmark_execution','benchmark_methods','benchmark_review','benchmark_worker')
      and position('public.effective_beta_access' in prosrc)>0
  loop
    execute replace(r.ddl,'public.effective_beta_access','public.feature_flag_overrides');
    changed := changed + 1;
  end loop;
  if changed <> 7 then raise exception 'Unexpected beta reader set (%)',changed; end if;
end $$;
create or replace view public.effective_beta_access with (security_invoker=true) as
select c.id as client_id, f.key as flag_key, coalesce(o.enabled, f.default_enabled) as enabled
from public.clients c cross join public.feature_flags f
left join public.feature_flag_overrides o on o.client_id=c.id and o.flag_key=f.key;
revoke all on public.plan_beta_access from authenticated, service_role;
-- Verify unchanged customer and exception counts, RLS and zero orphans.
