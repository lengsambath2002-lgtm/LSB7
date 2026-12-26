import type { APIContext } from 'astro';

export const prerender = true;

// The editor is not blocked here on purpose: search engines must be able to open it to see its "noindex".
export const GET = ({ site }: APIContext) =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap.xml', site).href}\n`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
