-- Portfolio projects. One row holds both languages; the owner edits them from /admin.
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  -- Text per language: title, summary, client, problem, work, result, quote, quote_by.
  en jsonb not null default '{}' check (jsonb_typeof(en) = 'object'),
  ko jsonb not null default '{}' check (jsonb_typeof(ko) = 'object'),
  -- Pictures in order, the first one is the cover: [{ src, w, h, alt: { en, ko } }]
  images jsonb not null default '[]' check (jsonb_typeof(images) = 'array'),
  url text not null default '' check (url = '' or url ~* '^https?://'),
  year text not null default '',
  tech text not null default '',
  position integer not null default 1, -- lower numbers come first
  draft boolean not null default true,
  created_at timestamptz not null default now(),
  check (draft or coalesce(en ->> 'title', '') <> '' or coalesce(ko ->> 'title', '') <> '')
);

alter table public.projects enable row level security;
revoke all on public.projects from anon, authenticated;
grant select on public.projects to anon;
grant select, insert, update, delete on public.projects to authenticated;

create policy "Anyone can read published projects" on public.projects
  for select to anon using (not draft);
create policy "Signed-in users read published projects, the owner reads all" on public.projects
  for select to authenticated using (not draft or (select private.is_owner()));
create policy "Owner can add projects" on public.projects
  for insert to authenticated with check ((select private.is_owner()));
create policy "Owner can edit projects" on public.projects
  for update to authenticated using ((select private.is_owner())) with check ((select private.is_owner()));
create policy "Owner can delete projects" on public.projects
  for delete to authenticated using ((select private.is_owner()));

-- The project that was in the code until now.
insert into public.projects (slug, en, ko, year, tech, draft) values (
  'this-blog',
  '{"title": "This blog", "summary": "A two-language blog built with Astro and Supabase."}',
  '{"title": "이 블로그", "summary": "Astro와 Supabase로 만든 두 언어 블로그입니다."}',
  '2026', 'Astro, Supabase, Vercel', false
);
