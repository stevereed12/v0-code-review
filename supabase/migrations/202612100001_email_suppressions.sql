-- Email suppressions for the public unsubscribe route and the private list
-- the morning worker reads. Do not apply this from a review branch.
-- Apply it to the website Supabase project before unsubscribe traffic is served.

create table if not exists public.email_suppressions (
  email text primary key,
  suppressed_at timestamptz not null default now(),
  source text not null default 'unsubscribe' check (source in ('unsubscribe', 'one-click')),
  constraint email_suppressions_email_normalized check (
    email = lower(btrim(email))
    and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
  )
);

create index if not exists email_suppressions_suppressed_at_idx
  on public.email_suppressions (suppressed_at desc);

alter table public.email_suppressions enable row level security;
revoke all on public.email_suppressions from public, anon, authenticated, service_role;
grant select, insert, update on public.email_suppressions to service_role;

-- Opt out of email only. Billing, subscription status, and Stripe ids stay as they are.
do $$
begin
  if to_regclass('public.newsletter_subscribers') is not null then
    alter table public.newsletter_subscribers add column if not exists email_opted_out_at timestamptz;
  end if;
  if to_regclass('public.profiles') is not null then
    alter table public.profiles add column if not exists email_opted_out_at timestamptz;
  end if;
end $$;
