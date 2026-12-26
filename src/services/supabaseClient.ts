import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { appConfig } from './config';

let clientInstance: SupabaseClient | null = null;

/**
 * Returns the browser-safe Supabase client using the public ANON key.
 * Returns null if Supabase environment variables are not configured yet.
 * NEVER place the service role key in frontend code.
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!appConfig.supabase.isConfigured) {
    return null;
  }

  if (!clientInstance) {
    clientInstance = createClient(
      appConfig.supabase.url,
      appConfig.supabase.anonKey,
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      }
    );
  }

  return clientInstance;
}

export function isSupabaseActive(): boolean {
  return appConfig.dataMode === 'supabase' && appConfig.supabase.isConfigured;
}
