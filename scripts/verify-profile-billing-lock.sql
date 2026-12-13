-- Reproduces the paid-status hole on a throwaway database, applies the
-- migration, and checks the lock. Refuses to run anywhere else.
--
--   sudo -u postgres psql -d white80_billing_lock_scratch -v ON_ERROR_STOP=1 -f scripts/verify-profile-billing-lock.sql
--
-- Create the empty database first. Do not point this at production.

\set ON_ERROR_STOP on

do $$
begin
  if current_database() is distinct from 'white80_billing_lock_scratch' then
    raise exception 'refusing to run outside white80_billing_lock_scratch (current: %)', current_database();
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin bypassrls;
  else
    alter role service_role bypassrls;
  end if;
end $$;

grant usage on schema public to anon, authenticated, service_role;

create schema if not exists auth;
create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

drop table if exists public.tracker_logs cascade;
drop table if exists public.tracked_signals cascade;
drop table if exists public.watchlists cascade;
drop table if exists public.newsletter_subscribers cascade;
drop table if exists public.profiles cascade;

create table public.profiles (
  id uuid primary key,
  email text,
  stripe_customer_id text,
  subscription_status text default 'inactive',
  subscription_id text,
  subscription_end_date timestamptz,
  polygon_api_key text,
  anthropic_api_key text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  onboarding_completed boolean default false,
  email_opted_out_at timestamptz
);

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  status text not null default 'inactive',
  user_id uuid
);

create table public.watchlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null
);

create table public.tracked_signals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null
);

create table public.tracker_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null
);

alter table public.profiles enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.watchlists enable row level security;
alter table public.tracked_signals enable row level security;
alter table public.tracker_logs enable row level security;

-- The production policy: row owner may update, no WITH CHECK, no trigger.
create policy profiles_select_own on public.profiles for select using (auth.uid() = id);
create policy profiles_insert_own on public.profiles for insert with check (auth.uid() = id);
create policy profiles_update_own on public.profiles for update using (auth.uid() = id);

create policy "subscribers_select_own_email" on public.newsletter_subscribers
  for select to authenticated using (true);

create policy "Users can view their own signals" on public.tracked_signals
  for select using (auth.uid() = user_id);
create policy "Users can insert their own signals" on public.tracked_signals
  for insert with check (auth.uid() = user_id);
create policy "Users can update their own signals" on public.tracked_signals
  for update using (auth.uid() = user_id);
create policy "Users can delete their own signals" on public.tracked_signals
  for delete using (auth.uid() = user_id);

grant all privileges on table public.profiles to anon, authenticated, service_role;
grant all privileges on table public.newsletter_subscribers to anon, authenticated, service_role;
grant all privileges on table public.watchlists to anon, authenticated, service_role;
grant all privileges on table public.tracked_signals to anon, authenticated, service_role;
grant all privileges on table public.tracker_logs to anon, authenticated, service_role;

insert into public.profiles (id, email, subscription_status)
values ('11111111-1111-4111-8111-111111111111', 'member@example.com', 'inactive');

insert into public.newsletter_subscribers (email, status)
values ('member@example.com', 'inactive');

-- Hypothesis: a free signed-in user can mark their own profile paid.
do $$
begin
  perform set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
  execute 'set local role authenticated';
  update public.profiles
    set subscription_status = 'active'
    where id = '11111111-1111-4111-8111-111111111111';
  if not found then
    raise exception 'hypothesis failed: authenticated update did not change subscription_status';
  end if;
end $$;

do $$
begin
  if (select subscription_status from public.profiles where id = '11111111-1111-4111-8111-111111111111')
    is distinct from 'active' then
    raise exception 'hypothesis failed: status was not active after the self-update';
  end if;
end $$;

update public.profiles
set subscription_status = 'inactive',
    stripe_customer_id = null,
    subscription_id = null,
    subscription_end_date = null,
    onboarding_completed = false
where id = '11111111-1111-4111-8111-111111111111';

\ir ../supabase/migrations/202612130001_lock_profile_billing_columns.sql

-- Same self-update is now rejected, and the row stays unpaid.
do $$
begin
  perform set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
  execute 'set local role authenticated';
  begin
    update public.profiles
      set subscription_status = 'active',
          stripe_customer_id = 'cus_free',
          subscription_id = 'sub_free',
          subscription_end_date = now()
      where id = '11111111-1111-4111-8111-111111111111';
    raise exception 'authenticated user was able to write billing columns';
  exception
    when insufficient_privilege then
      null;
  end;
