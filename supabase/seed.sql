-- LaunchAlert: Mock / Test Seed Data
-- Use this file to test database queries, RLS, and Edge Function logic
-- BEFORE enabling live external monitoring.
-- All records are explicitly flagged with is_mock_data = true.

insert into public.missions (
  mission_name,
  slug,
  launch_vehicle,
  payload,
  launch_site,
  expected_launch_date,
  expected_launch_window,
  launch_time,
  date_confidence,
  mission_status,
  description,
  has_source_disagreement,
  disagreement_summary,
  is_mock_data
) values
(
  '[SAMPLE] PSLV Earth Observation Demo',
  'sample-pslv-eo-demo',
  'PSLV-XL (Sample)',
  'Sample Earth Observation Satellite',
  'SDSC SHAR, Sriharikota',
  (current_date + interval '12 days')::date,
  'Sample Target Date (Mock)',
  timezone('utc', now()) + interval '12 days 5 hours',
  'OFFICIAL_TARGET',
  'upcoming',
  'Clearly labelled test record for validating Supabase queries, RLS, and UI rendering before live monitoring begins.',
  false,
  null,
  true
),
(
  '[SAMPLE] LVM3 Heavy-Lift Demo',
  'sample-lvm3-comms-demo',
  'LVM3 (Sample)',
  'Sample Communications Payload',
  'SDSC SHAR, Sriharikota',
  null,
  'Window TBD (Sample Data)',
  null,
  'REPORTED',
  'upcoming',
  'Test record illustrating a mission with a reported window and source disagreement badge.',
  true,
  'Two mock sources report different tentative windows. Verify on official ISRO channels.',
  true
),
(
  '[SAMPLE] GSLV Navigation Demo',
  'sample-gslv-nav-demo',
  'GSLV Mk II (Sample)',
  'Sample Navigation Satellite',
  'SDSC SHAR, Sriharikota',
  null,
  'Postponed – Date TBD (Sample)',
  null,
  'UNKNOWN',
  'postponed',
  'Test record verifying postponed mission status filtering and archival display.',
  false,
  null,
  true
),
(
  '[SAMPLE] SSLV Tech Demonstrator',
  'sample-sslv-tech-demo',
  'SSLV (Sample)',
  'Sample Micro-Satellite Payload',
  'SDSC SHAR, Sriharikota',
  (current_date - interval '20 days')::date,
  'Completed (Sample Record)',
  timezone('utc', now()) - interval '20 days',
  'OFFICIAL_CONFIRMED',
  'completed',
  'Test record verifying completed mission archive.',
  false,
  null,
  true
)
on conflict (mission_name) do nothing;

-- Attach sample official reference sources
insert into public.launch_sources (
  mission_id,
  source_name,
  source_url,
  source_type,
  reported_launch_date,
  reported_launch_window,
  confidence_level,
  publication_date
)
select
  m.id,
  'ISRO Launch Missions (Reference)',
  'https://www.isro.gov.in/LaunchMissions.html',
  'isro_official',
  m.expected_launch_date,
  m.expected_launch_window,
  m.date_confidence,
  timezone('utc', now())
from public.missions m
where m.slug in ('sample-pslv-eo-demo', 'sample-sslv-tech-demo')
on conflict (mission_id, source_url) do nothing;

-- Attach sample registration status entries
insert into public.registration_status (
  mission_id,
  status,
  registration_url,
  opening_date,
  closing_date,
  evidence_url
)
select
  m.id,
  case
    when m.slug = 'sample-pslv-eo-demo' then 'UNKNOWN'
    when m.slug = 'sample-sslv-tech-demo' then 'CLOSED'
    else 'NOT_YET_OPEN'
  end,
  'https://lvg.shar.gov.in/VSCREGISTRATION/index.jsp',
  null,
  null,
  'https://lvg.shar.gov.in/VSCREGISTRATION/index.jsp'
from public.missions m
on conflict (mission_id) do nothing;

-- Sample monitoring log entry
insert into public.monitoring_logs (source_name, check_status, error_message)
values (
  'seed-mock-check',
  'SUCCESS',
  'Mock seed loaded cleanly. Live external monitoring not yet enabled.'
);
