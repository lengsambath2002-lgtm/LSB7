import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { site } from '../../site';
import { href, langOf, notFound } from '../../lib';
import { getPosts } from '../../posts';

export const prerender = false;

export async function GET({ params, site: url }: APIContext) {
  const lang = langOf(params.lang);
  if (!lang) return notFound();
  const { posts, problem } = await getPosts(lang);
  if (problem) return new Response(null, { status: 503 });
  return rss({
    title: site.name[lang],
    description: site.intro[lang],
    site: new URL(href(lang), url).href,
    items: posts.map((p) => ({
      title: p.title,
      description: p.description,
      pubDate: new Date(p.date),
      link: new URL(href(lang, `posts/${p.slug}/`), url).href,
    })),
  });
}
