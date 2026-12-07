-- REALDOCS: add a full article body to existing stories.
-- Run once in Supabase Dashboard > SQL Editor.
alter table public.posts
add column if not exists content text not null default '';
