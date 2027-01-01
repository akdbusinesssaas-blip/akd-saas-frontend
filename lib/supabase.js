import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'bssangnex-seller-auth',
      storage: typeof window !== 'undefined' ? window.localStorage : undefined,
    },
  }
);

// Isolated Admin session so Seller Dashboard & /admin/ can stay logged in
// simultaneously inside the SAME browser without overwriting each other.
export const adminSupabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'bssangnex-admin-auth',
      storage: typeof window !== 'undefined' ? window.localStorage : undefined,
    },
  }
);
