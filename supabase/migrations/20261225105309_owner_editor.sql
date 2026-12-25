-- Lets the blog's owner write posts and upload images from /admin.
-- Nobody is an owner until their user ID is added to private.owners.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table private.owners (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table private.owners enable row level security;
revoke all on private.owners from public, anon, authenticated;

-- Runs with elevated rights only to look up the caller in private.owners.
create function private.is_owner() returns boolean
  language sql stable security definer set search_path = ''
  as $$ select exists (select 1 from private.owners where user_id = (select auth.uid())) $$;
revoke all on function private.is_owner() from public, anon;
grant execute on function private.is_owner() to authenticated;

-- What the editor page calls to check who is signed in.
create function public.is_owner() returns boolean
  language sql stable security invoker set search_path = ''
  as $$ select private.is_owner() $$;
revoke all on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated;

-- Visitors still see published posts only. The owner also sees drafts.
alter policy "Anyone can read published posts" on public.posts to anon;
create policy "Signed-in users read published posts, the owner reads all" on public.posts
  for select to authenticated using (not draft or (select private.is_owner()));

grant insert, update, delete on public.posts to authenticated;
create policy "Owner can add posts" on public.posts
  for insert to authenticated with check ((select private.is_owner()));
create policy "Owner can edit posts" on public.posts
  for update to authenticated using ((select private.is_owner())) with check ((select private.is_owner()));
create policy "Owner can delete posts" on public.posts
  for delete to authenticated using ((select private.is_owner()));

-- Images: only the owner can upload or list. Anyone with a link can view.
create policy "Owner can upload images" on storage.objects
  for insert to authenticated with check (bucket_id = 'images' and (select private.is_owner()));
create policy "Owner can list images" on storage.objects
  for select to authenticated using (bucket_id = 'images' and (select private.is_owner()));
update storage.buckets
  set file_size_limit = 5242880, allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png']
  where id = 'images';