end $$;

do $$
begin
  if (select subscription_status from public.profiles where id = '11111111-1111-4111-8111-111111111111')
    is distinct from 'inactive' then
    raise exception 'subscription_status changed after the rejected update';
  end if;
  if (select stripe_customer_id from public.profiles where id = '11111111-1111-4111-8111-111111111111')
    is not null then
    raise exception 'stripe_customer_id changed after the rejected update';
  end if;
end $$;

-- Columns the scanner and onboarding actually save still work.
do $$
begin
  perform set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
  execute 'set local role authenticated';
  update public.profiles
    set polygon_api_key = 'poly-test',
        anthropic_api_key = 'ant-test',
        onboarding_completed = true,
        updated_at = now()
    where id = '11111111-1111-4111-8111-111111111111';
  if not found then
    raise exception 'legitimate profile self-edit updated 0 rows';
  end if;
end $$;

do $$
begin
  if (select onboarding_completed from public.profiles where id = '11111111-1111-4111-8111-111111111111')
    is not true then
    raise exception 'onboarding_completed was not saved';
  end if;
  if (select subscription_status from public.profiles where id = '11111111-1111-4111-8111-111111111111')
    is distinct from 'inactive' then
    raise exception 'self-edit changed subscription_status';
  end if;
end $$;

-- Opt-out is not a self-edit. The unsubscribe route uses the service role.
do $$
begin
  perform set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
  execute 'set local role authenticated';
  begin
    update public.profiles
      set email_opted_out_at = now()
      where id = '11111111-1111-4111-8111-111111111111';
    raise exception 'authenticated user was able to set email_opted_out_at';
  exception
    when insufficient_privilege then
      null;
  end;
end $$;

-- Inserting a paid profile directly is rejected. A normal insert stays inactive.
do $$
begin
  perform set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
  execute 'set local role authenticated';
  begin
    insert into public.profiles (id, email, subscription_status)
    values ('22222222-2222-4222-8222-222222222222', 'other@example.com', 'active');
    raise exception 'authenticated insert was able to set subscription_status';
  exception
    when insufficient_privilege then
      null;
  end;
  insert into public.profiles (id, email)
  values ('22222222-2222-4222-8222-222222222222', 'other@example.com');
end $$;

do $$
begin
  if (select subscription_status from public.profiles where id = '22222222-2222-4222-8222-222222222222')
    is distinct from 'inactive' then
    raise exception 'inserted profile did not default to inactive';
  end if;
end $$;

-- Stripe webhook / server-action shape, as service_role.
do $$
begin
  execute 'set local role service_role';
  update public.profiles
    set subscription_status = 'active',
        subscription_id = 'sub_123',
        subscription_end_date = '2027-01-01T00:00:00Z',
        updated_at = now()
    where id = '11111111-1111-4111-8111-111111111111';
  if not found then
    raise exception 'service_role could not apply the checkout.session.completed update';
  end if;
  update public.profiles
    set stripe_customer_id = 'cus_123'
    where id = '11111111-1111-4111-8111-111111111111';
  update public.profiles
    set subscription_status = 'past_due',
        updated_at = now()
    where stripe_customer_id = 'cus_123';
  update public.profiles
    set subscription_status = 'canceled',
        subscription_id = null,
        updated_at = now()
    where stripe_customer_id = 'cus_123';
  update public.profiles
    set email_opted_out_at = now()
    where id = '11111111-1111-4111-8111-111111111111';
  update public.newsletter_subscribers
    set status = 'active'
    where email = 'member@example.com';
end $$;

do $$
begin
  if (select subscription_status from public.profiles where id = '11111111-1111-4111-8111-111111111111')
    is distinct from 'canceled' then
    raise exception 'service_role subscription update did not stick';
  end if;
  if (select stripe_customer_id from public.profiles where id = '11111111-1111-4111-8111-111111111111')
    is distinct from 'cus_123' then
    raise exception 'service_role did not save stripe_customer_id';
  end if;
  if (select email_opted_out_at from public.profiles where id = '11111111-1111-4111-8111-111111111111')
    is null then
    raise exception 'service_role could not set email_opted_out_at';
  end if;
  if (select status from public.newsletter_subscribers where email = 'member@example.com')
    is distinct from 'active' then
    raise exception 'service_role could not update newsletter status';
  end if;
end $$;

