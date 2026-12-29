-- BEGIN; <rollback> ROLLBACK; rehearse first. Leaves all customer rows intact.
-- Only remove this guard if equivalent protection is in place.
drop trigger if exists protect_plan_assignment on public.clients;
drop function if exists public.protect_plan_assignment();
-- Verify unchanged counts, RLS and zero orphaned plan assignments.
