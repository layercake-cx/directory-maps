-- Rehearse with BEGIN; <body> ROLLBACK;
-- Check invitation counts, RLS and client links before and after.
drop function if exists public.admin_pending_invites(text);
