-- ISRO Launch: Safe Table SELECT Grants & Extended Mission Statuses
--
-- Fixes "permission denied for table ..." errors without weakening RLS or
-- granting any INSERT/UPDATE/DELETE/ALL privileges to anon/public users.
-- Does NOT drop tables, delete records, or weaken monitoring_logs security.

-- 1. Schema usage
grant usage on schema public to anon, authenticated;

-- 2. Public read-only catalog tables (SELECT ONLY, RLS USING (true) already applied)
grant select on table public.missions to anon, authenticated;
grant select on table public.launch_sources to anon, authenticated;
grant select on table public.registration_status to anon, authenticated;
grant select on table public.registration_status_history to anon, authenticated;
grant select on table public.mission_date_history to anon, authenticated;

-- 3. Authenticated user-owned tables (strictly isolated by existing auth.uid() RLS policies)
grant select, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.registration_alerts to authenticated;
grant select, insert, update, delete on table public.push_subscriptions to authenticated;
grant select, insert, update on table public.notification_preferences to authenticated;
grant select on table public.notification_history to authenticated;

-- 4. Keep monitoring_logs strictly service_role only; monitoring_status read-only for authenticated
revoke all on table public.monitoring_logs from public, anon, authenticated;
grant select on table public.monitoring_status to authenticated;

-- 5. Safely extend missions.mission_status CHECK constraint to support all real-world states
--    (No rows deleted, no tables recreated)
alter table public.missions
  drop constraint if exists missions_mission_status_check;

alter table public.missions
  add constraint missions_mission_status_check check (
    mission_status in (
      'upcoming',
      'completed',
      'postponed',
      'delayed',
      'cancelled',
      'in_progress',
      'unknown'
    )
  );
