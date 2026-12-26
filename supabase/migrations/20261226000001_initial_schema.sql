-- LaunchAlert: Initial PostgreSQL Schema
-- Phase 2: Supabase Integration

create extension if not exists "pgcrypto";

-- Helper trigger for updated_at columns
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default timezone('utc', now())
);

-- 2. missions
create table if not exists public.missions (
  id uuid primary key default gen_random_uuid(),
  mission_name text not null,
  slug text not null unique,
  launch_vehicle text not null,
  payload text,
  launch_site text not null default 'SDSC SHAR, Sriharikota',
  expected_launch_date date,
  expected_launch_window text,
  launch_time timestamptz,
  date_confidence text not null default 'UNKNOWN' check (
    date_confidence in (
      'OFFICIAL_CONFIRMED',
      'OFFICIAL_TARGET',
      'REPORTED',
      'ESTIMATED',
      'UNKNOWN'
    )
  ),
  mission_status text not null default 'upcoming' check (
    mission_status in ('upcoming', 'completed', 'postponed', 'cancelled')
  ),
  description text,
  has_source_disagreement boolean not null default false,
  disagreement_summary text,
  is_mock_data boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint missions_name_unique unique (mission_name)
);

create index if not exists idx_missions_status on public.missions (mission_status);
create index if not exists idx_missions_expected_date on public.missions (expected_launch_date);
create index if not exists idx_missions_confidence on public.missions (date_confidence);

create trigger trg_missions_updated_at
before update on public.missions
for each row execute function public.set_updated_at();

-- Date change history table (audit trail required by verification rules)
create table if not exists public.mission_date_history (
  id uuid primary key default gen_random_uuid(),
  mission_id uuid not null references public.missions (id) on delete cascade,
  previous_date date,
  new_date date,
  previous_window text,
  new_window text,
  previous_confidence text,
  new_confidence text not null,
  source_url text,
  reason text,
  changed_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_mission_date_history_mission on public.mission_date_history (mission_id, changed_at desc);

-- 3. launch_sources
create table if not exists public.launch_sources (
  id uuid primary key default gen_random_uuid(),
  mission_id uuid not null references public.missions (id) on delete cascade,
  source_name text not null,
  source_url text not null,
  source_type text not null check (
    source_type in (
      'isro_official',
      'sdsc_shar',
      'lvg_portal',
      'dos_official',
      'pib_official',
      'news_media'
    )
  ),
  reported_launch_date date,
  reported_launch_window text,
  confidence_level text not null default 'UNKNOWN' check (
    confidence_level in (
      'OFFICIAL_CONFIRMED',
      'OFFICIAL_TARGET',
      'REPORTED',
      'ESTIMATED',
      'UNKNOWN'
    )
  ),
  publication_date timestamptz,
  last_verified_at timestamptz not null default timezone('utc', now()),
  constraint launch_sources_mission_url_unique unique (mission_id, source_url)
);

create index if not exists idx_launch_sources_mission on public.launch_sources (mission_id);
create index if not exists idx_launch_sources_type on public.launch_sources (source_type);

-- 4. registration_status
create table if not exists public.registration_status (
  id uuid primary key default gen_random_uuid(),
  mission_id uuid not null unique references public.missions (id) on delete cascade,
  status text not null default 'UNKNOWN' check (
    status in ('OPEN', 'CLOSED', 'NOT_YET_OPEN', 'UNKNOWN')
  ),
  registration_url text not null default 'https://lvg.shar.gov.in/VSCREGISTRATION/index.jsp',
  opening_date timestamptz,
  closing_date timestamptz,
  last_checked_at timestamptz not null default timezone('utc', now()),
  evidence_url text
);

create index if not exists idx_registration_status_status on public.registration_status (status);

-- Registration status transition history
create table if not exists public.registration_status_history (
  id uuid primary key default gen_random_uuid(),
  mission_id uuid not null references public.missions (id) on delete cascade,
  previous_status text,
  new_status text not null check (
    new_status in ('OPEN', 'CLOSED', 'NOT_YET_OPEN', 'UNKNOWN')
  ),
  evidence_url text,
  note text,
  changed_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_reg_history_mission on public.registration_status_history (mission_id, changed_at desc);

-- 5. registration_alerts
create table if not exists public.registration_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  mission_id uuid not null references public.missions (id) on delete cascade,
  alert_status text not null default 'ACTIVE' check (
    alert_status in ('ACTIVE', 'ACKNOWLEDGED', 'REGISTERED', 'CLOSED')
  ),
  acknowledged boolean not null default false,
  registered boolean not null default false,
  first_notification_at timestamptz,
  next_reminder_at timestamptz,
  reminder_count integer not null default 0 check (reminder_count >= 0),
  constraint registration_alerts_user_mission_unique unique (user_id, mission_id)
);

create index if not exists idx_registration_alerts_user on public.registration_alerts (user_id, alert_status);
create index if not exists idx_registration_alerts_next_reminder on public.registration_alerts (next_reminder_at);

-- 6. push_subscriptions
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  device_token text not null,
  device_name text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint push_subscriptions_token_unique unique (device_token)
);

create index if not exists idx_push_subscriptions_user on public.push_subscriptions (user_id);

create trigger trg_push_subscriptions_updated_at
before update on public.push_subscriptions
for each row execute function public.set_updated_at();

-- 7. notification_preferences
create table if not exists public.notification_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  push_enabled boolean not null default false,
  repeat_reminders_enabled boolean not null default true,
  reminder_interval_hours integer not null default 48 check (reminder_interval_hours >= 1 and reminder_interval_hours <= 168)
);

-- 8. notification_history
create table if not exists public.notification_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  mission_id uuid references public.missions (id) on delete set null,
  notification_type text not null,
  sent_at timestamptz not null default timezone('utc', now()),
  delivery_status text not null check (
    delivery_status in ('PENDING', 'SENT', 'DELIVERED', 'FAILED', 'SKIPPED')
  ),
  unique_event_id text not null unique
);

create index if not exists idx_notification_history_user on public.notification_history (user_id, sent_at desc);

-- 9. monitoring_logs
create table if not exists public.monitoring_logs (
  id uuid primary key default gen_random_uuid(),
  source_name text not null,
  check_status text not null check (
    check_status in ('SUCCESS', 'WARNING', 'ERROR', 'SKIPPED')
  ),
  error_message text,
  checked_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_monitoring_logs_source on public.monitoring_logs (source_name, checked_at desc);
create index if not exists idx_monitoring_logs_checked_at on public.monitoring_logs (checked_at desc);

-- Automatic profile & default preference provisioning on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, coalesce(new.email, new.id::text || '@unknown.local'))
  on conflict (id) do nothing;

  insert into public.notification_preferences (
    user_id,
    push_enabled,
    repeat_reminders_enabled,
    reminder_interval_hours
  )
  values (new.id, false, true, 48)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Enable Supabase Realtime for live dashboard updates
do $$
begin
  alter publication supabase_realtime add table public.missions;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.registration_status;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.monitoring_logs;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.registration_alerts;
exception when duplicate_object then null;
end $$;
