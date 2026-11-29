# Rocket Board — Pro-only product policy

White80 builds one complete intelligence product per feature. No free tier, public top-five board, or artificially reduced feature set. Membership packaging, price, trials and entitlements are separate decisions. Existing access checks and billing remain unchanged.

- `/rocket-board` redirects to `/dashboard/rocket-board`; the public entry reads no edition and renders no research or sample data.
- The dashboard uses the existing membership check before reading data. All ranked candidates, bull/bear commentary, factor points, quote timestamps, sources, direction filters and five recent compatible editions are available to authorized members. Missing historical ranks are unranked, not zero.
- The protected board shows labeled fictional examples until live distribution is enabled. No OpenAI key is needed to build. The live board reads the same saved edition as The Daily, with no additional model or market-data calls.
- Enable `WHITE80_ROCKET_BOARD_LIVE=1` only after verifying the daily publisher and the project's Massive agreement for member display. The current two-factor Tape Activity v0 methodology is provisional, not a return forecast. The complete Rocket Score requires additional verified inputs in the shared worker.
- Apply the Pro-first policy to The Daily, Asymmetry Index, Track Record and Ticker Intelligence. Public marketing and SEO may describe products without releasing premium research. Review the separately proposed free newsletter signup and public research samples in PR #11 before merging that work.
- Before launch, verify signed-out redirects, nonmember denial, authorized member access, provider coverage and archive dates against real editions. No pricing or subscription changes in this PR.
