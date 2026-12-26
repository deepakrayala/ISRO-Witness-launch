import { useEffect } from 'react';
import { getSupabaseClient, isSupabaseActive } from '../services/supabaseClient';

/**
 * Subscribes to Supabase Realtime changes for live dashboard refreshes.
 * No-ops gracefully in Phase 1 mock mode.
 */
export function useSupabaseRealtime(
  tables: readonly string[],
  onChange: () => void
): void {
  useEffect(() => {
    if (!isSupabaseActive()) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const channelName = `launchalert-rt-${tables.join('-')}`;
    let channel = supabase.channel(channelName);

    for (const table of tables) {
      channel = channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table },
        () => {
          onChange();
        }
      );
    }

    channel.subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tables.join(',')]);
}
