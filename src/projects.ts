import { db, type Problem } from './posts';
import type { Lang } from './site';

export interface ProjectText {
  title?: string; summary?: string; client?: string; problem?: string; work?: string; result?: string; quote?: string; quote_by?: string;
}
export interface ProjectImage { src: string; w: number; h: number; alt: Partial<Record<Lang, string>> }
export interface Project {
  slug: string; en: ProjectText; ko: ProjectText; images: ProjectImage[]; url: string; year: string; tech: string;
}

const fields = 'slug, en, ko, images, url, year, tech';

/** Published projects that have a title in this language, in the order you set. */
export async function getProjects(lang: Lang): Promise<{ projects: Project[]; problem?: Problem }> {
  try {
    const supabase = db();
    if (!supabase) return { projects: [], problem: 'setup' };
    const { data, error } = await supabase.from('projects').select(fields).eq('draft', false)
      .order('position').order('created_at', { ascending: false })
      .abortSignal(AbortSignal.timeout(4000)).overrideTypes<Project[], { merge: false }>();
    if (error) throw error;
    return { projects: data.filter((p) => p[lang].title) };
  } catch (error) {
    console.error('Could not load projects from Supabase:', error);
    return { projects: [], problem: 'down' };
  }
}

export async function getProject(slug: string): Promise<{ project?: Project; problem?: Problem }> {
  try {
    const supabase = db();
    if (!supabase) return { problem: 'setup' };
    const { data, error } = await supabase.from('projects').select(fields).eq('slug', slug).eq('draft', false)
      .abortSignal(AbortSignal.timeout(4000)).overrideTypes<Project[], { merge: false }>();
    if (error) throw error;
    return { project: data[0] };
  } catch (error) {
    console.error('Could not load a project from Supabase:', error);
    return { problem: 'down' };
  }
}
