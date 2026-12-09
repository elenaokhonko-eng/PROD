# FIDReC update on production: runbook

Prepared 9 Dec 2026 by agent 1, in the form of the Part B production runbook of 8 Dec, from the staging runbook
(`fidrec-update-staging-runbook-2026-12-08.md`) and agent 1's review of it (accepted by Elena, 9 Dec). The update's
session reviews it. Nothing here has been applied. **Every step needs Elena's go in her own words, and each migration
needs its own go.** Agent 1 carries the steps out; the update's session gives each migration's SHA-256 from the
release commit immediately before it is applied and checks each result. Settings appear by name only; keys and
sign-ins are never shown or copied.

**Where production stands (from the records of 9 Dec; step 1 confirms each before anything changes):**
- Web and worker on `af196a3` (#172, live 9 Dec 10:34 UTC).
- Database: 46 migrations, the newest `20261128120000_fidrec_sold_upfront`. None of the update's eight.
- Edge functions from `b5a93f3`.
- **Both paid packs are on sale (since 8 Dec), and customers buy them.** Every step below happens on a site that is
  selling.

**What it moves to:** release commit `31340f7d` (`release/fidrec-update-2026-12-09-b`). It contains production's
`af196a3` and main's `1cbaf198` (checked 9 Dec with `git merge-base --is-ancestor`), so the release removes nothing
that is live.

**Production database access:** only through the session pooler. Supabase project `ottnvtqltxinxasedbjp`. SQL is
applied with `psql` in Docker (`postgres:17-alpine`), as on staging, with the connection string passed by the name of
its setting only. A migration is applied with `psql -v ON_ERROR_STOP=1 --single-transaction`, its file and its ledger
row in that one transaction. The corpus files are applied as they are: each starts with `\set ON_ERROR_STOP on` and
has its own `BEGIN`/`COMMIT`, so they are not edited and not wrapped in another transaction (the update's session,
9 Dec).

**Undo files:** `C:\guidebuoy-backups\release-<date>\`, outside the repository. Counts, fingerprints and the
downloaded functions stay there; only counts go into the requirements.

## Before step 1

1. **Staging is done.** Staging steps 1 to 9 are carried out and recorded, each result in the requirements, on
   `31340f7d`. Elena has signed off her walkthrough (staging step 9).
2. **The gate.** The counted runs of the three-run rule (12.65) on `31340f7d`, against staging with the eight
   migrations, the load and the switch on. The KI-1 Safari waiver applies as recorded: no retry.
3. **The corpus check (U-13) passed on staging** for the sections in the release, and staging's 4a gave `{12}`.
4. **Settled before production:**
   - The two "terms not held" lines (15.11, accepted defect 3): approved by Elena on 9 Dec as placeholder wording
     (approvals, Part 14). Accepted defects 5 and 6 (L-56, L-57) go out as recorded in 15.11, with the patch release
     after.
   - The DBS records are in the release commit and in the load: 42 versions, 45 statements, 6 term requests
     (93 READY lines from `confirm.ts`; the update's session, 9 Dec).
   - `deno check` on the five functions at `31340f7d` (Docker, `denoland/deno:2.1.4`, `--node-modules-dir=none`):
     clean for `run_fidrec_pack_v1`, `run_bank_pack_v1` and `bright-function`; `evidence_processed_v2` fails with 24
     errors and `run_case_decision_v1` with 55, the same errors as on main `1cbaf198`, which production's functions
     already come from. 15.11 says "clean before staging": **Elena decides** whether these two deploy as they are.
   - The IP database (staging step 8): not loaded on production unless Elena decides otherwise. Without it the
     "IP locations" section prints nothing.
5. **The corpus SQL files.** The 44 files applied on staging (42 load files, `seed.sql`, `confirm.sql`) are kept in
   the undo folder with their SHA-256. Production gets the same files, checked by hash. The update's session wrote
   them twice from `31340f7d` with identical results; they hold no project reference, address or machine path.
6. **OpenAI.** Staging and production spend from one OpenAI organisation. The remaining limit is checked on the day,
   after the staging walkthrough. When the limit was reached on 6 Dec, both stopped.
7. **The time.** A quiet hour, agreed with Elena. Steps 3 to 7 are done back to back in one sitting: the
   migrations, the load, the functions, then web and worker, with the switch off throughout. The switch (step 8)
   follows only when step 7's checks pass.

| # | Action | Elena approves | How it is checked | How to undo |
|---|---|---|---|---|
| 0 | **Stripe and settings, unchanged.** Elena checks in the dashboard that both price settings on `guidebuoy-prod-web` start with `price_`, and that `FIDREC_UPDATE_SECTIONS_ENABLED` is unset or `false` on web and worker. `pnpm check:env-set` passes for production. | This is her check. | Her word, recorded with the time. | Not applicable. |
| 1 | **Record production before changing it (read only).** (a) The migration ledger from `20261120` on, and the total. (b) The counts step 3 can touch: `public.regulatory_documents`, `public.regulatory_clauses`; and the four rows migration 1 repairs (the two misspelt legacy keys and the swapped FSM-N06/N13 titles): their keys and titles as they are now, for the undo SQL. (c) The Edge functions: the version, updated time and `verify_jwt` of each, with a downloaded copy of the five the release deploys (`supabase functions download`). (d) The names of the Edge secrets (`supabase secrets list`, names only): `FIDREC_UPDATE_SECTIONS_ENABLED` absent or `false`. (e) Render: web and worker live on `af196a3`. (f) Counts only: FIDReC and bank packs being made at that moment, and paid packs sold in the last 24 hours. Write the undo SQL for steps 3 and 4 from (a) to (c). | Her go for step 1. Read only. | 46 migrations, the newest `20261128120000`; none of the eight. Functions as recorded at `b5a93f3`. If anything differs, stop and report. | Nothing to undo. |
| 2 | **Merge the release into main** (pull request from `release/fidrec-update-2026-12-09-b`, merge commit). Main is frozen at `1cbaf198`, which `31340f7d` contains. | The merge. | `git rev-parse origin/main^{tree}` equals the tree of `31340f7d`; required checks green. | Production does not change: Render deploys only on request. To take it back out of main, a revert pull request. |
| 2a | **Elena confirms production's latest backup and its time** (Supabase dashboard, project `ottnvtqltxinxasedbjp`, database backups), and the point-in-time restore window. | This is her check. | She records the time. Steps 3 to 7 start only after it. | The backup is the last resort for steps 3 and 4. |
| 3 | **The eight migrations, in the staging runbook's order, one at a time**: `20261201120000_standards_corpus` to `20261206120000_standards_scheme_statement_reviews`. Before each, its SHA-256 on the clean checkout of `31340f7d` is compared with the hash the update's session gives (migration 7's differs from the staging runbook's `bff39141` value). Each file is applied alone, with its ledger row in the same transaction (`psql` in Docker, as above). | Each migration. | After each: the ledger shows it, no error, the site still answers (`/api/health/live` 200). After all eight: the counts of 1(b) unchanged; `select count(*) from public.standard_documents where legacy_document_id is not null;` equals staging's figure. Nothing a customer sees changes: with the switch off the packs read the legacy tables. | In reverse order, from the undo SQL of step 1: drop what each migration added. The four legacy repairs are reversed only if Elena decides (the corrected names are the right ones). |
| 4 | **The corpus load**: the 42 load files, then `seed.sql`, then `confirm.sql`, applied as they are with `psql` in Docker, the files checked by hash first. Then 4a, read only: the hours of the soft-token delay read from `mas.media_2022_01_digital_banking/3(c)` (the staging runbook's query; figures only, not the text). | The load. | The verified versions and approved statements equal staging's counts as recorded at staging step 4; no verified version of any other document; 4a returns one row, `{12}`. Anything else: stop; the switch stays off. | Delete the loaded rows by document key. The tables are new and nothing reads them while the switch is off. |
| 5 | **The corpus check (U-13) on production**, read only, the query written by `check-coverage.ts` from `31340f7d`. | Running it. | The same result as on staging, with the same sections set aside (FSM-N13; OCBC and UOB terms, accepted defect 3). Any other failure: the switch stays off and Elena decides. | Nothing to undo. |
| 6 | **Five Edge functions**, deployed from a clean checkout of `31340f7d`: `run_fidrec_pack_v1`, `run_bank_pack_v1`, `evidence_processed_v2`, `bright-function`, `run_case_decision_v1`. Between `b5a93f3` and `31340f7d` only these five import the changed shared code (checked 9 Dec). The others stay as they are. **Each keeps its `verify_jwt` setting** as recorded in step 1. Part B's step 1 found `run_bank_pack_v1` and `run_fidrec_pack_v1` with it on and the other three with it off, so: `supabase functions deploy <name> --project-ref ottnvtqltxinxasedbjp`, with `--no-verify-jwt` for `bright-function`, `evidence_processed_v2` and `run_case_decision_v1`. Packs being made at the time (step 1(f), counted again just before) finish first. Each function is deployed separately; the list (`supabase functions list -o json`) is saved before and after. | The deploy, and Elena's decision on the two that fail `deno check`. | Each of the five shows a new version and updated time, with the same `verify_jwt` as before; the others are unchanged. Edge function log: no start-up error. | Deploy the copies downloaded in step 1. Any not downloaded: from `b5a93f3`. |
| 7 | **Web and worker on the merge commit** (Render: one deploy each, `guidebuoy-prod-web` and `guidebuoy-prod-worker`, by commit, with the guard that each is live on `af196a3` first). | The deploy. | Both live on the merge commit. **One minute after live:** `/api/health/live` 200 on `guidebuoyai.sg`; the home page, `/pricing` and `/faq` load. `/pricing` and `/faq` show the line about a pack that goes wrong that replaces the refunds line (`PACK_PROBLEMS_LINE`, approved by Elena 30 Nov); both packs are still offered. The crawl files are fresh (Cloudflare: purge if stale). Web and worker logs: no error at start. | Deploy `af196a3` to both. |
| 8 | **The switch on.** `FIDREC_UPDATE_SECTIONS_ENABLED=true` as a production Edge secret (`supabase secrets set … --project-ref ottnvtqltxinxasedbjp`), and on `guidebuoy-prod-web` and `guidebuoy-prod-worker` in Render, which redeploys both. Render settings are set by Elena in the dashboard if the API is refused. | The switch. | **One minute after both are live again:** the step 7 checks again; the value is read back by name: `supabase secrets list` shows the name for production; Elena confirms the two Render
values in the dashboard. (`pnpm check:env-set` fails while the switch is on: that failure is expected and is not the
check.) Then step 9. | `false` in both places (the Render change redeploys). Cases read with it on keep their fact checks and confirmed facts (switch readiness tests, 8 Dec). |
| 9 | **Proof on production.** Elena's proposal decides how: as on 8 Dec, one purchase of each pack with her own account on a made-up case, live card, refunded at her choice. The FIDReC pack prints the update's sections; its `fidrec_pack_generated` event records `update_flags: 0` against a bank. An OCBC or UOB case prints the "terms not held" line; an uploaded alerts file prints the approved alert-times line (accepted defect 4). | Each purchase, and each refund. | As written in the "Check" column, with the sales script (`C:\guidebuoy-backups\ops\pack-sales.cjs`, counts only). | Refund in Stripe. The made-up case stays on her account unless she asks for it to be removed (a data change, her go). |
| 10 | **After release.** Five minutes after live, IndexNow for the pages that changed (`/pricing`, `/faq`): `node node_modules/tsx/dist/cli.mjs scripts/indexnow-submit.ts --from af196a3 --to <merge commit>`, dry run first. Purge the Cloudflare cache. Watch each sale (Stripe's email and the sales script); for each FIDReC pack sold, its `update_flags` and Elena's look at the pack. Watch the OpenAI limit. | Running IndexNow. Every read of production in this step. | IndexNow accepts the list; the pages show the new line when fetched. | Not applicable. |
| 11 | **Record the release** in the requirements under a new 12.x or 15.x entry: each step's result, time and commit, counts only. | | | |

**Undo order, if the whole release has to come back:** the switch off in both places (step 8), then web and worker to
`af196a3` (step 7), then the functions from step 1's copies (step 6), then the loaded rows (step 4), then the
migrations in reverse (step 3), with the backup of step 2a as the last resort. The migrations come last because the
newer web and functions read what they add.

**Settings that differ between staging and production for this release (names only).**
- `FIDREC_UPDATE_SECTIONS_ENABLED`: on `guidebuoy-prod-web`, `guidebuoy-prod-worker` and as an Edge secret. The only
  new setting the release reads in production.
- `IP_DB_DATABASE_URL`, `IP_DB_DATA_DIR`: optional, for the IP database. Not set unless Elena decides on step 8 of
  the staging runbook for production too.
- The other names new since `af196a3` (`FIDREC_UPDATE_TEST_DATABASE_URL`, `IP_DB_TEST_DATABASE_URL`,
  `STANDARDS_PDFTOTEXT`, `STANDARDS_TEST_PSQL`, `UPDATE_FIDREC_SNAPSHOTS`, `HARBOR_FAILURE_DIAGNOSTICS`,
  `HARBOR_PUBLIC_SKIP_VISUAL`) are read only by tests and scripts.

**Public pages.** `/pricing` and `/faq` change: the refunds line becomes the line about a pack that goes wrong (commit
`c3471b97`, U-22). The reference screenshots of both are taken again on the release branch. No other public page
changes between `af196a3` and `31340f7d`.

**Not known until step 1:** which Edge function versions production runs and their `verify_jwt`; whether the
switch's name already exists as a production secret; production's row counts for the legacy tables; whether
production's legacy rows match the list migration 1 repairs.
