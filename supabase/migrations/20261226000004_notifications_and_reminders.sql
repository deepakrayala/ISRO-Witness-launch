-- LaunchAlert Phase 3: Production Push Notifications & Reminder Scheduler
-- Adds atomic reminder claiming (FOR UPDATE SKIP LOCKED), token health tracking,
-- automatic stop-condition triggers, and the 5-minute process-reminders cron job.

-- Track active/invalid status on FCM device tokens
alter table public.push_subscriptions
  add column if not exists is_active boolean not null default true,
  add column if not exists last_error text,
  add column if not exists last_seen_at timestamptz not null default timezone('utc', now());

create index if not exists idx_push_subscriptions_active
  on public.push_subscriptions (user_id, is_active);

-- Atomic execution lock column for reminder claiming
alter table public.registration_alerts
  add column if not exists locked_until timestamptz;

create index if not exists idx_registration_alerts_due
  on public.registration_alerts (alert_status, next_reminder_at)
  where alert_status = 'ACTIVE' and acknowledged = false and registered = false;

-- Transaction-safe reminder claimer (prevents duplicate sends under concurrent cron runs)
create or replace function public.claim_due_reminders(batch_limit integer default 50)
returns table (
  alert_id uuid,
  user_id uuid,
  mission_id uuid,
  mission_name text,
  mission_slug text,
  mission_status text,
  registration_status text,
  registration_url text,
  reminder_count integer,
  reminder_interval_hours integer,
  push_enabled boolean,
  repeat_reminders_enabled boolean
)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  with due as (
    select ra.id
    from public.registration_alerts ra
    join public.missions m on m.id = ra.mission_id
    join public.registration_status rs on rs.mission_id = ra.mission_id
    left join public.notification_preferences np on np.user_id = ra.user_id
    where ra.alert_status = 'ACTIVE'
      and ra.acknowledged = false
      and ra.registered = false
      and ra.next_reminder_at is not null
      and ra.next_reminder_at <= timezone('utc', now())
      and (ra.locked_until is null or ra.locked_until < timezone('utc', now()))
      and rs.status = 'OPEN'
      and m.mission_status not in ('cancelled', 'completed')
      and coalesce(np.push_enabled, false) = true
      and coalesce(np.repeat_reminders_enabled, true) = true
    order by ra.next_reminder_at asc
    limit batch_limit
    for update of ra skip locked
  ),
  locked as (
    update public.registration_alerts ra
    set locked_until = timezone('utc', now()) + interval '5 minutes'
    from due
    where ra.id = due.id
    returning ra.*
  )
  select
    l.id as alert_id,
    l.user_id,
    l.mission_id,
    m.mission_name,
    m.slug as mission_slug,
    m.mission_status,
    rs.status as registration_status,
    rs.registration_url,
    l.reminder_count,
    coalesce(np.reminder_interval_hours, 48) as reminder_interval_hours,
    coalesce(np.push_enabled, false) as push_enabled,
    coalesce(np.repeat_reminders_enabled, true) as repeat_reminders_enabled
  from locked l
  join public.missions m on m.id = l.mission_id
  join public.registration_status rs on rs.mission_id = l.mission_id
  left join public.notification_preferences np on np.user_id = l.user_id;
end;
$$;

-- Restrict reminder claiming strictly to server-side Edge Functions (service_role)
revoke all on function public.claim_due_reminders(integer)
  from public, anon, authenticated;

grant execute on function public.claim_due_reminders(integer)
  to service_role;

-- Automatically stop all active reminders when official registration closes
create or replace function public.stop_alerts_on_registration_close()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'CLOSED' and (old.status is distinct from 'CLOSED') then
    update public.registration_alerts
    set
      alert_status = 'CLOSED',
      next_reminder_at = null,
      locked_until = null
    where mission_id = new.mission_id
      and alert_status = 'ACTIVE';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_stop_alerts_on_reg_close on public.registration_status;
create trigger trg_stop_alerts_on_reg_close
after update on public.registration_status
for each row execute function public.stop_alerts_on_registration_close();

-- Automatically stop all active reminders when a mission is cancelled or completed
create or replace function public.stop_alerts_on_mission_end()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.mission_status in ('cancelled', 'completed')
     and (old.mission_status is distinct from new.mission_status) then
    update public.registration_alerts
    set
      alert_status = 'CLOSED',
      next_reminder_at = null,
      locked_until = null
    where mission_id = new.id
      and alert_status = 'ACTIVE';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_stop_alerts_on_mission_end on public.missions;
create trigger trg_stop_alerts_on_mission_end
after update on public.missions
for each row execute function public.stop_alerts_on_mission_end();

-- Schedule process-reminders every 5 minutes via Supabase Cron
do $$
begin
  perform cron.unschedule(jobid)
  from cron.job
  where jobname = 'launchalert-process-reminders';
exception when others then null;
end $$;

select cron.schedule(
  'launchalert-process-reminders',
  '*/5 * * * *',
  $$select public.invoke_edge_function('process-reminders');$$
);
