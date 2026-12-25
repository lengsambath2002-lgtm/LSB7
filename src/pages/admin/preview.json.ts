import type { APIContext } from 'astro';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from 'astro:env/server';
import { renderMarkdown } from '../../posts';

export const prerender = false;

const reply = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

/** Turns Markdown into the same HTML the blog shows. Only the signed-in owner may use it. */
export async function POST({ request }: APIContext) {
  const token = request.headers.get('authorization');
  if (!token?.startsWith('Bearer ') || !SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) return reply(401, {});
  const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: token } },
  });
  const { data: owner } = await supabase.rpc('is_owner').abortSignal(AbortSignal.timeout(4000));
  if (owner !== true) return reply(403, {});
  const text = await request.text();
  if (text.length > 200_000) return reply(413, {});
  return reply(200, { html: await renderMarkdown(text) });
}
