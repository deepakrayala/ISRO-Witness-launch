-- ISRO Launch: Configure Automated 2-Hour Monitoring Cycle (24/7)
--
-- Reuses the exact existing Cron job names (unschedules first to avoid duplicates).
-- Preserves all security settings (invoke_edge_function & claim_due_reminders remain locked down).
-- Preserves the 5-minute process-reminders schedule for timely 48-hour reminders.

do $$
declare
  j text;
begin
  foreach j in array array[
    'launchalert-monitor-launches',
    'launchalert-discover-news',
    'launchalert-verify-sources',
    'launchalert-monitor-registration',
    'launchalert-update-status'
  ] loop
    perform cron.unschedule(jobid)
    from cron.job
    where jobname = j;
  end loop;
end $$;

-- Step 1 (HH:00 every 2 hours): Check official ISRO / Timeline / SDSC SHAR / DoS / PIB sources
select cron.schedule(
  'launchalert-monitor-launches',
  '0 */2 * * *',
  $$select public.invoke_edge_function('monitor-launches');$$
);

-- Step 2 (HH:05 every 2 hours): Discover news & tentative launch windows via trusted search
select cron.schedule(
  'launchalert-discover-news',
  '5 */2 * * *',
  $$select public.invoke_edge_function('discover-news');$$
);

-- Step 3 (HH:10 every 2 hours): Verify sources, prioritize official dates & flag disagreements
select cron.schedule(
  'launchalert-verify-sources',
  '10 */2 * * *',
  $$select public.invoke_edge_function('verify-launch-sources');$$
);

-- Step 4 (HH:15 every 2 hours): Scan official SDSC SHAR Launch View Gallery portal
select cron.schedule(
  'launchalert-monitor-registration',
  '15 */2 * * *',
  $$select public.invoke_edge_function('monitor-registration');$$
);

-- Step 5 (HH:20 every 2 hours): Archive confirmed completed launches & close stale alerts
select cron.schedule(
  'launchalert-update-status',
  '20 */2 * * *',
  $$select public.invoke_edge_function('update-mission-status');$$
);
