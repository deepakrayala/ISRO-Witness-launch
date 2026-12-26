import type {
  DbRegistrationStatus,
  DbRegistrationStatusHistory,
} from '../../types/database';
import { getSupabaseClient } from '../supabaseClient';

export async function fetchRegistrationStatus(
  missionId: string
): Promise<DbRegistrationStatus | null> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase client is not configured.');

  const { data, error } = await supabase
    .from('registration_status')
    .select('*')
    .eq('mission_id', missionId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as DbRegistrationStatus | null) ?? null;
}

export async function fetchRegistrationHistory(
  missionId: string
): Promise<DbRegistrationStatusHistory[]> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase client is not configured.');

  const { data, error } = await supabase
    .from('registration_status_history')
    .select('*')
    .eq('mission_id', missionId)
    .order('changed_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as DbRegistrationStatusHistory[];
}
