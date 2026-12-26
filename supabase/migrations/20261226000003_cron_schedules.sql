-- LaunchAlert: Supabase Cron Schedules for Background Monitoring
--
-- PREREQUISITE: Before running or enabling these jobs, store these secrets
-- in Supabase Vault (Dashboard -> Project Settings -> Vault) or via SQL:
--   select vault.create_secret('https://<PROJECT_REF>.supabase.co', 'project_url');
--   select vault.create_secret('<STRONG_RANDOM_CRON_SECRET>', 'cron_secret');
-- And set the matching Edge Function secret:
--   supabase secrets set CRON_SECRET=<STRONG_RANDOM_CRON_SECRET>

create extension if not exists pg_cron with schema extensions;
create extension if not exists pg_net with schema extensions;

-- Helper function that securely invokes a Supabase Edge Function via pg_net
create or replace function public.invoke_edge_function(function_name text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project_url text;
  v_cron_secret text;
begin
  select decrypted_secret into v_project_url
  from vault.decrypted_secrets
  where name = 'project_url'
  limit 1;

  select decrypted_secret into v_cron_secret
  from vault.decrypted_secrets
  where name = 'cron_secret'
  limit 1;

  if v_project_url is null or v_cron_secret is null then
    insert into public.monitoring_logs (source_name, check_status, error_message)
    values (
      'cron:' || function_name,
      'SKIPPED',
      'Vault secrets project_url or cron_secret are not configured.'
    );
    return;
  end if;

  perform net.http_post(
    url := rtrim(v_project_url, '/') || '/functions/v1/' || function_name,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', v_cron_secret
    ),
    body := jsonb_build_object('trigger', 'pg_cron', 'timestamp', timezone('utc', now()))
  );
end;
$$;

-- Restrict RPC execution strictly to pg_cron (postgres) and backend (service_role)
revoke all on function public.invoke_edge_function(text)
  from public, anon, authenticated;

grant execute on function public.invoke_edge_function(text)
  to postgres, service_role;

-- Remove existing jobs safely before recreating
do $$
declare
  j text;
begin
  foreach j in array array[
    'launchalert-monitor-launches',
    'launchalert-monitor-registration',
    'launchalert-discover-news',
    'launchalert-verify-sources',
    'launchalert-update-status'
  ] loop
    perform cron.unschedule(jobid)
    from cron.job
    where jobname = j;
  end loop;
end $$;

-- Official mission monitoring: every 15 minutes
select cron.schedule(
  'launchalert-monitor-launches',
  '*/15 * * * *',
  $$select public.invoke_edge_function('monitor-launches');$$
);

-- Registration portal monitoring: every 10 minutes
select cron.schedule(
  'launchalert-monitor-registration',
  '*/10 * * * *',
  $$select public.invoke_edge_function('monitor-registration');$$
);

-- News discovery: every 30 minutes
select cron.schedule(
  'launchalert-discover-news',
  '*/30 * * * *',
  $$select public.invoke_edge_function('discover-news');$$
);

-- Source verification & disagreement checks: every 30 minutes (offset by 5m)
select cron.schedule(
  'launchalert-verify-sources',
  '5,35 * * * *',
  $$select public.invoke_edge_function('verify-launch-sources');$$
);

-- Mission status rollup: every 15 minutes (offset by 2m)
select cron.schedule(
  'launchalert-update-status',
  '2,17,32,47 * * * *',
  $$select public.invoke_edge_function('update-mission-status');$$
);