-- Signed-in users cannot write newsletter entitlement columns either.
do $$
begin
  execute 'set local role authenticated';
  begin
    update public.newsletter_subscribers set status = 'active' where email = 'member@example.com';
    raise exception 'authenticated user was able to update newsletter_subscribers';
  exception
    when insufficient_privilege then
      null;
  end;
end $$;

-- Anon no longer has table access, including the legacy API key columns.
do $$
begin
  execute 'set local role anon';
  begin
    perform 1 from public.profiles;
    raise exception 'anon was able to select profiles';
  exception
    when insufficient_privilege then
      null;
  end;
  begin
    perform 1 from public.newsletter_subscribers;
    raise exception 'anon was able to select newsletter_subscribers';
  exception
    when insufficient_privilege then
      null;
  end;
  begin
    perform 1 from public.watchlists;
    raise exception 'anon was able to select watchlists';
  exception
    when insufficient_privilege then
      null;
  end;
  begin
    perform 1 from public.tracked_signals;
    raise exception 'anon was able to select tracked_signals';
  exception
    when insufficient_privilege then
      null;
  end;
  begin
    perform 1 from public.tracker_logs;
    raise exception 'anon was able to select tracker_logs';
  exception
    when insufficient_privilege then
      null;
  end;
end $$;

-- Scanner signal writes still belong to the signed-in user.
do $$
begin
  perform set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
  execute 'set local role authenticated';
  insert into public.tracked_signals (user_id)
  values ('11111111-1111-4111-8111-111111111111');
end $$;

-- A later table-level UPDATE grant must not reopen the billing columns.
grant update on table public.profiles to authenticated;

do $$
begin
  perform set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
  execute 'set local role authenticated';
  begin
    update public.profiles
      set subscription_status = 'active'
      where id = '11111111-1111-4111-8111-111111111111';
    raise exception 'trigger did not block a table-level update grant';
  exception
    when insufficient_privilege then
      null;
  end;
end $$;

revoke update on table public.profiles from authenticated;
grant update (
  polygon_api_key,
  anthropic_api_key,
  onboarding_completed,
  updated_at
) on table public.profiles to authenticated;

do $$
declare
  billing_cols int;
  safe_cols int;
  anon_grants int;
  subscriber_writes int;
begin
  if (select subscription_status from public.profiles where id = '11111111-1111-4111-8111-111111111111')
    is distinct from 'canceled' then
    raise exception 'trigger test changed subscription_status';
  end if;

  select count(*) into billing_cols
  from information_schema.column_privileges
  where table_schema = 'public'
    and table_name = 'profiles'
    and grantee = 'authenticated'
    and privilege_type = 'UPDATE'
    and column_name in ('subscription_status', 'stripe_customer_id', 'subscription_id', 'subscription_end_date');
  if billing_cols <> 0 then
    raise exception 'authenticated still has UPDATE on % billing column(s)', billing_cols;
  end if;

  select count(*) into safe_cols
  from information_schema.column_privileges
  where table_schema = 'public'
    and table_name = 'profiles'
    and grantee = 'authenticated'
    and privilege_type = 'UPDATE'
    and column_name in ('polygon_api_key', 'anthropic_api_key', 'onboarding_completed', 'updated_at');
  if safe_cols <> 4 then
    raise exception 'expected 4 self-edit UPDATE columns, found %', safe_cols;
  end if;

  select count(*) into anon_grants
  from information_schema.role_table_grants
  where table_schema = 'public'
    and grantee = 'anon'
    and table_name in ('profiles', 'newsletter_subscribers', 'watchlists', 'tracked_signals', 'tracker_logs');
  if anon_grants <> 0 then
    raise exception 'anon still has % grant(s) on the tightened tables', anon_grants;
  end if;

  select count(*) into subscriber_writes
  from information_schema.role_table_grants
  where table_schema = 'public'
    and table_name = 'newsletter_subscribers'
    and grantee = 'authenticated'
    and privilege_type in ('INSERT', 'UPDATE', 'DELETE', 'TRUNCATE');
  if subscriber_writes <> 0 then
    raise exception 'authenticated still has write grants on newsletter_subscribers';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'profiles_update_own'
      and with_check is not null
      and 'authenticated' = any (roles)
  ) then
    raise exception 'profiles_update_own is missing WITH CHECK for authenticated';
  end if;

  if not exists (
    select 1 from pg_trigger
    where tgname = 'profiles_protect_billing_columns'
      and tgrelid = 'public.profiles'::regclass
      and not tgisinternal
  ) then
    raise exception 'billing trigger is missing';
  end if;
end $$;
