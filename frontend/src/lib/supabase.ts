import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

/**
 * True only when both public Supabase environment variables are configured.
 * The frontend NEVER receives or uses a service-role key.
 */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let client: SupabaseClient | null = null;

if (isSupabaseConfigured) {
  client = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'give2learn-auth',
    },
  });
}

export const supabase = client;

/**
 * Private bucket name defined in `supabase/migrations/003_storage_buckets.sql`.
 */
export const STUDENT_DOCUMENTS_BUCKET = 'student-documents';
