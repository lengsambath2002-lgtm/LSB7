// What search engines read about the site and its owner. The words come from src/site.ts.
import { langs, site, type Lang } from './site';
import { href } from './lib';

type Json = Record<string, unknown>;

const abs = (path: string, base: URL) => new URL(path, base).href;
const ids = (base: URL) => ({ person: abs('/#person', base), website: abs('/#website', base) });

const person = (base: URL): Json => ({
  '@type': 'Person',
  '@id': ids(base).person,
  name: site.seo.person,
  alternateName: site.seo.otherNames,
  url: abs('/', base),
  jobTitle: site.seo.jobTitle.en,
  description: site.seo.description.en,
  worksFor: { '@type': 'Organization', name: site.seo.worksFor },
  alumniOf: { '@type': 'CollegeOrUniversity', name: site.seo.alumniOf },
  knowsAbout: site.seo.knowsAbout,
  ...(site.links.length ? { sameAs: site.links.map((l) => l.url).filter((url) => /^https?:/i.test(url)) } : {}),
});

const website = (base: URL): Json => ({
  '@type': 'WebSite',
  '@id': ids(base).website,
  name: site.seo.siteName,
  alternateName: [site.seo.person, site.name.ko],
  url: abs('/', base),
  inLanguage: [...langs],
  publisher: { '@id': ids(base).person },
});

const graph = (...items: Json[]) => ({ '@context': 'https://schema.org', '@graph': items });

export const homeData = (base: URL) => graph(website(base), person(base));

export const aboutData = (lang: Lang, base: URL) => graph(
  { '@type': 'ProfilePage', url: abs(href(lang, 'about/'), base), inLanguage: lang, mainEntity: { '@id': ids(base).person } },
  person(base),
);

export const postData = (post: { slug: string; title: string; description: string; date: string }, lang: Lang, base: URL) => {
  const url = abs(href(lang, `posts/${post.slug}/`), base);
  return graph(
    {
      '@type': 'BlogPosting', headline: post.title, description: post.description || undefined, url, mainEntityOfPage: url,
      datePublished: post.date, inLanguage: lang, image: abs(site.seo.image, base),
      author: { '@id': ids(base).person }, publisher: { '@id': ids(base).person }, isPartOf: { '@id': ids(base).website },
    },
    person(base),
    website(base),
  );
};
