-- REALDOCS: security fixes for story likes and views
-- Run ONCE in Supabase Dashboard > SQL Editor, THEN deploy the new App.jsx.
-- (Deploy order matters: the new site code uses has_liked / unlike_post.)
--
-- Problem fixed: any visitor could read every visitor_id and delete other
-- people's likes ("delete using (true)"). Now:
--   * visitor_id can no longer be read by the public
--   * likes can only be removed through unlike_post(), which needs the
--     visitor's own private id

-- 1) Remove the unsafe public delete rights on likes
drop policy if exists "visitors remove own browser like" on public.post_likes;
revoke delete on public.post_likes from anon, authenticated;

-- 2) Public can still count likes/views, but cannot read visitor_id
revoke select on public.post_likes from anon, authenticated;
grant select (id, post_id, created_at) on public.post_likes to anon, authenticated;

revoke select on public.post_views from anon, authenticated;
grant select (id, post_id, created_at) on public.post_views to anon, authenticated;

-- 3) Safe helper functions (they only answer for the visitor id you pass in).
-- Parameters are text and columns are compared as text, so this works whether
-- your post_id / visitor_id columns are uuid or bigint.
drop function if exists public.has_liked(text, text);
drop function if exists public.unlike_post(text, text);

create or replace function public.has_liked(p_post text, p_visitor text)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1 from public.post_likes
    where post_id::text = p_post and visitor_id::text = p_visitor
  );
$$;

create or replace function public.unlike_post(p_post text, p_visitor text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.post_likes
  where post_id::text = p_post and visitor_id::text = p_visitor;
$$;

revoke all on function public.has_liked(text, text) from public;
revoke all on function public.unlike_post(text, text) from public;
grant execute on function public.has_liked(text, text) to anon, authenticated;
grant execute on function public.unlike_post(text, text) to anon, authenticated;

-- ROLLBACK (only if something breaks):
--   grant select on public.post_likes, public.post_views to anon, authenticated;
--   create policy "visitors remove own browser like" on public.post_likes
--     for delete to anon, authenticated using (true);
--   grant delete on public.post_likes to anon, authenticated;
