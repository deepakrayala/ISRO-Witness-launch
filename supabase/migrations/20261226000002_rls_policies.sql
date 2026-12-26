-- LaunchAlert: Row Level Security (RLS) Policies
-- All monitoring tables are read-only for clients; mutations happen exclusively
-- via Supabase Edge Functions using the server-side service role key.

alter table public.profiles enable row level security;
alter table public.missions enable row level security;
alter table public.mission_date_history enable row level security;
alter table public.launch_sources enable row level security;
alter table public.registration_status enable row level security;
alter table public.registration_status_history enable row level security;
alter table public.registration_alerts enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.notification_history enable row level security;
alter table public.monitoring_logs enable row level security;

-- Public read-only launch catalog & status
create policy "Public read missions"
  on public.missions for select
  using (true);

create policy "Public read mission date history"
  on public.mission_date_history for select
  using (true);

create policy "Public read launch sources"
  on public.launch_sources for select
  using (true);

create policy "Public read registration status"
  on public.registration_status for select
  using (true);

create policy "Public read registration status history"
  on public.registration_status_history for select
  using (true);

-- monitoring_logs: restricted strictly to trusted backend (service_role)
-- Prevents anonymous or ordinary authenticated users from reading internal errors.
create policy "Service role read monitoring logs"
  on public.monitoring_logs for select
  to service_role
  using (true);

-- profiles: users can only read/update their own profile
create policy "Users read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- registration_alerts: user-isolated CRUD
create policy "Users read own registration alerts"
  on public.registration_alerts for select
  using (auth.uid() = user_id);

create policy "Users insert own registration alerts"
  on public.registration_alerts for insert
  with check (auth.uid() = user_id);

create policy "Users update own registration alerts"
  on public.registration_alerts for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users delete own registration alerts"
  on public.registration_alerts for delete
  using (auth.uid() = user_id);

-- push_subscriptions: user-isolated CRUD
create policy "Users read own push subscriptions"
  on public.push_subscriptions for select
  using (auth.uid() = user_id);

create policy "Users insert own push subscriptions"
  on public.push_subscriptions for insert
  with check (auth.uid() = user_id);

create policy "Users update own push subscriptions"
  on public.push_subscriptions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users delete own push subscriptions"
  on public.push_subscriptions for delete
  using (auth.uid() = user_id);

-- notification_preferences: user-isolated CRUD
create policy "Users read own notification preferences"
  on public.notification_preferences for select
  using (auth.uid() = user_id);

create policy "Users insert own notification preferences"
  on public.notification_preferences for insert
  with check (auth.uid() = user_id);

create policy "Users update own notification preferences"
  on public.notification_preferences for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- notification_history: users can only read their own history
create policy "Users read own notification history"
  on public.notification_history for select
  using (auth.uid() = user_id);
