create table if not exists public.white80_ops_events (
  event_id uuid primary key,
  session_date date not null,
  mode text not null check (mode in ('shadow','unified')),
  stage text not null,
  status text not null check (status in ('started','ok','degraded','failed','skipped')),
  occurred_at timestamptz not null,
  event jsonb not null,
  received_at timestamptz not null default now(),
  check (event ->> 'eventId' = event_id::text)
);
create index if not exists white80_ops_session_idx on public.white80_ops_events (mode, session_date desc, occurred_at desc);
create index if not exists white80_ops_success_idx on public.white80_ops_events (mode, stage, status, session_date desc);
alter table public.white80_ops_events enable row level security;
revoke all on public.white80_ops_events from public, anon, authenticated, service_role;
grant select, insert on public.white80_ops_events to service_role;
