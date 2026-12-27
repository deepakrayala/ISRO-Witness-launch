import type {
  DbDateConfidence,
  DbLaunchSource,
  DbMission,
  DbRegistrationState,
  DbRegistrationStatus,
  DbRegistrationStatusHistory,
} from '../../types/database';
import type {
  DateConfidence,
  LaunchMission,
  LaunchSource,
  MissionStatus,
  RegistrationStatus,
  SourceType,
  VerificationStatus,
} from '../../types';
import { getSupabaseClient } from '../supabaseClient';

export function mapConfidenceToUi(conf: DbDateConfidence): DateConfidence {
  switch (conf) {
    case 'OFFICIAL_CONFIRMED':
      return 'confirmed';
    case 'OFFICIAL_TARGET':
      return 'tentative';
    case 'REPORTED':
    case 'ESTIMATED':
      return 'window';
    case 'UNKNOWN':
      return 'tbd';
  }
}

export function mapRegStatusToUi(status: DbRegistrationState): RegistrationStatus {
  switch (status) {
    case 'OPEN':
      return 'open';
    case 'CLOSED':
      return 'closed';
    case 'NOT_YET_OPEN':
      return 'not_yet_open';
    case 'UNKNOWN':
      return 'unknown';
  }
}

export function mapSourceTypeToUi(type: DbLaunchSource['source_type']): SourceType {
  switch (type) {
    case 'isro_official':
    case 'dos_official':
    case 'pib_official':
      return 'isro_official';
    case 'sdsc_shar':
      return 'sdsc_shar';
    case 'lvg_portal':
      return 'lvg_portal';
    case 'news_media':
      return 'news_media';
  }
}

export function mapVerificationToUi(conf: DbDateConfidence): VerificationStatus {
  if (conf === 'OFFICIAL_CONFIRMED') return 'verified_official';
  if (conf === 'OFFICIAL_TARGET' || conf === 'REPORTED') return 'corroborated';
  return 'pending_verification';
}

export function mapDbMissionToUi(
  row: DbMission,
  sources: DbLaunchSource[] = [],
  reg?: DbRegistrationStatus | null,
  regHistory: DbRegistrationStatusHistory[] = []
): LaunchMission {
  const mappedSources: LaunchSource[] = sources.map((s) => ({
    id: s.id,
    label: s.source_name,
    url: s.source_url,
    type: mapSourceTypeToUi(s.source_type),
    checkedAt: s.last_verified_at,
    isPrimary:
      s.source_type === 'isro_official' ||
      s.source_type === 'sdsc_shar' ||
      s.source_type === 'lvg_portal',
  }));

  return {
    id: row.id,
    slug: row.slug,
    name: row.mission_name,
    description:
      row.description ??
      (row.has_source_disagreement && row.disagreement_summary
        ? row.disagreement_summary
        : 'Monitored mission for Satish Dhawan Space Centre (SDSC SHAR), Sriharikota.'),
    vehicle: row.launch_vehicle,
    payload: row.payload ?? 'Payload details not yet published',
    launchSite: row.launch_site,
    status: row.mission_status as MissionStatus,
    launchDateIso: row.launch_time ?? row.expected_launch_date ?? null,
    launchWindowLabel:
      row.expected_launch_window ??
      row.expected_launch_date ??
      'Date TBD (Unverified)',
    dateConfidence: mapConfidenceToUi(row.date_confidence),
    registrationStatus: reg ? mapRegStatusToUi(reg.status) : 'unknown',
    registrationOpenIso: reg?.opening_date ?? null,
    registrationCloseIso: reg?.closing_date ?? null,
    registrationPortalUrl:
      reg?.registration_url ?? 'https://lvg.shar.gov.in/VSCREGISTRATION/index.jsp',
    verificationStatus: mapVerificationToUi(row.date_confidence),
    sources: mappedSources,
    registrationHistory: regHistory.map((h) => ({
      id: h.id,
      timestamp: h.changed_at,
      status: mapRegStatusToUi(h.new_status),
      note: h.note ?? `Status changed from ${h.previous_status ?? 'none'} to ${h.new_status}.`,
    })),
    lastUpdatedIso: row.updated_at,
    isMockData: row.is_mock_data,
    originalLaunchLabel: row.original_launch_window ?? row.original_launch_date ?? null,
    postponementCount: row.postponement_count ?? 0,
    latestPostponementReason: row.latest_postponement_reason ?? null,
    hasSourceDisagreement: row.has_source_disagreement,
    disagreementSummary: row.disagreement_summary,
    cancellationVerified: row.cancellation_verified ?? false,
    cancellationReason: row.cancellation_reason ?? null,
    cancellationAnnouncedAtIso: row.cancellation_announced_at ?? null,
    cancellationSourceUrl: row.cancellation_source_url ?? null,
    statusVerificationLevel: row.status_verification_level ?? 'UNKNOWN',
  };
}

