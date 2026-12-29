-- Migration: 20261229113000_protect_plan_assignment
-- Description: Keep commercial plan assignment out of customer profile edits.
-- Affected tables: clients (trigger only). Author: Codex, 2026-12-29
-- Rollback: _20261229113000_protect_plan_assignment.rollback.sql
-- Dry run: BEGIN; <migration body and verification> ROLLBACK;
-- Check clients, plans and related counts, RLS and orphans before and after.
do $$
begin
  if not (select relrowsecurity from pg_class where oid='public.clients'::regclass)
    or exists(select 1 from public.clients c left join public.plans p on c.plan_key=p.key where p.key is null)
  then raise exception 'Check clients RLS and plan assignments'; end if;
end $$;

create function public.protect_plan_assignment() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if current_user in ('authenticated','anon') then
    if (case when tg_op='INSERT' then new.plan_key is distinct from 'standard'
             else old.plan_key is distinct from new.plan_key end)
       and not coalesce(public.is_admin(),false) then
      raise exception 'Platform admin required to assign a plan' using errcode='42501';
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.protect_plan_assignment() from public, anon, authenticated;
create trigger protect_plan_assignment before insert or update of plan_key on public.clients
for each row execute function public.protect_plan_assignment();

-- Post-migration verification. Existing grants, policies and rows are unchanged.
do $$
begin
  if not exists(select 1 from pg_trigger where tgrelid='public.clients'::regclass
      and tgname='protect_plan_assignment' and tgenabled='O')
  then raise exception 'Missing plan assignment guard'; end if;
end $$;
-- Recheck counts, RLS and orphaned client plans, map, listing, directory and flag links.
