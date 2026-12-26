-- Deploy before the web change. Existing visit rows and access controls stay intact.
begin;
set local lock_timeout = '3s';
alter table public.white80_campaign_visits
  drop constraint white80_campaign_visits_source_check,
  add constraint white80_campaign_visits_source_check
    check (source in ('x', 'linkedin', 'youtube', 'instagram', 'facebook', 'tiktok', 'spotify',
      'apple-podcasts', 'podcast', 'white80-email', 'creator', 'reddit', 'search', 'referral'));
commit;
