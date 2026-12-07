-- REALDOCS secure database setup
-- Run once in Supabase Dashboard > SQL Editor.
-- Create the first Auth user separately in Authentication > Users.
-- Then replace ADMIN_AUTH_USER_UUID below with that user's UUID and run
-- the one INSERT statement at the end as project owner.

create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  singleton boolean not null default true unique check (singleton = true),
  created_at timestamptz not null default now()
);
-- Enforce one and only one administrator row at database level.
create unique index if not exists admin_users_singleton_only on public.admin_users(singleton);
alter table public.admin_users enable row level security;

-- The signed-in user can only check whether THEIR OWN account is the admin.
drop policy if exists "admin can read own membership" on public.admin_users;
create policy "admin can read own membership"
on public.admin_users for select to authenticated
using (user_id = auth.uid());

-- No client-side INSERT, UPDATE, or DELETE policies are intentionally created.
-- Therefore a normal user cannot promote themselves or another user.

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 180),
  category text not null default 'Documentary',
  excerpt text not null default '',
  image_url text not null default '',
  video_url text not null default '',
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.posts enable row level security;

drop policy if exists "published stories are public" on public.posts;
create policy "published stories are public"
on public.posts for select to anon, authenticated using (true);

drop policy if exists "only single admin inserts stories" on public.posts;
create policy "only single admin inserts stories"
on public.posts for insert to authenticated
with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

drop policy if exists "only single admin updates stories" on public.posts;
create policy "only single admin updates stories"
on public.posts for update to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

drop policy if exists "only single admin deletes stories" on public.posts;
create policy "only single admin deletes stories"
on public.posts for delete to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

create table if not exists public.site_settings (
  key text primary key,
  value text not null default ''
);
alter table public.site_settings enable row level security;

drop policy if exists "website settings are public" on public.site_settings;
create policy "website settings are public"
on public.site_settings for select to anon, authenticated using (true);

drop policy if exists "only single admin writes settings" on public.site_settings;
create policy "only single admin writes settings"
on public.site_settings for all to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

-- Public read bucket for thumbnails; only the one admin can upload/update/delete.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('realdocs-media', 'realdocs-media', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif'];

drop policy if exists "public can view REALDOCS media" on storage.objects;
create policy "public can view REALDOCS media"
on storage.objects for select to anon, authenticated
using (bucket_id = 'realdocs-media');

drop policy if exists "single admin uploads REALDOCS media" on storage.objects;
create policy "single admin uploads REALDOCS media"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'realdocs-media'
  and exists (select 1 from public.admin_users a where a.user_id = auth.uid())
);

drop policy if exists "single admin updates REALDOCS media" on storage.objects;
create policy "single admin updates REALDOCS media"
on storage.objects for update to authenticated
using (
  bucket_id = 'realdocs-media'
  and exists (select 1 from public.admin_users a where a.user_id = auth.uid())
)
with check (
  bucket_id = 'realdocs-media'
  and exists (select 1 from public.admin_users a where a.user_id = auth.uid())
);

drop policy if exists "single admin deletes REALDOCS media" on storage.objects;
create policy "single admin deletes REALDOCS media"
on storage.objects for delete to authenticated
using (
  bucket_id = 'realdocs-media'
  and exists (select 1 from public.admin_users a where a.user_id = auth.uid())
);

-- Optional initial site settings
insert into public.site_settings(key,value) values
('site_name','REALDOCS'),
('logo_text','REALDOCS'),
('hero_eyebrow','STORIES THAT MATTER'),
('hero_title','Stories That Matter'),
('hero_description','Discover powerful documentaries and stories from Africa and the world.'),
('about_text','REALDOCS shares documentaries, sports stories, news and culture.'),
('tagline','Stories from Africa and the world.'),
('contact_email','jeannzabarankize@gmail.com'),
('contact_phone','0788834961'),
('whatsapp_url','https://wa.me/250788834961')
on conflict (key) do nothing;

-- AFTER creating your own user in Authentication > Users, run:
-- insert into public.admin_users(user_id)
-- values ('ADMIN_AUTH_USER_UUID'::uuid);
--
-- IMPORTANT: do not create an admin signup page. This table has no client-side
-- write policies, so only a trusted project owner using the SQL Editor can
-- assign the one administrator.


-- REALDOCS engagement analytics: anonymous visitor IDs are random browser IDs,
-- not names or email addresses. Views are counted once per browser session per story.
create table if not exists public.post_views (
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references public.posts(id) on delete cascade,
 visitor_id uuid not null,
 created_at timestamptz not null default now()
);
create index if not exists post_views_post_id_idx on public.post_views(post_id);
alter table public.post_views enable row level security;
drop policy if exists "visitors record story views" on public.post_views;
create policy "visitors record story views" on public.post_views
 for insert to anon, authenticated with check (true);
drop policy if exists "public reads view counts" on public.post_views;
create policy "public reads view counts" on public.post_views
 for select to anon, authenticated using (true);
drop policy if exists "admin reads views" on public.post_views;
create policy "admin reads views" on public.post_views
 for select to authenticated using (exists(select 1 from public.admin_users a where a.user_id=auth.uid()));

create table if not exists public.post_likes (
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references public.posts(id) on delete cascade,
 visitor_id uuid not null,
 created_at timestamptz not null default now(),
 unique(post_id, visitor_id)
);
create index if not exists post_likes_post_id_idx on public.post_likes(post_id);
alter table public.post_likes enable row level security;
drop policy if exists "public reads likes" on public.post_likes;
create policy "public reads likes" on public.post_likes for select to anon, authenticated using (true);
drop policy if exists "visitors add likes" on public.post_likes;
create policy "visitors add likes" on public.post_likes for insert to anon, authenticated with check (true);
drop policy if exists "visitors remove own browser like" on public.post_likes;
create policy "visitors remove own browser like" on public.post_likes for delete to anon, authenticated using (true);

create table if not exists public.post_comments (
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references public.posts(id) on delete cascade,
 display_name text not null default 'REALDOCS Reader' check (char_length(display_name) between 1 and 60),
 body text not null check (char_length(body) between 1 and 2000),
 created_at timestamptz not null default now()
);
create index if not exists post_comments_post_id_idx on public.post_comments(post_id);
alter table public.post_comments enable row level security;
drop policy if exists "public reads comments" on public.post_comments;
create policy "public reads comments" on public.post_comments for select to anon, authenticated using (true);
drop policy if exists "visitors submit comments" on public.post_comments;
create policy "visitors submit comments" on public.post_comments for insert to anon, authenticated with check (true);
drop policy if exists "admin moderates comments" on public.post_comments;
create policy "admin moderates comments" on public.post_comments for delete to authenticated
 using (exists(select 1 from public.admin_users a where a.user_id=auth.uid()));
