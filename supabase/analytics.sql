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
