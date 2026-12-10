-- Grid & Compute Brief hidden waitlist.
-- NOT APPLIED by the pull request that adds this file. Apply it manually in a
-- non-production Supabase project before a preview deployment writes to it.
-- Do not run this against production until Steven approves go-live.
--
-- ip_hash and user_agent_hash are salted SHA-256 digests. The raw IP and user
-- agent are not stored. Email is stored lowercased and is unique.

create table if not exists public.grid_waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  consent boolean not null,
  consent_text text not null,
  consent_text_version text not null,
  created_at timestamptz not null default now(),
  reserved boolean not null default false,
  reserved_at timestamptz,
  would_pay text,
  tickers text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  ref text,
  user_agent_hash text,
  ip_hash text,
  constraint grid_waitlist_email_unique unique (email),
  constraint grid_waitlist_email_lower check (email = lower(email)),
  constraint grid_waitlist_email_shape check (email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' and char_length(email) <= 254),
  constraint grid_waitlist_consent_required check (consent),
  constraint grid_waitlist_reserved_at check ((reserved = false and reserved_at is null) or (reserved = true and reserved_at is not null)),
  constraint grid_waitlist_would_pay check (would_pay is null or would_pay in ('Nothing, I''d read it free', 'Up to $19', '$20-40', '$40+')),
  constraint grid_waitlist_tickers_len check (tickers is null or char_length(tickers) <= 80),
  constraint grid_waitlist_utm_len check (
    (utm_source is null or char_length(utm_source) <= 80)
    and (utm_medium is null or char_length(utm_medium) <= 80)
    and (utm_campaign is null or char_length(utm_campaign) <= 80)
    and (utm_content is null or char_length(utm_content) <= 80)
    and (ref is null or char_length(ref) <= 80)
  ),
  constraint grid_waitlist_hash_shape check (
    (ip_hash is null or ip_hash ~ '^[a-f0-9]{64}$')
    and (user_agent_hash is null or user_agent_hash ~ '^[a-f0-9]{64}$')
  )
);

comment on column public.grid_waitlist.ip_hash is 'Salted SHA-256 of the client IP. For dedupe only. The raw IP is not stored.';
comment on column public.grid_waitlist.user_agent_hash is 'Salted SHA-256 of the user agent. The raw user agent is not stored.';

create index if not exists grid_waitlist_created_idx on public.grid_waitlist (created_at desc);
create index if not exists grid_waitlist_ip_idx on public.grid_waitlist (ip_hash, created_at desc);

create table if not exists public.grid_events (
  id uuid primary key default gen_random_uuid(),
  event text not null,
  path text not null,
  ts timestamptz not null default now(),
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  ref text,
  visitor_id text,
  referrer_host text,
  email_hash text,
  would_pay text,
  constraint grid_events_event check (event in ('grid_view', 'grid_sample_view', 'grid_signup', 'grid_reserve')),
  constraint grid_events_path check (path in ('/grid', '/grid/sample')),
  constraint grid_events_visitor check (visitor_id is null or visitor_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'),
  constraint grid_events_email_hash check (email_hash is null or email_hash ~ '^[a-f0-9]{64}$'),
  constraint grid_events_referrer check (referrer_host is null or char_length(referrer_host) <= 253),
  constraint grid_events_would_pay check (would_pay is null or would_pay in ('Nothing, I''d read it free', 'Up to $19', '$20-40', '$40+')),
  constraint grid_events_utm_len check (
    (utm_source is null or char_length(utm_source) <= 80)
    and (utm_medium is null or char_length(utm_medium) <= 80)
    and (utm_campaign is null or char_length(utm_campaign) <= 80)
    and (utm_content is null or char_length(utm_content) <= 80)
    and (ref is null or char_length(ref) <= 80)
  )
);

create index if not exists grid_events_view_idx on public.grid_events (utm_source, utm_content, visitor_id) where event = 'grid_view';
create index if not exists grid_events_event_ts_idx on public.grid_events (event, ts desc);

alter table public.grid_waitlist enable row level security;
alter table public.grid_events enable row level security;

revoke all on public.grid_waitlist from public, anon, authenticated, service_role;
grant select, insert, update on public.grid_waitlist to service_role;

revoke all on public.grid_events from public, anon, authenticated, service_role;
grant select, insert on public.grid_events to service_role;

-- signup_rate = signups / unique visitors. reservation_rate = reservations / signups.
-- Unique visitors are distinct visitor_id values on grid_view. A person counted under
-- two sources is counted in each source row. Totals count that person once.
-- Blank utm values are reported as (none). Cost per signup is not stored.

create or replace view public.grid_demand_by_source
with (security_invoker = true) as
with visitors as (
  select
    coalesce(nullif(utm_source, ''), '(none)') as utm_source,
    coalesce(nullif(utm_content, ''), '(none)') as utm_content,
    count(distinct visitor_id) as unique_visitors
  from public.grid_events
  where event = 'grid_view' and visitor_id is not null
  group by 1, 2
),
signups as (
  select
    coalesce(nullif(utm_source, ''), '(none)') as utm_source,
    coalesce(nullif(utm_content, ''), '(none)') as utm_content,
    count(*) as signups,
    count(*) filter (where reserved) as reservations
  from public.grid_waitlist
  group by 1, 2
)
select
  coalesce(v.utm_source, s.utm_source) as utm_source,
  coalesce(v.utm_content, s.utm_content) as utm_content,
  coalesce(v.unique_visitors, 0) as unique_visitors,
  coalesce(s.signups, 0) as signups,
  coalesce(s.reservations, 0) as reservations,
  case
    when coalesce(v.unique_visitors, 0) = 0 then null
    else round(coalesce(s.signups, 0)::numeric / v.unique_visitors, 4)
  end as signup_rate,
  case
    when coalesce(s.signups, 0) = 0 then null
    else round(coalesce(s.reservations, 0)::numeric / s.signups, 4)
  end as reservation_rate
from visitors v
full outer join signups s
  on v.utm_source = s.utm_source and v.utm_content = s.utm_content;

create or replace view public.grid_demand_summary
with (security_invoker = true) as
select
  (select count(distinct visitor_id) from public.grid_events where event = 'grid_view' and visitor_id is not null) as unique_visitors,
  (select count(*) from public.grid_waitlist) as signups,
  (select count(*) from public.grid_waitlist where reserved) as reservations,
  case
    when (select count(distinct visitor_id) from public.grid_events where event = 'grid_view' and visitor_id is not null) = 0 then null
    else round(
      (select count(*) from public.grid_waitlist)::numeric
      / (select count(distinct visitor_id) from public.grid_events where event = 'grid_view' and visitor_id is not null),
      4
    )
  end as signup_rate,
  case
    when (select count(*) from public.grid_waitlist) = 0 then null
    else round(
      (select count(*) from public.grid_waitlist where reserved)::numeric
      / (select count(*) from public.grid_waitlist),
      4
    )
  end as reservation_rate;

create or replace view public.grid_would_pay_distribution
with (security_invoker = true) as
select coalesce(nullif(would_pay, ''), '(unset)') as would_pay, count(*)::bigint as signups
from public.grid_waitlist
group by 1;

revoke all on public.grid_demand_by_source from public, anon, authenticated, service_role;
revoke all on public.grid_demand_summary from public, anon, authenticated, service_role;
revoke all on public.grid_would_pay_distribution from public, anon, authenticated, service_role;
grant select on public.grid_demand_by_source to service_role;
grant select on public.grid_demand_summary to service_role;
grant select on public.grid_would_pay_distribution to service_role;
