-- Blog posts, visitor access rules, and a public bucket for pictures.

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  lang text not null check (lang in ('en', 'ko')),
  -- The last part of the address. Use the same slug for both languages to link them.
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  description text not null default '',
  body text not null default '', -- Markdown
  category text not null default 'life' check (category in ('life', 'tech', 'photo')),
  date date not null default current_date,
  draft boolean not null default true, -- set to false to publish
  unique (lang, slug)
);

-- Visitors can read published posts and nothing else.
-- You write from the Supabase dashboard, which is not limited by these rules.
alter table public.posts enable row level security;
revoke all on public.posts from anon, authenticated;
grant select on public.posts to anon, authenticated;
create policy "Anyone can read published posts" on public.posts
  for select to anon, authenticated using (not draft);

-- A place for pictures used in posts. Anyone with a picture's link can see it.
insert into storage.buckets (id, name, public) values ('images', 'images', true)
  on conflict (id) do nothing;
