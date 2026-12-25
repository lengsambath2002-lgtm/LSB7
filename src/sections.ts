import { getCollection, getEntry } from 'astro:content';
import type { Lang } from './site';

export type Section = 'posts' | 'projects' | 'photos' | 'about';

/** Whether a section has something to show. Empty ones get no page and no menu link. */
export async function hasSection(section: Section, lang: Lang): Promise<boolean> {
  if (section === 'posts' || section === 'projects') return true;
  if (section === 'about') {
    const page = await getEntry('pages', `${lang}/about`);
    return !!page && !page.data.hidden;
  }
  return (await getCollection(section)).length > 0;
}

export async function sectionsFor(lang: Lang): Promise<Section[]> {
  const all: Section[] = ['posts', 'projects', 'photos', 'about'];
  const shown = await Promise.all(all.map((s) => hasSection(s, lang)));
  return all.filter((_, i) => shown[i]);
}
