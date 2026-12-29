-- Migration: 20261229111500_plan_beta_access
-- Description: Add optional per-plan beta choices behind customer exceptions.
-- Affected tables: plan_beta_access (new), existing access data read only.
-- Rollback: _20261229111500_plan_beta_access.rollback.sql
-- Author: Codex, 2026-12-29
-- Dry run: BEGIN; <entire migration including verification> ROLLBACK;
-- Compare counts, RLS and orphans before and after, including override rows.

do $$
begin
  if to_regclass('public.plan_beta_access') is not null or
     exists (select 1 from public.clients c left join public.plans p on p.key=c.plan_key where p.key is null)
  then raise exception 'Unexpected beta schema or orphan plan'; end if;
end $$;

create table public.plan_beta_access (
  id uuid primary key default gen_random_uuid(),
  plan_key text not null references public.plans(key),
  flag_key text not null references public.feature_flags(key),
  enabled boolean not null,
  updated_at timestamptz not null default now(),
  unique(plan_key, flag_key)
);
alter table public.plan_beta_access enable row level security;
revoke all on public.plan_beta_access from public, anon, authenticated;
grant select, insert, update, delete on public.plan_beta_access to authenticated;
grant select on public.plan_beta_access to service_role;
create policy plan_beta_admin on public.plan_beta_access for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- No customer data copied. Invoker mode respects all underlying table policies.
create view public.effective_beta_access with (security_invoker=true) as
select c.id as client_id, f.key as flag_key,
       coalesce(o.enabled, b.enabled, f.default_enabled) as enabled
from public.clients c cross join public.feature_flags f
left join public.feature_flag_overrides o on o.client_id=c.id and o.flag_key=f.key
left join public.plan_beta_access b on b.plan_key=c.plan_key and b.flag_key=f.key;
revoke all on public.effective_beta_access from public, anon, authenticated;
grant select on public.effective_beta_access to authenticated, service_role;

-- Preserve signatures, grants, staff bypasses, roles, workspace and run checks.
-- Only substitute the existing flag read in the seven known readers.
do $$
declare r record; changed integer := 0;
begin
  for r in select pg_get_functiondef(oid) as ddl from pg_proc
    where pronamespace='public'::regnamespace and prokind='f'
      and proname in ('get_my_feature_flags','benchmark_workspace','benchmark_delivery',
        'benchmark_execution','benchmark_methods','benchmark_review','benchmark_worker')
      and position('public.feature_flag_overrides' in prosrc)>0
  loop
    execute replace(r.ddl,'public.feature_flag_overrides','public.effective_beta_access');
    changed := changed + 1;
  end loop;
  if changed <> 7 then raise exception 'Unexpected beta reader set (%)',changed; end if;
end $$;

-- Post-migration verification: zero changes, one decision per customer/flag, RLS on.
do $$
begin
  if not (select relrowsecurity from pg_class where oid='public.plan_beta_access'::regclass)
    or (select count(*) from public.effective_beta_access) <>
       (select count(*) from public.clients cross join public.feature_flags)
    or exists (select 1 from public.effective_beta_access e
      join public.feature_flags f on f.key=e.flag_key
      left join public.feature_flag_overrides o using(client_id,flag_key)
      where e.enabled is distinct from coalesce(o.enabled,f.default_enabled))
  then raise exception 'Unexpected beta access change'; end if;
end $$;
-- Integrity checklist: compare clients, contacts, maps, listings, directories,
-- entries, plans, plan_features, both exception tables and flags. Check RLS
-- and client/plan, map/client, listing/map, entry/directory and flag orphans.
