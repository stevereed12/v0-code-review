begin;

create table if not exists public.white80_campaign_visits (
  id uuid primary key,
  source text not null check (source in ('x', 'linkedin', 'youtube', 'instagram', 'facebook', 'tiktok', 'spotify', 'apple-podcasts', 'podcast', 'white80-email', 'creator', 'reddit', 'search', 'referral')),
  medium text check (medium in ('organic-social', 'podcast', 'email', 'partner', 'organic-search', 'referral')),
  campaign text check (campaign in ('first-100', 'the-tape-and-the-thesis', 'research-guide')),
  visited_at timestamptz not null default now()
);

create index if not exists white80_campaign_visits_visited_at_idx
  on public.white80_campaign_visits (visited_at, id);

alter table public.white80_campaign_visits enable row level security;
revoke all on table public.white80_campaign_visits from public, anon, authenticated, service_role;
grant select, insert on table public.white80_campaign_visits to service_role;

commit;
