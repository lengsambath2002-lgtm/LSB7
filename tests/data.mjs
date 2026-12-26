// Made-up content for the tests. Real posts are never read or changed.
const body = 'Some text with `code` and [a link](https://example.com).\n\n## A heading\n\n- One\n- Two\n\n```ts\nconst aLongLineThatMustNotStretchThePage = (name: string) => `Hello, ${name}! This line is wide on purpose.`;\n```\n\n> A quote.\n\n| Tool | Use |\n| --- | --- |\n| Astro | Pages |\n\n![Evening sea](/images/sample-2.jpg "A caption")';
const post = (id, lang, slug, title, category, draft = false) => ({ id, lang, slug, title, description: 'One sentence.', body, category, date: '2026-01-05', draft });

export const posts = [
  post('p1', 'en', 'first-post', 'First post', 'life'),
  post('p2', 'ko', 'first-post', '첫 번째 글', 'life'),
  post('p3', 'en', 'english-only', 'English only', 'tech'),
  post('p4', 'en', 'secret-draft', 'Secret draft', 'life', true),
];

const picture = { src: '/images/sample-2.jpg', w: 1200, h: 800, alt: { en: 'Evening sea' } };
export const projects = [{
  id: 'j1', slug: 'test-project', images: [picture, picture], url: 'https://example.com', year: '2026', tech: 'Astro, Supabase', position: 1, draft: false,
  en: { title: 'Test project', summary: 'A short summary.', client: 'A client', problem: 'It was hard.', work: '- One\n- Two', result: 'It is better.', quote: 'Very good.', quote_by: 'A person' },
  ko: { title: '시험 프로젝트' },
}];

/** Answers like Supabase does for the filters this site uses. */
export function select(rows, params) {
  let out = rows;
  for (const [key, value] of params) if (value.startsWith('eq.')) out = out.filter((row) => String(row[key]) === value.slice(3));
  return out.slice(0, Number(params.get('limit')) || undefined);
}
