-- LaunchAlert: Sanitized Monitoring Health Summary Table
-- Resolves dashboard monitoring status display without weakening RLS on monitoring_logs.
--
-- Security guarantees:
-- 1. public.monitoring_logs remains strictly restricted to service_role.
-- 2. public.monitoring_status stores NO error messages, stack traces, secrets,
--    request headers, or sensitive backend details.
-- 3. Authenticated users get read-only SELECT access; anonymous users get NONE.
-- 4. Only the backend (service_role / trigger from monitoring_logs) can write.

create table if not exists public.monitoring_status (
  source_name text primary key,
  health_status text not null default 'IDLE' check (
    health_status in ('HEALTHY', 'DEGRADED', 'UNAVAILABLE', 'IDLE')
  ),
  last_checked_at timestamptz not null default timezone('utc', now()),
  last_success_at timestamptz,
  next_scheduled_check_at timestamptz
);

create index if not exists idx_monitoring_status_last_checked
  on public.monitoring_status (last_checked_at desc);

alter table public.monitoring_status enable row level security;

-- Read-only access strictly for authenticated users (and service_role)
create policy "Authenticated users read sanitized monitoring status"
  on public.monitoring_status for select
  to authenticated
  using (true);

create policy "Service role manage monitoring status"
  on public.monitoring_status for all
  to service_role
  using (true)
  with check (true);

-- Explicit table-level privilege hardening
revoke all on table public.monitoring_status from public, anon;
grant select on table public.monitoring_status to authenticated;
grant all on table public.monitoring_status to service_role;

-- Trigger that projects safe summary fields whenever backend writes to monitoring_logs.
-- Deliberately ignores error_message and never exposes internal details.
create or replace function public.sync_monitoring_status_from_log()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_health text;
begin
  v_health := case new.check_status
    when 'SUCCESS' then 'HEALTHY'
    when 'WARNING' then 'DEGRADED'
    when 'ERROR' then 'UNAVAILABLE'
    else 'IDLE'
  end;

  insert into public.monitoring_status (
    source_name,
    health_status,
    last_checked_at,
    last_success_at
  )
  values (
    new.source_name,
    v_health,
    new.checked_at,
    case when new.check_status = 'SUCCESS' then new.checked_at else null end
  )
  on conflict (source_name) do update set
    health_status = case
      when excluded.last_checked_at >= public.monitoring_status.last_checked_at
        then excluded.health_status
      else public.monitoring_status.health_status
    end,
    last_checked_at = greatest(
      public.monitoring_status.last_checked_at,
      excluded.last_checked_at
    ),
    next_scheduled_check_at = case
      when excluded.last_checked_at >= public.monitoring_status.last_checked_at
        then coalesce(
          excluded.next_scheduled_check_at,
          public.monitoring_status.next_scheduled_check_at
        )
      else public.monitoring_status.next_scheduled_check_at
    end,
    last_success_at = case
      when new.check_status = 'SUCCESS'
        and (
          public.monitoring_status.last_success_at is null
          or excluded.last_success_at > public.monitoring_status.last_success_at
        )
        then excluded.last_success_at
      else public.monitoring_status.last_success_at
    end;

  return new;
end;
$$;

revoke all on function public.sync_monitoring_status_from_log()
  from public, anon, authenticated;

grant execute on function public.sync_monitoring_status_from_log()
  to postgres, service_role;

drop trigger if exists trg_sync_monitoring_status on public.monitoring_logs;
create trigger trg_sync_monitoring_status
after insert on public.monitoring_logs
for each row execute function public.sync_monitoring_status_from_log();

-- Enable Realtime on sanitized monitoring_status (safe fields only)
do $$
begin
  alter publication supabase_realtime add table public.monitoring_status;
exception when duplicate_object then null;
end $$;
