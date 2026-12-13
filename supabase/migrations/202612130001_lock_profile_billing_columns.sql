-- Signed-in users could set their own profiles.subscription_status to active
-- because profiles_update_own only checks the row owner and authenticated
-- has UPDATE on every column. requireMorningMembership treats that status
-- as a paid membership. This migration makes the billing columns writable
-- only by service_role (Stripe webhook and server actions) and by the
-- table owner / supabase_admin.
--
-- Apply it to the website database on purpose. Shipping this file does not
-- run it.
--
-- polygon_api_key and anthropic_api_key stay. The scanner still reads and
-- writes them (legacy onboarding, settings, resolveApiKeys), and existing
-- rows have values. Anon loses every grant on this table, so the public
-- API key cannot read them. A signed-in user can still read and update
-- their own keys.

create or replace function public.protect_profile_billing_columns()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user in ('service_role', 'postgres', 'supabase_admin') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.stripe_customer_id is not null
      or new.subscription_id is not null
      or new.subscription_end_date is not null
      or new.subscription_status is distinct from 'inactive'
    then
      raise exception 'billing fields are server-managed'
        using errcode = '42501';
    end if;
    return new;
  end if;

  if new.stripe_customer_id is distinct from old.stripe_customer_id
    or new.subscription_status is distinct from old.subscription_status
    or new.subscription_id is distinct from old.subscription_id
    or new.subscription_end_date is distinct from old.subscription_end_date
  then
    raise exception 'billing fields are server-managed'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.protect_profile_billing_columns() from public, anon, authenticated;
grant execute on function public.protect_profile_billing_columns() to service_role;

drop trigger if exists profiles_protect_billing_columns on public.profiles;
create trigger profiles_protect_billing_columns
  before insert or update on public.profiles
  for each row
  execute function public.protect_profile_billing_columns();

-- Column privileges are the API enforcement. The trigger still blocks a
-- later table-level UPDATE grant from reopening the same hole.
revoke insert, update, delete, truncate, references, trigger on table public.profiles from authenticated;
grant insert (
  id,
  email,
  polygon_api_key,
  anthropic_api_key,
  onboarding_completed,
  created_at,
  updated_at
) on table public.profiles to authenticated;
grant update (
  polygon_api_key,
  anthropic_api_key,
  onboarding_completed,
  updated_at
) on table public.profiles to authenticated;

-- Newsletter status is the other paid check. The app writes it only with
-- the service role. Leave signed-in users a SELECT of their own row.
revoke insert, update, delete, truncate, references, trigger on table public.newsletter_subscribers from authenticated;

-- Anon has no policies that succeed (auth.uid() is null) but held full
-- table grants, including TRUNCATE, which ignores row level security.
revoke all privileges on table public.profiles from anon, public;
revoke all privileges on table public.newsletter_subscribers from anon, public;
revoke all privileges on table public.watchlists from anon, public;
revoke all privileges on table public.tracked_signals from anon, public;
revoke all privileges on table public.tracker_logs from anon, public;

revoke truncate, references, trigger on table public.watchlists from authenticated;
revoke truncate, references, trigger on table public.tracked_signals from authenticated;
revoke truncate, references, trigger on table public.tracker_logs from authenticated;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

notify pgrst, 'reload schema';

-- Rollback (re-opens the self-serve paid status hole):
-- drop trigger if exists profiles_protect_billing_columns on public.profiles;
-- drop function if exists public.protect_profile_billing_columns();
-- drop policy if exists profiles_select_own on public.profiles;
-- create policy profiles_select_own on public.profiles for select using ((select auth.uid()) = id);
-- drop policy if exists profiles_insert_own on public.profiles;
-- create policy profiles_insert_own on public.profiles for insert with check ((select auth.uid()) = id);
-- drop policy if exists profiles_update_own on public.profiles;
-- create policy profiles_update_own on public.profiles for update using ((select auth.uid()) = id);
-- grant select, insert, update, delete, truncate, references, trigger
--   on table public.profiles to anon, authenticated;
-- grant select, insert, update, delete, truncate, references, trigger
--   on table public.newsletter_subscribers to anon, authenticated;
-- grant select, insert, update, delete, truncate, references, trigger
--   on table public.watchlists to anon, authenticated;
-- grant select, insert, update, delete, truncate, references, trigger
--   on table public.tracked_signals to anon, authenticated;
-- grant select, insert, update, delete, truncate, references, trigger
--   on table public.tracker_logs to anon, authenticated;