export async function fetchSupabaseMissions(options: {
  status?: MissionStatus | 'all';
  query?: string;
} = {}): Promise<LaunchMission[]> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase client is not configured.');

  let req = supabase
    .from('missions')
    .select('*')
    .order('expected_launch_date', { ascending: true, nullsFirst: false });

  if (options.status && options.status !== 'all') {
    req = req.eq('mission_status', options.status);
  }

  const { data: missions, error } = await req;
  if (error) {
    throw new Error(`Unable to read table "missions": ${error.message}`);
  }

  const missionRows = (missions ?? []) as DbMission[];
  const ids = missionRows.map((m) => m.id);

  let sourcesRows: DbLaunchSource[] = [];
  let regRows: DbRegistrationStatus[] = [];

  if (ids.length > 0) {
    const [srcRes, regRes] = await Promise.all([
      supabase.from('launch_sources').select('*').in('mission_id', ids),
      supabase.from('registration_status').select('*').in('mission_id', ids),
    ]);
    if (srcRes.error) {
      throw new Error(`Unable to read table "launch_sources": ${srcRes.error.message}`);
    }
    if (regRes.error) {
      throw new Error(`Unable to read table "registration_status": ${regRes.error.message}`);
    }
    sourcesRows = (srcRes.data ?? []) as DbLaunchSource[];
    regRows = (regRes.data ?? []) as DbRegistrationStatus[];
  }

  const statusPriority: Record<MissionStatus, number> = {
    in_progress: 0,
    upcoming: 1,
    delayed: 2,
    postponed: 3,
    unknown: 4,
    completed: 5,
    cancelled: 6,
  };

  let mapped = missionRows.map((row) =>
    mapDbMissionToUi(
      row,
      sourcesRows.filter((s) => s.mission_id === row.id),
      regRows.find((r) => r.mission_id === row.id) ?? null
    )
  );

  mapped.sort((a, b) => {
    const orderDiff = (statusPriority[a.status] ?? 9) - (statusPriority[b.status] ?? 9);
    if (orderDiff !== 0) return orderDiff;

    // For completed/cancelled historical records, show newest first
    if (a.status === 'completed' || a.status === 'cancelled') {
      const aMs = a.launchDateIso ? new Date(a.launchDateIso).getTime() : 0;
      const bMs = b.launchDateIso ? new Date(b.launchDateIso).getTime() : 0;
      return bMs - aMs;
    }

    // For upcoming/active, show earliest dated first
    if (a.launchDateIso && b.launchDateIso) {
      return new Date(a.launchDateIso).getTime() - new Date(b.launchDateIso).getTime();
    }
    if (a.launchDateIso) return -1;
    if (b.launchDateIso) return 1;
    return 0;
  });

  if (options.query && options.query.trim()) {
    const q = options.query.trim().toLowerCase();
    mapped = mapped.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.vehicle.toLowerCase().includes(q) ||
        m.payload.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q)
    );
  }

  return mapped;
}

export async function fetchSupabaseMissionBySlug(
  slug: string
): Promise<LaunchMission | null> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase client is not configured.');

  const { data: row, error } = await supabase
    .from('missions')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!row) return null;

  const missionRow = row as DbMission;
  const [srcRes, regRes, histRes] = await Promise.all([
    supabase.from('launch_sources').select('*').eq('mission_id', missionRow.id),
    supabase
      .from('registration_status')
      .select('*')
      .eq('mission_id', missionRow.id)
      .maybeSingle(),
    supabase
      .from('registration_status_history')
      .select('*')
      .eq('mission_id', missionRow.id)
      .order('changed_at', { ascending: false }),
  ]);

  return mapDbMissionToUi(
    missionRow,
    (srcRes.data ?? []) as DbLaunchSource[],
    (regRes.data as DbRegistrationStatus | null) ?? null,
    (histRes.data ?? []) as DbRegistrationStatusHistory[]
  );
}
