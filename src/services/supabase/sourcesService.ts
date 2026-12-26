import type { DbLaunchSource } from '../../types/database';
import { getSupabaseClient } from '../supabaseClient';

export async function fetchSourcesForMission(
  missionId: string
): Promise<DbLaunchSource[]> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase client is not configured.');

  const { data, error } = await supabase
    .from('launch_sources')
    .select('*')
    .eq('mission_id', missionId)
    .order('last_verified_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as DbLaunchSource[];
}

export interface SafeMonitoringStatusRow {
  source_name: string;
  health_status: 'HEALTHY' | 'DEGRADED' | 'UNAVAILABLE' | 'IDLE';
  last_checked_at: string;
  last_success_at: string | null;
  next_scheduled_check_at: string | null;
}

/**
 * Reads sanitized monitoring health from public.monitoring_status (authenticated read-only).
 * Never queries public.monitoring_logs (restricted strictly to service_role).
 */
export async function fetchLatestMonitoringStatus(): Promise<{
  lastCheckedIso: string | null;
  sourceCount: number;
  hasErrors: boolean;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase client is not configured.');

  // Unauthenticated visitors do not have SELECT access to monitoring_status; return empty cleanly.
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    return {
      lastCheckedIso: null,
      sourceCount: 0,
      hasErrors: false,
    };
  }

  const { data, error } = await supabase
    .from('monitoring_status')
    .select('source_name, health_status, last_checked_at, last_success_at, next_scheduled_check_at')
    .order('last_checked_at', { ascending: false })
    .limit(50);

  if (error) throw new Error(error.message);

  const rows = (data ?? []) as SafeMonitoringStatusRow[];
  return {
    lastCheckedIso: rows[0]?.last_checked_at ?? null,
    sourceCount: rows.length,
    hasErrors: rows.some((r) => r.health_status === 'UNAVAILABLE'),
  };
}
