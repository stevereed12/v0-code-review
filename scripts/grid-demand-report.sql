-- Read-only counts for the hidden Grid & Compute Brief waitlist.
-- Apply supabase/migrations/202612100001_grid_waitlist.sql first, in a
-- non-production database. Do not run this against production until Steven
-- approves the migration.
--
-- signup_rate = signups / unique visitors
-- reservation_rate = reservations / signups
-- Cost per signup is not in the database. Divide spend you already have by
-- signups for a paid utm_source.

select * from public.grid_demand_by_source order by unique_visitors desc, utm_source, utm_content;
select * from public.grid_demand_summary;
select * from public.grid_would_pay_distribution;
