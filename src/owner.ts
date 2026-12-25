import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from 'astro:env/server';

/** Asks Supabase whether this sign-in token belongs to the blog's owner. */
export async function isOwner(token: string): Promise<boolean> {
  if (!token || !SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) return false;
  const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data } = await supabase.rpc('is_owner').abortSignal(AbortSignal.timeout(4000));
  return data === true;
}
