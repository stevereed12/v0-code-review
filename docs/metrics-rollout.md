# Subscriber metrics

Two paid-member pages read the latest snapshot of each metric from `metric_snapshots`.

- `/dashboard/peg-board` Blue-Chip PEG Board
- `/dashboard/rocket-scout` Rocket Scout

Both pages and their dashboard links stay hidden unless `WHITE80_METRICS_ENABLED=true`. The default is off. Do not set the flag until the migration is applied and a snapshot has been posted.

The pages use the same membership rule as the Morning Edition: `profiles.subscription_status` or `newsletter_subscribers.status` of `active` or `trialing`. An unlinked newsletter row counts only for a confirmed email. The database enforces that rule with row level security. The service role is the only writer. Authenticated members can select. Anonymous users cannot.

## Apply before turning the flag on

1. Apply `supabase/migrations/202612150001_metric_snapshots.sql` to the website Supabase project. Do not apply it from a review branch.
2. Set a dedicated `WHITE80_METRICS_INGEST_SECRET` of at least 32 characters on the worker and on Vercel. Do not reuse the morning publisher secret or the operations secret. The route rejects a reused secret.
3. Post one PEG snapshot and one Scout snapshot. Confirm a signed-out visitor and a non-member do not receive rows, and a paid member does.
4. Set `WHITE80_METRICS_ENABLED=true` only after that check.

No paid data feed is added. The worker keeps producing the snapshots. This site only stores and displays them.

## Ingest contract

`POST /api/internal/metrics`

Headers:

- `Authorization: Bearer <WHITE80_METRICS_INGEST_SECRET>`
- `Content-Type: application/json`

Maximum body size is 512 KiB.

```json
{
  "metric": "peg_board",
  "asOf": "2026-12-14T13:52:00.000Z",
  "snapshot": {}
}
```

`metric` is `peg_board` or `rocket_scout`. `asOf` is an ISO-8601 timestamp with an offset, not more than 60 seconds in the future. It is the value stored in `metric_snapshots.as_of` and the timestamp the page displays. `snapshot` is the export object.

A successful post upserts the one row for that metric and returns `200`:

```json
{
  "metric": "peg_board",
  "asOf": "2026-12-14T13:52:00.000Z",
  "status": "saved",
  "droppedKeys": ["judgment_columns_review_before_public"]
}
```

`droppedKeys` lists removed key names only. Their values are not echoed and are not stored. Posting again replaces the snapshot.

Other responses: `401` unauthorized, `415` not JSON, `413` too large, `400` invalid JSON, `422` schema or future `asOf`, `503` secret missing, secret reused from another publisher, or storage unavailable.

### peg_board snapshot

The object written by `export_peg.py`: `meta` and `rows`. `columns` is ignored. These keys are removed anywhere they appear and must not be stored: `betty_critique_layer`, `betty_critique`, `top10`, `top10_rank`, `top10_conviction`, `top_10`, `top10_list`, `energy_role`, `energy_entry_call`, `energy_entry`, `entry`, `entry_call`, `entry_note`, `entry_notes`, `stop`, `stop_note`, `stop_notes`, `trade_ticket`, `trade_tickets`, `positions`, `position`, `position_notes`, `conviction`, `judgment_columns_review_before_public`, `source_email`, `gmail_message_id`, `contracts`.

`meta` fields kept: `as_of`, `price_date`, `data_asof_stamp_in_build`, `generated_at`, `source`, `row_count`, `on_buy_list_count`, `over_40pct_count`, `energy_book`, `buy_list_rule`, `warnings`. Counts must match the rows.

Each row keeps the numeric Yahoo fields and flags: `ticker`, `name`, `sector`, `industry`, `in_screen_universe`, `in_sp100`, `tracked_name`, `price`, `price_date`, `mean_target`, `n_analysts`, `upside_pct`, `high_52w`, `target_above_52w_high`, `pct_below_52w_high`, `market_cap`, `eps_last_reported_fy`, `eps_current_fy_est`, `eps_next_fy_est`, `eps_growth_2y_cagr_pct`, `forward_pe`, `peg`, `fy1_eps_revision_90d_pct`, `ev_to_sales`, `cyclical_flag`, `low_base_flag`, `one_off_year_flag`, `score`, `meets_buy_rule`, `on_buy_list`, `over_40pct`, `next_earnings_date`, `energy_book`. Tickers are unique. Unknown keys are dropped.

The Dec 14 fixture posts with `asOf` `2026-12-14T13:52:00.000Z` (5:52 AM PT).

### rocket_scout snapshot

The Scout export object. Kept: `headline` (`title`, `subtitle`, `board_title`), `context_prose`, `state_legend`, `data_quality_flags`, `board`, and optional `history`.

Dropped before storage, in addition to the shared exclusion list: `source_email` (and its Gmail id), `scoring_method_note`, `columns`, `footer`, `as_of`, and `contracts`. A missing sub-score stays `score: null` with its note. The page shows that as `n/a`.

Each board row keeps `rank`, `ticker`, `layer`, `state`, `stock_score`, `contract_score`, `velocity_arrow`, `velocity`, `price`, `chg_3mo_pct`, `sub_scores`, `summary_prose`, `catalysts_prose`, `risk_prose`. `state` is `LAUNCHPAD`, `IGNITION`, `FLIGHT`, `ORBIT`, `REENTRY`, or `WATCH`. Sub-score names are `bottleneck`, `revisions`, `acceleration`, `catalyst`, `expectation_gap`, `valuation`, `price_confirm`.

The Nov 29 fixture posts with `asOf` `2026-11-29T22:02:21.000Z`. The page says the board is older than 8 days when `asOf` is more than 8 days before the request.

## Local seed

With the site running locally and the migration applied to the local database:

```
WHITE80_METRICS_INGEST_SECRET=... node scripts/seed-metrics.mjs
```

`WHITE80_METRICS_SEED_URL` defaults to `http://127.0.0.1:3000`. The script exits if the URL is not `http` on `localhost`, `127.0.0.1`, or `::1`. Fixtures live in `fixtures/metrics/`.
