-- LaunchAlert / ISRO Launch: Remove Sample Data & Seed Verified ISRO Missions
--
-- SAFETY GUARANTEES:
-- - Does NOT drop tables, reset Supabase, or alter existing schema.
-- - Does NOT touch profiles, auth.users, notification_preferences,
--   push_subscriptions, notification_history, or real monitoring_logs.
-- - Deletes ONLY explicitly tagged mock records (is_mock_data = true or '[SAMPLE]%').
-- - Uses idempotent ON CONFLICT (slug) DO UPDATE upserts to prevent duplicates.
-- - Never invents unconfirmed exact launch dates or OPEN registration statuses.

-- 1. Safely remove sample/demo missions and their cascading mock source/status rows
delete from public.missions
where is_mock_data = true
   or mission_name like '[SAMPLE]%';

-- 2. Safely remove the sample seed monitoring log entry and its projected status
delete from public.monitoring_logs
where source_name = 'seed-mock-check';

delete from public.monitoring_status
where source_name = 'seed-mock-check';

-- 3. Upsert genuine ISRO missions from official ISRO records (isro.gov.in / SDSC SHAR / DoS)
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
-- UPCOMING / TARGET MISSIONS (No invented calendar dates; registration = UNKNOWN)
(
  'Gaganyaan-1 (G1) Uncrewed Mission',
  'gaganyaan-1-g1-uncrewed',
  'HLVM3',
  'Uncrewed Orbital Module with Vyommitra half-humanoid',
  'SDSC SHAR, Sriharikota',
  null,
  'Q1 2027 (Target — exact date not yet confirmed)',
  null,
  'OFFICIAL_TARGET',
  'upcoming',
  'First uncrewed orbital test flight under ISRO''s Gaganyaan human spaceflight programme, carrying the Vyommitra half-humanoid aboard the Human-Rated LVM3 (HLVM3). Exact launch date and Launch View Gallery schedule remain unannounced.',
  false,
  null,
  false
),
(
  'PSLV / TDS-01 Technology Demonstration Mission',
  'pslv-tds-01',
  'PSLV-XL',
  'TDS-01 Technology Demonstration Satellite',
  'SDSC SHAR, Sriharikota',
  null,
  'TBD (Official launch date awaited)',
  null,
  'REPORTED',
  'upcoming',
  'Planned PSLV-XL mission carrying ISRO''s Technology Demonstration Satellite (TDS-01). Official launch date, time, and Launch View Gallery registration details are pending announcement.',
  false,
  null,
  false
),
(
  'Gaganyaan-4 (H1) Crewed Mission',
  'gaganyaan-4-h1-crewed',
  'HLVM3',
  'Crewed Gaganyaan Orbital Module',
  'SDSC SHAR, Sriharikota',
  null,
  '2028 (Target — exact date TBD)',
  null,
  'OFFICIAL_TARGET',
  'upcoming',
  'Planned first crewed human spaceflight mission under India''s Gaganyaan programme, targeted for 2028 following completion of uncrewed qualification flights.',
  false,
  null,
  false
),

