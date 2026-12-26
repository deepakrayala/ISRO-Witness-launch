import type {
  DbNotificationPreferences,
  DbPushSubscription,
} from '../../types/database';
import { getSupabaseClient } from '../supabaseClient';

export async function fetchUserPreferences(
  userId: string
): Promise<DbNotificationPreferences | null> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase client is not configured.');

  const { data, error } = await supabase
    .from('notification_preferences')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as DbNotificationPreferences | null) ?? null;
}

export async function upsertUserPreferences(
  userId: string,
  prefs: {
    push_enabled: boolean;
    repeat_reminders_enabled: boolean;
    reminder_interval_hours: number;
  }
): Promise<DbNotificationPreferences> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase client is not configured.');

  const { data, error } = await supabase
    .from('notification_preferences')
    .upsert(
      {
        user_id: userId,
        ...prefs,
      },
      { onConflict: 'user_id' }
    )
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DbNotificationPreferences;
}

export async function fetchUserPushSubscriptions(
  userId: string
): Promise<DbPushSubscription[]> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase client is not configured.');

  const { data, error } = await supabase
    .from('push_subscriptions')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as DbPushSubscription[];
}

export async function savePushSubscription(
  userId: string,
  deviceToken: string,
  deviceName: string
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase client is not configured.');

  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      user_id: userId,
      device_token: deviceToken,
      device_name: deviceName,
      is_active: true,
      last_error: null,
      last_seen_at: new Date().toISOString(),
    },
    { onConflict: 'device_token' }
  );

  if (error) throw new Error(error.message);
}

export async function removePushSubscription(deviceToken: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const { error } = await supabase
    .from('push_subscriptions')
    .delete()
    .eq('device_token', deviceToken);

  if (error) {
    console.warn('[LaunchAlert] Failed to remove push subscription:', error.message);
  }
}
