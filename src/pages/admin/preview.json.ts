import type { APIContext } from 'astro';
import { isOwner } from '../../owner';
import { renderMarkdown } from '../../posts';

export const prerender = false;

const reply = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

/** Turns Markdown into the same HTML the blog shows. Only the signed-in owner may use it. */
export async function POST({ request }: APIContext) {
  const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return reply(401, {});
  if (!(await isOwner(token))) return reply(403, {});
  const text = await request.text();
  if (text.length > 200_000) return reply(413, {});
  return reply(200, { html: await renderMarkdown(text) });
}
