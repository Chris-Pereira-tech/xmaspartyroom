import { createClient, type Session } from '@supabase/supabase-js';

const supabaseUrl = (
  import.meta.env.VITE_SUPABASE_URL ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_URL ||
  ''
).trim();

const supabaseAnonKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  ''
).trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isSupabaseConfigured) {
  console.warn(
    'Supabase environment variables are missing. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local.'
  );
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  }
);

let pendingAuthPromise: Promise<Session> | null = null;

/**
 * Ensures the browser has a persisted anonymous Supabase auth session (`auth.uid()`).
 * Deduplicates concurrent calls (e.g. React StrictMode double-mounts) so only one
 * anonymous user is created per browser.
 */
export async function ensureAnonymousSession(): Promise<Session> {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.'
    );
  }

  if (pendingAuthPromise) {
    return pendingAuthPromise;
  }

  pendingAuthPromise = (async () => {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) {
      throw sessionError;
    }

    if (sessionData.session?.user) {
      return sessionData.session;
    }

    const { data: anonData, error: anonError } = await supabase.auth.signInAnonymously();
    if (anonError) {
      if (anonError.message.toLowerCase().includes('anonymous')) {
        throw new Error(
          'Anonymous sign-ins are disabled in Supabase Auth. Enable Anonymous Sign-Ins in Supabase Dashboard > Authentication > Providers.'
        );
      }
      throw anonError;
    }

    if (!anonData.session) {
      throw new Error('Could not start an anonymous session. Please refresh and try again.');
    }

    return anonData.session;
  })();

  try {
    return await pendingAuthPromise;
  } finally {
    pendingAuthPromise = null;
  }
}

export function getErrorMessage(err: unknown, fallback: string): string {
  let rawMessage = '';
  let code = '';

  if (err instanceof Error) {
    rawMessage = err.message;
  } else if (err && typeof err === 'object') {
    const record = err as Record<string, unknown>;
    if (typeof record.message === 'string') rawMessage = record.message;
    if (typeof record.code === 'string') code = record.code;
  } else if (typeof err === 'string') {
    rawMessage = err;
  }

  if (code === 'PGRST202' || rawMessage.includes('schema cache')) {
    return 'Database setup is incomplete: run supabase/migrations/001_schema.sql through 004_storage.sql in your Supabase SQL Editor first.';
  }

  return rawMessage || fallback;
}
