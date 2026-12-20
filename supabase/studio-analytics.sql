-- REALDOCS STUDIO ANALYTICS
-- Traffic events and revenue management

create table if not exists public.site_analytics_events (
    id uuid primary key default gen_random_uuid(),
    visitor_id uuid not null,
    session_id uuid not null,
    event_type text not null
        check (event_type in ('page_view', 'heartbeat', 'story_share')),
    page_path text not null default '/',
    page_title text not null default '',
    created_at timestamptz not null default now()
);

create index if not exists site_analytics_events_created_at_idx
on public.site_analytics_events(created_at desc);

create index if not exists site_analytics_events_visitor_idx
on public.site_analytics_events(visitor_id);

create index if not exists site_analytics_events_session_idx
on public.site_analytics_events(session_id);

create index if not exists site_analytics_events_path_idx
on public.site_analytics_events(page_path);

alter table public.site_analytics_events enable row level security;

drop policy if exists "Visitors submit analytics events"
on public.site_analytics_events;

create policy "Visitors submit analytics events"
on public.site_analytics_events
for insert to anon, authenticated
with check (
    event_type in ('page_view', 'heartbeat', 'story_share')
    and char_length(page_path) <= 500
    and char_length(page_title) <= 300
);

drop policy if exists "Admins read analytics events"
on public.site_analytics_events;

create policy "Admins read analytics events"
on public.site_analytics_events
for select to authenticated
using (
    exists (
        select 1
        from public.admin_users a
        where a.user_id = auth.uid()
    )
);

grant insert on public.site_analytics_events to anon, authenticated;
grant select on public.site_analytics_events to authenticated;


-- REVENUE MANAGEMENT

create table if not exists public.revenue_entries (
    id uuid primary key default gen_random_uuid(),
    source text not null
        check (source in ('AdSense', 'Sponsorship', 'Other')),
    amount numeric(14,2) not null check (amount >= 0),
    currency text not null default 'USD',
    description text not null default '',
    revenue_date date not null default current_date,
    impressions bigint check (impressions is null or impressions >= 0),
    clicks bigint check (clicks is null or clicks >= 0),
    created_by uuid references auth.users(id) on delete set null,
    created_at timestamptz not null default now()
);

create index if not exists revenue_entries_date_idx
on public.revenue_entries(revenue_date desc);

create index if not exists revenue_entries_source_idx
on public.revenue_entries(source);

alter table public.revenue_entries enable row level security;

drop policy if exists "Admins manage revenue entries"
on public.revenue_entries;

create policy "Admins manage revenue entries"
on public.revenue_entries
for all to authenticated
using (
    exists (
        select 1
        from public.admin_users a
        where a.user_id = auth.uid()
    )
)
with check (
    exists (
        select 1
        from public.admin_users a
        where a.user_id = auth.uid()
    )
);

grant select, insert, update, delete
on public.revenue_entries to authenticated;

