import type { APIContext } from 'astro';
import { categories, langs } from '../site';
import { href } from '../lib';
import { getPosts } from '../posts';
import { getProjects } from '../projects';
import { sectionsFor } from '../sections';

// Made on request, so new posts and projects are listed right away.
export const prerender = false;

export async function GET({ site }: APIContext) {
  const paths: string[] = [];
  for (const lang of langs) {
    const [{ posts, problem }, { projects, problem: projectProblem }, sections] = await Promise.all([getPosts(lang), getProjects(lang), sectionsFor(lang)]);
    // A half-empty list could make search engines drop pages, so ask them to come back instead.
    if (problem || projectProblem) return new Response(null, { status: 503, headers: { 'retry-after': '600' } });
    paths.push(
      href(lang),
      ...sections.map((s) => href(lang, `${s}/`)),
      ...categories.filter((c) => posts.some((p) => p.category === c)).map((c) => href(lang, `category/${c}/`)),
      ...posts.map((p) => href(lang, `posts/${p.slug}/`)),
      ...projects.map((p) => href(lang, `projects/${p.slug}/`)),
    );
  }
  // Addresses only contain letters, numbers and hyphens, so nothing needs escaping.
  const urls = paths.map((path) => `<url><loc>${new URL(path, site).href}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
}
