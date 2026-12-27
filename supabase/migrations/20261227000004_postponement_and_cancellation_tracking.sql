-- ISRO Launch: Postponement, Repeated Delay & Cancellation Tracking
-- Non-destructive additive migration. Preserves all existing missions, users,
-- push subscriptions, notification history, and Cron schedules.

-- 1. Extend public.missions with postponement & cancellation metadata
alter table public.missions
  add column if not exists original_launch_date date,
  add column if not exists original_launch_window text,
  add column if not exists postponement_count integer not null default 0 check (postponement_count >= 0),
  add column if not exists latest_postponement_reason text,
  add column if not exists cancellation_verified boolean not null default false,
  add column if not exists cancellation_reason text,
  add column if not exists cancellation_announced_at timestamptz,
  add column if not exists cancellation_source_url text,
  add column if not exists status_verification_level text not null default 'UNKNOWN' check (
    status_verification_level in ('OFFICIAL_CONFIRMED', 'REPORTED', 'UNKNOWN')
  );

-- 2. Distinct postponement history with idempotent event_key deduplication
create table if not exists public.mission_postponements (
  id uuid primary key default gen_random_uuid(),
  mission_id uuid not null references public.missions (id) on delete cascade,
  event_key text not null unique,
  previous_date date,
  previous_window text,
  new_date date,
  new_window text,
  reason text,
  source_name text,
  source_url text,
  verification_level text not null default 'REPORTED' check (
    verification_level in ('OFFICIAL_CONFIRMED', 'REPORTED')
  ),
  publication_date timestamptz,
  detected_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_mission_postponements_mission
  on public.mission_postponements (mission_id, detected_at desc);

alter table public.mission_postponements enable row level security;

create policy "Public read mission postponements"
  on public.mission_postponements for select
  using (true);

grant select on table public.mission_postponements to anon, authenticated;
grant all on table public.mission_postponements to service_role;

-- 3. Optional mission-status notification preferences (defaults OFF so existing behavior is unchanged)
alter table public.notification_preferences
  add column if not exists notify_on_postponement boolean not null default false,
  add column if not exists notify_on_delay boolean not null default false,
  add column if not exists notify_on_cancellation boolean not null default false,
  add column if not exists notify_on_revised_date boolean not null default false;