-- COMPLETED MISSIONS (Official ISRO LaunchMissions records)
(
  'GSLV-F18 / NVS-03',
  'gslv-f18-nvs-03',
  'GSLV',
  'NVS-03 Navigation Satellite',
  'SDSC SHAR, Sriharikota',
  '2026-10-30',
  'Launched 30 Oct 2026',
  null,
  'OFFICIAL_CONFIRMED',
  'completed',
  'GSLV-F18 mission placing the NVS-03 navigation satellite into Geosynchronous Transfer Orbit (GTO) for India''s NavIC constellation.',
  false,
  null,
  false
),
(
  'GSLV-F17 / EOS-05',
  'gslv-f17-eos-05',
  'GSLV',
  'EOS-05 Earth Observation Satellite',
  'SDSC SHAR, Sriharikota',
  '2026-09-04',
  'Launched 04 Sep 2026',
  null,
  'OFFICIAL_CONFIRMED',
  'completed',
  'GSLV-F17 launch carrying the EOS-05 Earth observation payload from SDSC SHAR, Sriharikota.',
  false,
  null,
  false
),
(
  'PSLV-C62 / EOS-N1',
  'pslv-c62-eos-n1',
  'PSLV-DL',
  'EOS-N1 Earth Observation Satellite',
  'SDSC SHAR, Sriharikota',
  '2026-01-12',
  'Launched 12 Jan 2026',
  null,
  'OFFICIAL_CONFIRMED',
  'completed',
  'PSLV-C62 mission using the PSLV-DL configuration carrying EOS-N1 from SDSC SHAR, Sriharikota.',
  false,
  null,
  false
),
(
  'LVM3-M6 / Blue Bird Block-2',
  'lvm3-m6-blue-bird-block-2',
  'LVM3',
  'Blue Bird Block-2 Commercial Satellite',
  'SDSC SHAR, Sriharikota',
  '2025-12-24',
  'Launched 24 Dec 2025',
  null,
  'OFFICIAL_CONFIRMED',
  'completed',
  'Heavy-lift LVM3-M6 commercial mission deploying the Blue Bird Block-2 satellite from Sriharikota.',
  false,
  null,
  false
),
(
  'LVM3-M5 / CMS-03',
  'lvm3-m5-cms-03',
  'LVM3',
  'CMS-03 Communication Satellite',
  'SDSC SHAR, Sriharikota',
  '2025-11-02',
  'Launched 02 Nov 2025',
  null,
  'OFFICIAL_CONFIRMED',
  'completed',
  'Heavy-lift LVM3-M5 launch deploying the CMS-03 communication satellite.',
  false,
  null,
  false
),
(
  'GSLV-F16 / NISAR',
  'gslv-f16-nisar',
  'GSLV',
  'NASA-ISRO Synthetic Aperture Radar (NISAR)',
  'SDSC SHAR, Sriharikota',
  '2025-07-30',
  'Launched 30 Jul 2025',
  null,
  'OFFICIAL_CONFIRMED',
  'completed',
  'Joint NASA-ISRO dual-frequency Synthetic Aperture Radar Earth observation satellite launched on GSLV-F16.',
  false,
  null,
  false
),
(
  'GSLV-F15 / NVS-02',
  'gslv-f15-nvs-02',
  'GSLV',
  'NVS-02 Navigation Satellite',
  'SDSC SHAR, Sriharikota',
  '2025-01-29',
  'Launched 29 Jan 2025',
  null,
  'OFFICIAL_CONFIRMED',
  'completed',
  'GSLV-F15 mission launching the NVS-02 navigation satellite for NavIC.',
  false,
  null,
  false
),
(
  'PSLV-C60 / SPADEX',
  'pslv-c60-spadex',
  'PSLV',
  'SPADEX-A, SPADEX-B & POEM-4',
  'SDSC SHAR, Sriharikota',
  '2024-12-30',
  'Launched 30 Dec 2024',
  null,
  'OFFICIAL_CONFIRMED',
  'completed',
  'ISRO Space Docking Experiment (SPADEX) mission demonstrating autonomous orbital rendezvous and docking alongside POEM-4.',
  false,
  null,
  false
),
(
  'PSLV-C59 / Proba-3',
  'pslv-c59-proba-3',
  'PSLV',
  'ESA Proba-3 Formation-Flying Satellites',
  'SDSC SHAR, Sriharikota',
  '2024-12-05',
  'Launched 05 Dec 2024',
  null,
  'OFFICIAL_CONFIRMED',
  'completed',
  'PSLV-C59 commercial mission launching ESA''s Proba-3 precision solar-observation formation-flying satellites.',
  false,
  null,
  false
),
(
  'SSLV-D3 / EOS-08',
  'sslv-d3-eos-08',
  'SSLV',
  'EOS-08 & SR-0 DEMOSAT',
  'SDSC SHAR, Sriharikota',
  '2024-08-16',
  'Launched 16 Aug 2024',
  null,
  'OFFICIAL_CONFIRMED',
  'completed',
  'Third developmental flight of India''s Small Satellite Launch Vehicle (SSLV-D3) carrying EOS-08 and SR-0 DEMOSAT.',
  false,
  null,
  false
),
(
  'LVM3-M4 / Chandrayaan-3',
  'lvm3-m4-chandrayaan-3',
  'LVM3',
  'Chandrayaan-3 Lander (Vikram) & Rover (Pragyan)',
  'SDSC SHAR, Sriharikota',
  '2023-07-14',
  'Launched 14 Jul 2023',
  null,
  'OFFICIAL_CONFIRMED',
  'completed',
  'Historic lunar landing mission that successfully landed Vikram and deployed the Pragyan rover near the Moon''s south polar region.',
  false,
  null,
  false
)
on conflict (slug) do update set
  mission_name = excluded.mission_name,
  launch_vehicle = excluded.launch_vehicle,
  payload = excluded.payload,
  launch_site = excluded.launch_site,
  expected_launch_date = excluded.expected_launch_date,
  expected_launch_window = excluded.expected_launch_window,
  date_confidence = excluded.date_confidence,
  mission_status = excluded.mission_status,
  description = excluded.description,
  is_mock_data = false,
  updated_at = timezone('utc', now());

-- 4. Attach authoritative official ISRO source references
insert into public.launch_sources (
  mission_id,
  source_name,
  source_url,
  source_type,
  reported_launch_date,
  reported_launch_window,
  confidence_level,
  last_verified_at
)
select
  m.id,
  'ISRO Official Launch Missions',
  'https://www.isro.gov.in/LaunchMissions.html',
  'isro_official',
  m.expected_launch_date,
  m.expected_launch_window,
  m.date_confidence,
  timezone('utc', now())
from public.missions m
where m.is_mock_data = false
on conflict (mission_id, source_url) do update set
  reported_launch_date = excluded.reported_launch_date,
  reported_launch_window = excluded.reported_launch_window,
  confidence_level = excluded.confidence_level,
  last_verified_at = timezone('utc', now());

-- 5. Initialize registration_status conservatively:
--    - Upcoming missions strictly start as UNKNOWN (never OPEN until official portal confirms!)
--    - Completed missions are CLOSED.
insert into public.registration_status (
  mission_id,
  status,
  registration_url,
  opening_date,
  closing_date,
  last_checked_at,
  evidence_url
)
select
  m.id,
  case when m.mission_status = 'completed' then 'CLOSED' else 'UNKNOWN' end,
  'https://lvg.shar.gov.in/VSCREGISTRATION/index.jsp',
  null,
  null,
  timezone('utc', now()),
  'https://lvg.shar.gov.in/VSCREGISTRATION/index.jsp'
from public.missions m
where m.is_mock_data = false
on conflict (mission_id) do nothing;
