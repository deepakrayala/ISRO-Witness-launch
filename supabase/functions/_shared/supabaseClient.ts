import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

/**
 * Server-side Supabase client using the SERVICE ROLE key.
 * NEVER import this module into frontend code.
 */
export function createServiceClient(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!url || !serviceKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.');
  }

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export async function logMonitoringEvent(
  supabase: SupabaseClient,
  sourceName: string,
  checkStatus: 'SUCCESS' | 'WARNING' | 'ERROR' | 'SKIPPED',
  errorMessage?: string | null
): Promise<void> {
  const { error } = await supabase.from('monitoring_logs').insert({
    source_name: sourceName,
    check_status: checkStatus,
    error_message: errorMessage ?? null,
    checked_at: new Date().toISOString(),
  });

  if (error) {
    console.error('[monitoring_logs] Insert failed:', error.message);
  }
}
