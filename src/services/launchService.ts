import type {
  LaunchAnnouncement,
  LaunchMission,
  MissionStatus,
  MonitoringMetadata,
  ServiceResult,
} from '../types';
import { isSupabaseActive } from './supabaseClient';
import {
  fetchSupabaseMissionBySlug,
  fetchSupabaseMissions,
} from './supabase/missionsService';
import { fetchLatestMonitoringStatus } from './supabase/sourcesService';

export interface MissionFilterOptions {
  status?: MissionStatus | 'all';
  query?: string;
}

function assertSupabaseConfigured(): void {
  if (!isSupabaseActive()) {
    throw new Error(
      'Supabase database connection is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to load verified ISRO mission data.'
    );
  }
}

export async function getMissions(
  filters: MissionFilterOptions = {}
): Promise<ServiceResult<LaunchMission[]>> {
  assertSupabaseConfigured();
  const rows = await fetchSupabaseMissions(filters);
  return {
    data: rows,
    isMockData: false,
    fetchedAtIso: new Date().toISOString(),
  };
}

export async function getNextUpcomingMission(): Promise<ServiceResult<LaunchMission | null>> {
  const { data, fetchedAtIso } = await getMissions({ status: 'upcoming' });
  return {
    data: data[0] ?? null,
    isMockData: false,
    fetchedAtIso,
  };
}

export async function getMissionBySlug(
  slug: string
): Promise<ServiceResult<LaunchMission | null>> {
  assertSupabaseConfigured();
  const mission = await fetchSupabaseMissionBySlug(slug);
  return {
    data: mission,
    isMockData: false,
    fetchedAtIso: new Date().toISOString(),
  };
}

export async function getRecentAnnouncements(): Promise<ServiceResult<LaunchAnnouncement[]>> {
  assertSupabaseConfigured();
  const missions = await fetchSupabaseMissions();
  const derived: LaunchAnnouncement[] = missions.slice(0, 6).map((m) => ({
    id: `mission-${m.id}`,
    missionId: m.id,
    missionSlug: m.slug,
    title: m.name,
    summary: m.description,
    publishedAtIso: m.lastUpdatedIso,
    category: m.registrationStatus === 'open' ? 'registration' : 'mission_update',
    sourceLabel: m.sources[0]?.label ?? 'ISRO Official Launch Missions',
    sourceUrl: m.sources[0]?.url ?? m.registrationPortalUrl,
    isMockData: false,
  }));
  return {
    data: derived,
    isMockData: false,
    fetchedAtIso: new Date().toISOString(),
  };
}

export async function getMonitoringMetadata(): Promise<ServiceResult<MonitoringMetadata>> {
  assertSupabaseConfigured();
  const status = await fetchLatestMonitoringStatus();
  return {
    data: {
      lastCheckedIso: status.lastCheckedIso ?? '',
      sourceCount: status.sourceCount,
      dataMode: 'supabase',
      status: status.hasErrors ? 'degraded' : 'operational',
      nextScheduledCheckIso: '',
    },
    isMockData: false,
    fetchedAtIso: new Date().toISOString(),
  };
}
