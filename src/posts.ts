import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from 'astro:env/server';
import type { Category, Lang } from './site';

export interface PostSummary {
  lang: Lang; slug: string; title: string; description: string; category: Category; date: string;
}
export interface Post extends PostSummary { body: string }

/** `setup`: no Supabase keys yet. `down`: Supabase did not answer or returned an error. */
export type Problem = 'setup' | 'down';

let client: SupabaseClient | undefined;
export function db() {
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) return undefined;
  return (client ??= createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } }));
}

const fields = 'lang, slug, title, description, category, date';

/** Newest first. Drafts are filtered here and also blocked by the database rules. */
export async function getPosts(lang: Lang, { category, limit = 1000 }: { category?: Category; limit?: number } = {}):
  Promise<{ posts: PostSummary[]; problem?: Problem }> {
  try {
    const supabase = db();
    if (!supabase) return { posts: [], problem: 'setup' };
    let query = supabase.from('posts').select(fields).eq('lang', lang).eq('draft', false);
    if (category) query = query.eq('category', category);
    const { data, error } = await query.order('date', { ascending: false }).order('slug').limit(limit)
      .abortSignal(AbortSignal.timeout(4000)).overrideTypes<PostSummary[], { merge: false }>();
    if (error) throw error;
    return { posts: data };
  } catch (error) {
    console.error('Could not load posts from Supabase:', error);
    return { posts: [], problem: 'down' };
  }
}

/** One post, plus whether it also exists in the other language. */
export async function getPost(lang: Lang, slug: string): Promise<{ post?: Post; translated: boolean; problem?: Problem }> {
  try {
    const supabase = db();
    if (!supabase) return { translated: false, problem: 'setup' };
    const { data, error } = await supabase.from('posts').select(`${fields}, body`).eq('slug', slug).eq('draft', false)
      .abortSignal(AbortSignal.timeout(4000)).overrideTypes<Post[], { merge: false }>();
    if (error) throw error;
    return { post: data.find((p) => p.lang === lang), translated: data.some((p) => p.lang !== lang) };
  } catch (error) {
    console.error('Could not load a post from Supabase:', error);
    return { translated: false, problem: 'down' };
  }
}

let markdown: ReturnType<typeof createMarkdownProcessor> | undefined;
export async function renderMarkdown(body: string) {
  markdown ??= createMarkdownProcessor({ shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' } } });
  return (await (await markdown).render(body)).code;
}
