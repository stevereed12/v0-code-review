-- Subscriber metric snapshots (Blue-Chip PEG Board and Rocket Scout).
-- Do not apply this file from a pull request. The owner applies it to the
-- website Supabase project after review. Writes stay on the service role.
-- Reads require a paid or trialing membership, matching the dashboard rule:
-- profiles.subscription_status, or newsletter_subscribers.status, of
-- active or trialing. An unlinked newsletter row counts only when the
-- signed-in email is confirmed and matches.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create or replace function private.white80_paid_subscriber()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select auth.uid()) is not null
    and (
      exists (
        select 1
        from public.profiles
        where id = (select auth.uid())
          and subscription_status in ('active', 'trialing')
      )
      or exists (
        select 1
        from public.newsletter_subscribers
        where user_id = (select auth.uid())
          and status in ('active', 'trialing')
      )
      or exists (
        select 1
        from public.newsletter_subscribers as n
        join auth.users as u on u.id = (select auth.uid())
        where n.user_id is null
          and n.status in ('active', 'trialing')
          and u.email_confirmed_at is not null
          and u.email is not null
          and lower(n.email) = lower(u.email)
      )
    );
$$;

revoke all on function private.white80_paid_subscriber() from public, anon, authenticated, service_role;
grant execute on function private.white80_paid_subscriber() to authenticated;

create table if not exists public.metric_snapshots (
  metric text primary key check (metric in ('peg_board', 'rocket_scout')),
  as_of timestamptz not null,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint metric_snapshots_payload_object check (jsonb_typeof(payload) = 'object'),
  constraint metric_snapshots_no_forbidden_keys check (
    not jsonb_path_exists(payload, '$.**."betty_critique_layer"')
    and not jsonb_path_exists(payload, '$.**."betty_critique"')
    and not jsonb_path_exists(payload, '$.**."top10"')
    and not jsonb_path_exists(payload, '$.**."top10_rank"')
    and not jsonb_path_exists(payload, '$.**."top10_conviction"')
    and not jsonb_path_exists(payload, '$.**."top_10"')
    and not jsonb_path_exists(payload, '$.**."top10_list"')
    and not jsonb_path_exists(payload, '$.**."energy_role"')
    and not jsonb_path_exists(payload, '$.**."energy_entry_call"')
    and not jsonb_path_exists(payload, '$.**."energy_entry"')
    and not jsonb_path_exists(payload, '$.**."entry"')
    and not jsonb_path_exists(payload, '$.**."entry_call"')
    and not jsonb_path_exists(payload, '$.**."entry_note"')
    and not jsonb_path_exists(payload, '$.**."entry_notes"')
    and not jsonb_path_exists(payload, '$.**."stop"')
    and not jsonb_path_exists(payload, '$.**."stop_note"')
    and not jsonb_path_exists(payload, '$.**."stop_notes"')
    and not jsonb_path_exists(payload, '$.**."trade_ticket"')
    and not jsonb_path_exists(payload, '$.**."trade_tickets"')
    and not jsonb_path_exists(payload, '$.**."positions"')
    and not jsonb_path_exists(payload, '$.**."position"')
    and not jsonb_path_exists(payload, '$.**."position_notes"')
    and not jsonb_path_exists(payload, '$.**."conviction"')
    and not jsonb_path_exists(payload, '$.**."judgment_columns_review_before_public"')
    and not jsonb_path_exists(payload, '$.**."source_email"')
    and not jsonb_path_exists(payload, '$.**."gmail_message_id"')
    and not jsonb_path_exists(payload, '$.**."contracts"')
  )
);

comment on table public.metric_snapshots is
  'Latest subscriber snapshot per metric. Service role writes. Paid or trialing members read.';

alter table public.metric_snapshots enable row level security;
alter table public.metric_snapshots force row level security;

revoke all on public.metric_snapshots from public, anon, authenticated, service_role;
grant select on public.metric_snapshots to authenticated;
grant select, insert, update on public.metric_snapshots to service_role;

drop policy if exists metric_snapshots_select_paid on public.metric_snapshots;
create policy metric_snapshots_select_paid
  on public.metric_snapshots
  for select
  to authenticated
  using ((select private.white80_paid_subscriber()));
