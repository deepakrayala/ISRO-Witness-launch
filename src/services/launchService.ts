import {
  MOCK_ANNOUNCEMENTS,
  MOCK_MISSIONS,
  MOCK_MONITORING_METADATA,
} from '../data/mockData';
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

const SIMULATED_DELAY_MS = 180;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface MissionFilterOptions {
  status?: MissionStatus | 'all';
  query?: string;
}

export async function getMissions(
  filters: MissionFilterOptions = {}
): Promise<ServiceResult<LaunchMission[]>> {
  if (isSupabaseActive()) {
    const rows = await fetchSupabaseMissions(filters);
    return {
      data: rows,
      isMockData: rows.length > 0 && rows.every((r) => r.isMockData),
      fetchedAtIso: new Date().toISOString(),
    };
  }

  await delay(SIMULATED_DELAY_MS);

  let results = [...MOCK_MISSIONS];

  if (filters.status && filters.status !== 'all') {
    results = results.filter((m) => m.status === filters.status);
  }

  if (filters.query && filters.query.trim().length > 0) {
    const q = filters.query.trim().toLowerCase();
    results = results.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.vehicle.toLowerCase().includes(q) ||
        m.payload.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q)
    );
  }

  results.sort((a, b) => {
    const statusOrder: Record<MissionStatus, number> = {
      upcoming: 0,
      postponed: 1,
      completed: 2,
      cancelled: 3,
    };
    const orderDiff = statusOrder[a.status] - statusOrder[b.status];
    if (orderDiff !== 0) return orderDiff;

    if (a.launchDateIso && b.launchDateIso) {
      return new Date(a.launchDateIso).getTime() - new Date(b.launchDateIso).getTime();
    }
    if (a.launchDateIso) return -1;
    if (b.launchDateIso) return 1;
    return new Date(b.lastUpdatedIso).getTime() - new Date(a.lastUpdatedIso).getTime();
  });

  return {
    data: results,
    isMockData: true,
    fetchedAtIso: new Date().toISOString(),
  };
}

export async function getNextUpcomingMission(): Promise<ServiceResult<LaunchMission | null>> {
  const { data, isMockData, fetchedAtIso } = await getMissions({ status: 'upcoming' });
  return {
    data: data[0] ?? null,
    isMockData,
    fetchedAtIso,
  };
}

export async function getMissionBySlug(
  slug: string
): Promise<ServiceResult<LaunchMission | null>> {
  if (isSupabaseActive()) {
    const mission = await fetchSupabaseMissionBySlug(slug);
    return {
      data: mission,
      isMockData: mission?.isMockData ?? false,
      fetchedAtIso: new Date().toISOString(),
    };
  }

  await delay(SIMULATED_DELAY_MS);
  const found = MOCK_MISSIONS.find((m) => m.slug === slug) ?? null;

  return {
    data: found,
    isMockData: true,
    fetchedAtIso: new Date().toISOString(),
  };
}

export async function getRecentAnnouncements(): Promise<ServiceResult<LaunchAnnouncement[]>> {
  if (isSupabaseActive()) {
    // In Supabase mode, announcements are derived from verified missions until a dedicated feed table is added.
    const missions = await fetchSupabaseMissions();
    const derived: LaunchAnnouncement[] = missions.slice(0, 5).map((m) => ({
      id: `derived-${m.id}`,
      missionId: m.id,
      missionSlug: m.slug,
      title: m.name,
      summary: m.description,
      publishedAtIso: m.lastUpdatedIso,
      category: m.registrationStatus === 'open' ? 'registration' : 'mission_update',
      sourceLabel: m.sources[0]?.label ?? 'LaunchAlert Monitor',
      sourceUrl: m.sources[0]?.url ?? m.registrationPortalUrl,
      isMockData: m.isMockData,
    }));
    return {
      data: derived,
      isMockData: derived.length > 0 && derived.every((d) => d.isMockData),
      fetchedAtIso: new Date().toISOString(),
    };
  }

  await delay(SIMULATED_DELAY_MS);
  return {
    data: [...MOCK_ANNOUNCEMENTS].sort(
      (a, b) => new Date(b.publishedAtIso).getTime() - new Date(a.publishedAtIso).getTime()
    ),
    isMockData: true,
    fetchedAtIso: new Date().toISOString(),
  };
}

export async function getMonitoringMetadata(): Promise<ServiceResult<MonitoringMetadata>> {
  if (isSupabaseActive()) {
    const status = await fetchLatestMonitoringStatus();
    return {
      data: {
        lastCheckedIso: status.lastCheckedIso ?? new Date().toISOString(),
        sourceCount: status.sourceCount,
        dataMode: 'supabase',
        status: status.hasErrors ? 'degraded' : 'operational',
        nextScheduledCheckIso: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      },
      isMockData: false,
      fetchedAtIso: new Date().toISOString(),
    };
  }

  await delay(100);
  return {
    data: { ...MOCK_MONITORING_METADATA },
    isMockData: true,
    fetchedAtIso: new Date().toISOString(),
  };
}
