-- Migration: 20261229125000_admin_pending_invites
-- Description: Return only pending seat reservations to platform admins.
-- Affected tables: invitations (read only). Author: Codex, 2026-12-29
-- Rollback: _20261229125000_admin_pending_invites.rollback.sql
-- Dry run: BEGIN; <migration body and verification> ROLLBACK;
-- Before/after: compare clients, contacts, invitations, maps and listings counts,
-- RLS status and orphan client links. No existing policy or grant changes.
do $$
begin
  if not (select relrowsecurity from pg_class where oid='public.invitations'::regclass)
     or exists(select 1 from public.invitations i left join public.clients c on c.id=i.client_id where c.id is null)
  then raise exception 'Check invitations RLS and client links'; end if;
end $$;

create function public.admin_pending_invites(p_client_id text) returns bigint
language plpgsql stable security definer set search_path = '' as $$
begin
  if not coalesce(public.is_admin(), false) then
    raise exception 'Platform admin required' using errcode='42501';
  end if;
  return (select count(*) from public.invitations i
          where i.client_id=p_client_id and i.accepted_at is null and i.expires_at>now());
end $$;
revoke all on function public.admin_pending_invites(text) from public, anon, authenticated;
grant execute on function public.admin_pending_invites(text) to authenticated;

-- Post-migration verification.
do $$
begin
  if has_function_privilege('anon','public.admin_pending_invites(text)','execute')
    or not has_function_privilege('authenticated','public.admin_pending_invites(text)','execute')
  then raise exception 'Unexpected function grants'; end if;
end $$;
