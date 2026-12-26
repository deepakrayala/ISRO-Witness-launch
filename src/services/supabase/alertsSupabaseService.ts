import type { DbRegistrationAlert } from '../../types/database';
import { getSupabaseClient } from '../supabaseClient';

export async function fetchUserRegistrationAlerts(
  userId: string
): Promise<DbRegistrationAlert[]> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase client is not configured.');

  const { data, error } = await supabase
    .from('registration_alerts')
    .select('*')
    .eq('user_id', userId);

  if (error) throw new Error(error.message);
  return (data ?? []) as DbRegistrationAlert[];
}

export async function upsertUserAlertState(
  userId: string,
  missionId: string,
  patch: {
    alert_status: 'ACTIVE' | 'ACKNOWLEDGED' | 'REGISTERED' | 'CLOSED';
    acknowledged: boolean;
    registered: boolean;
    next_reminder_at: string | null;
  }
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase client is not configured.');

  const { error } = await supabase.from('registration_alerts').upsert(
    {
      user_id: userId,
      mission_id: missionId,
      ...patch,
    },
    { onConflict: 'user_id,mission_id' }
  );

  if (error) throw new Error(error.message);
}
