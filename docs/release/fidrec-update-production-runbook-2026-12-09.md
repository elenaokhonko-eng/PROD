# FIDReC update on production: runbook

Prepared 9 Dec 2026 by agent 1, in the form of the Part B production runbook of 8 Dec, from the staging runbook
(`fidrec-update-staging-runbook-2026-12-08.md`) and agent 1's review of it (accepted by Elena, 9 Dec). The update's
session reviews it. Nothing here has been applied. **Every step needs Elena's go in her own words** (the eight
migrations go in one `db push`: see step 3). Agent 1 carries the steps out; the update's session gives each migration's SHA-256 from the
release commit immediately before it is applied and checks each result. Settings appear by name only; keys and
sign-ins are never shown or copied.

**Route R2 (Elena, 11 Dec; requirements 15.11).** This release is `31340f7d` with steps 0 to 7 and the switch
**off**: `FIDREC_UPDATE_SECTIONS_ENABLED` stays unset or `false` in all three places until the patch that follows this
release. Step 8 waits for that patch. The staging gate's three counted runs and Elena's walkthrough are with the switch
off, as production will be. Staging checks 7.2 and 7.3 move to the patch, which has its own three-run gate with the
switch on.

**Where production stands (from the records of 9 Dec; step 1 confirms each before anything changes):**
- Web and worker on `af196a3` (#172, live 9 Dec 10:34 UTC).
- Database: 46 migrations, the newest `20261128120000_fidrec_sold_upfront`. None of the update's eight.
- Edge functions from `b5a93f3`.
- **Both paid packs are on sale (since 8 Dec), and customers buy them.** Every step below happens on a site that is
  selling.

**What it moves to:** release commit `31340f7d` (`release/fidrec-update-2026-12-09-b`). It contains production's
`af196a3` and main's `1cbaf198` (checked 9 Dec with `git merge-base --is-ancestor`), so the release removes nothing
that is live.

**Production database access:** only through the session pooler. Supabase project `ottnvtqltxinxasedbjp`.
**One method for the eight migrations, on staging and on production** (Elena, 9 Dec; agreed with the update's session,
staging runbook item 9 at `26d9fb1c`), so that the ledger rows are the same on both (same version, same name): the eight migrations with `supabase db push --db-url` (dry run first, no `--include-all`), which writes the
ledger itself; every other file and query with `psql` in Docker (`postgres:17-alpine`), the connection string passed to
the container by the name of its setting only. The corpus files are applied as they are: each starts with
`\set ON_ERROR_STOP on` and has its own `BEGIN`/`COMMIT`, so they are not edited and not wrapped in another
transaction. The connection is checked to name `ottnvtqltxinxasedbjp` before anything runs, as staging's setup checks
its own reference.

**Undo files:** `C:\guidebuoy-backups\release-<date>\`, outside the repository. Counts, fingerprints and the
downloaded functions stay there; only counts go into the requirements.

## Before step 1

1. **Staging is done.** Staging steps 1 to 10 are carried out and recorded, each result in the requirements, on
   `31340f7d`: the three counted gate runs (staging step 9) and Elena's signed-off walkthrough (staging step 10).
2. **The gate.** The counted runs of the three-run rule (12.65) on `31340f7d`, against staging with the eight
   migrations, the load and the switch **off** in all three places (route R2), as production will be. The KI-1 Safari waiver applies as recorded: no retry.
3. **The corpus check (U-13) passed on staging** for the sections in the release, and staging's 4a gave `{12}`.
4. **Settled before production:**
   - The two "terms not held" lines (15.11, accepted defect 3): approved by Elena on 9 Dec as placeholder wording
     (approvals, Part 14). Accepted defects 5 and 6 (L-56, L-57) go out as recorded in 15.11, with the patch release
     after.
   - The DBS records are in the release commit and in the load: 42 versions, 45 statements, 6 term requests
     (93 READY lines from `confirm.ts`; the update's session, 9 Dec).
   - `deno check` on the five functions at `31340f7d`, **run by the update's session** (agent 1 has no Deno; Elena,
     9 Dec), in Docker (`denoland/deno:2.1.4`, `--node-modules-dir=none`):
     clean for `run_fidrec_pack_v1`, `run_bank_pack_v1` and `bright-function`; `evidence_processed_v2` fails with 24
     errors and `run_case_decision_v1` with 55, the same errors as on main `1cbaf198`, which production's functions
     already come from. **Decided (Elena, 9 Dec):** the two deploy as they are, a known defect, the same as
     production (15.11, accepted defect 7).
   - The IP database (staging step 8): not loaded on production unless Elena decides otherwise. Without it the
     "IP locations" section prints nothing.
5. **The corpus SQL files.** The 44 files applied on staging (42 load files, `seed.sql`, `confirm.sql`) are kept in
   the undo folder with their SHA-256. Production gets the same files, checked by hash. The update's session wrote
   them twice from `31340f7d` with identical results; they hold no project reference, address or machine path.
6. **OpenAI.** Staging and production spend from one OpenAI organisation. The remaining limit is checked on the day,
   after the staging walkthrough. When the limit was reached on 6 Dec, both stopped.
7. **The time.** A quiet hour, agreed with Elena, after production's nightly backup (as for staging step 3, which
   runs on 10 Dec after staging's nightly backup, on Elena's go). Steps 3 to 7 are done back to back in one sitting: the
   migrations, the load, the functions, then web and worker, with the switch off throughout. The switch stays off after
   step 7: step 8 waits for the patch (route R2).

| # | Action | Elena approves | How it is checked | How to undo |
|---|---|---|---|---|
| 0 | **Stripe and settings, unchanged.** Elena checks in the dashboard that both price settings on `guidebuoy-prod-web` start with `price_`, and that `FIDREC_UPDATE_SECTIONS_ENABLED` is unset or `false` on web and worker. `pnpm check:env-set` passes for production. | This is her check. | Her word, recorded with the time. | Not applicable. |
| 1 | **Record production before changing it (read only).** (a) The staging runbook's step 1 query (13 rows: the five migrations from 20 Nov on, and the eight with `present = false`), and the total. (b) The staging runbook's step 2 query (at `26d9fb1c`), with `psql` in Docker inside a read-only transaction that is rolled back (the output ends with `ROLLBACK`): the seven counts `regulatory_documents`, `regulatory_clauses`, `legacy_to_copy`, `misspelt_keys`, `both_spellings`, `n06_title_to_fix`, `n13_title_to_fix`. Counts only: no key or title is copied out of production. The inverse `UPDATE`s are the staging runbook's, each used only where its count was 1. (c) The Edge functions: `supabase functions list -o json` saved, the version, updated time and `verify_jwt` of each, and a downloaded copy of the five the release deploys (`supabase functions download`). (d) The Edge secrets (`supabase secrets list`, names and digests only): `FIDREC_UPDATE_SECTIONS_ENABLED` absent, or with the digest of `false` (`fcbcf165908dd18a9e49f7ff27810176db8e9f63b4352213741664245224f8aa`). The name alone does not show the value. (e) Render: web and worker live on `af196a3`, which `31340f7d` contains. (f) Counts only: FIDReC and bank packs being made at that moment, and paid packs sold in the last 24 hours. | Her go for step 1. Read only. | 46 migrations, the newest `20261128120000`; the 13 rows as expected; `both_spellings` 0; the seven counts reported. Functions as recorded at `b5a93f3`. If anything differs, stop and report. | Nothing to undo. |
| 2 | **Merge the release into main** (pull request from `release/fidrec-update-2026-12-09-b`, merge commit). Main is frozen at `1cbaf198`, which `31340f7d` contains. | The merge. | `git rev-parse origin/main^{tree}` equals the tree of `31340f7d`; required checks green. | Production does not change: Render deploys only on request. To take it back out of main, a revert pull request. |
| 2a | **Elena confirms production's latest backup and its time** (Supabase dashboard, project `ottnvtqltxinxasedbjp`, database backups), and the point-in-time restore window. | This is her check. | She records the time. Steps 3 to 7 start only after it. **Restoring this backup on a site that is selling loses every sale, case and document written since it**; the point-in-time window shows how much that would be, for her go for step 3. | The backup is the last resort for steps 3 and 4. |
| 3 | **The eight migrations**, as staging step 3: (3.1) the eight SHA-256 values on the clean checkout of `31340f7d`, compared with the update session's list (migration 7's is `1ea7baea…`, not the `bff39141` value); (3.2) `supabase db push --db-url <production, by name> --dry-run`: exactly the eight, in order, and nothing else; no `--include-all`; (3.3) `supabase db push`, confirming only the dry run's list. `db push` applies the eight in one command. **Decided (Elena, 10 Dec): one go for all eight**, given after she has seen the eight checksums (3.1) and the dry run's list (3.2). | The push, after the dry run's list. | (3.4) The step 1 query: the five, and all eight `present = true`, with the same versions and names as staging's ledger. Then staging's 3.4 query: `regulatory_documents` and `regulatory_clauses` as in step 1(b); `legacy_copied` equals `legacy_to_copy`; `not_draft` 0; `misspelt_keys_left` 0; `n06_wrong_title_left` 0; `n13_wrong_title_left` 0. The site still answers (`/api/health/live` 200). Nothing a customer sees changes, except the corrected names of the four repaired documents where a pack cites them. If the push fails: stop, run the step 1 query, report which are present. | Not piece by piece (`docs/release-operations.md`): the new tables are read by nothing while the switch is off, so the first answer is to stop and leave them. Everything: the backup of step 2a. The four repairs alone: the inverse `UPDATE`s, only if Elena wants the old names back. |
| 4 | **The corpus load**, in the order staging used after its stop on 10 Dec: `seed.sql` (institutions and statement drafts; a bank document is refused until its institution exists), then the 42 load files in name order, then `seed.sql` again (the DBS term requests, which wait for their documents: expected 0/0/0/6), then `confirm.sql`, applied as they are with `psql` in Docker, each its own transaction, the 44 files first checked by hash against staging's. Each file's full output, notices and any error, is kept in its own file in the undo folder `C:\guidebuoy-backups\release-<date>\step4.2-outputs\` (Elena, 10 Dec); on a failure the error is read from that file and nothing is re-run. Then 4a, read only: the hours of the soft-token delay from `mas.media_2022_01_digital_banking/3(c)` (figures only, not the text). | The load. | Staging's 4.3 query: 42 verified versions, 45 approved statements, 6 confirmed term requests, 0 legacy not draft, 0 FSM-N13/N14 verified; 27 rows by document, as on staging. 4a: one row, `{12}`. Anything else: stop; the switch stays off. If a file fails: stop; the files before it stay loaded (read by nothing). | Leave them: nothing reads them while the switch is off. If Elena asks for them to be removed, the update's session writes a delete by document key then; **no such file exists yet**. Or the backup of step 2a. |
| 5 | **The corpus check (U-13) on production**, read only: `coverage.sql` written by `check-coverage.ts` at `31340f7d`, run with `psql` in Docker. | Running it. | `(0 rows)`, as on staging. Any row: stop; the switch stays off. | Nothing to undo. |
| 6 | **Five Edge functions**, deployed from a clean checkout of `31340f7d`: `run_fidrec_pack_v1`, `run_bank_pack_v1`, `evidence_processed_v2`, `bright-function`, `run_case_decision_v1`. Between `b5a93f3` and `31340f7d` only these five import the changed shared code (checked 9 Dec). The others stay as they are. **Each keeps its `verify_jwt` setting** as recorded in step 1. Part B's step 1 found `run_bank_pack_v1` and `run_fidrec_pack_v1` with it on and the other three with it off, so: `supabase functions deploy <name> --project-ref ottnvtqltxinxasedbjp`, with `--no-verify-jwt` for `bright-function`, `evidence_processed_v2` and `run_case_decision_v1`. Packs being made at the time (step 1(f), counted again just before) finish first. Each function is deployed separately; the list (`supabase functions list -o json`) is saved before and after. **First, the staging runbook's 6.2 type check** on the checkout (run by the update's session): the error count of each must be exactly the accepted one, 0 for `run_fidrec_pack_v1`, `run_bank_pack_v1` and `bright-function`, 24 for `evidence_processed_v2`, 55 for `run_case_decision_v1` (accepted defect 7). **Stop** on any other count, higher or lower, or a failure with no count. | The deploy. | Each of the five shows a new version and updated time, with the same `verify_jwt` as before; the others are unchanged. Edge function log: no start-up error. **Expected difference, switch off:** from here both packs say "the institution" where they said "the bank" or "the Complainant's bank", and the bank pack's letter calls it "you" (W-12, `aa6aea0`, Elena's rule of 30 Nov, accepted for this release on 10 Dec, including "institution-account" where the model writes "bank-account"); not a stop. | Deploy the copies downloaded in step 1. Any not downloaded: from `b5a93f3`. |
| 7 | **Web and worker on the merge commit** (Render: one deploy each, `guidebuoy-prod-web` and `guidebuoy-prod-worker`, by commit, with the guard that each is live on `af196a3` first). | The deploy. | Both live on the merge commit. **One minute after live:** `/api/health/live` 200 on `guidebuoyai.sg`; the home page, `/pricing` and `/faq` load. `/pricing` and `/faq` show the line about a pack that goes wrong that replaces the refunds line (`PACK_PROBLEMS_LINE`, approved by Elena 30 Nov); both packs are still offered. The crawl files are fresh (Cloudflare: purge if stale). Web and worker logs: no error at start. | Deploy `af196a3` to both. |
| 8 | **Waits for the patch (route R2, Elena 11 Dec): not part of this release.** Kept for the patch's release. **The switch on.** `FIDREC_UPDATE_SECTIONS_ENABLED=true` in three places: as a production Edge secret (`supabase secrets set … --project-ref ottnvtqltxinxasedbjp`), and on `guidebuoy-prod-web` and `guidebuoy-prod-worker` in Render, each save redeploying the service. If Render refuses agent 1 setting them, Elena sets them in the dashboard (Elena, 9 Dec). | The switch. | **One minute after the last of the three is live:** the step 7 checks again; `supabase secrets list` shows the secret with the digest of `true` (`b5bea41b6c623f7c09f1bf24dcae58ebab3c0cdd90ad966bc43a45b44867e12b`); Elena confirms `true` on both Render services, both redeployed at the merge commit. (`pnpm check:env-set` fails while the switch is on, by design: not a check here.) Then step 9. | `false` in all three places, one minute's wait. Cases read with it on keep their fact checks and confirmed facts (switch readiness tests, 8 Dec). |
| 9 | **No purchase on production for this release** (Elena, 10 Dec: "No purchase"). Instead, read-only production checks, gathered and reported together: (9a) the corpus counts of step 4, 42 verified versions, 45 approved statements, 6 confirmed term requests, 0 legacy not draft, 0 FSM-N13/N14 verified, and 27 rows by document; (9b) the corpus check (U-13) on production returning `(0 rows)`, as at step 5; (9c) the switch **off** (route R2): `supabase secrets list` shows no `FIDREC_UPDATE_SECTIONS_ENABLED`, or shows it with the digest of `false` (`fcbcf165…24f8aa`); Elena confirms it unset or `false` on both Render services; step 0's "unset or `false`" still holds, and `pnpm check:env-set` passes; (9d) the five function versions and `verify_jwt`, as recorded after step 6. With the switch off, the main path rests on staging step 6 (6.4 to 6.6, outputs unchanged with the switch off) and the gate's three counted runs with the switch off. Staging checks 7.1 to 7.3 belong to the patch; 7.1b (10 Dec) is recorded in the staging log. | Her go for the reads. | Each as written; any difference: stop and report. | Nothing to undo. |
| 10 | **After release.** Five minutes after live, IndexNow for the pages that changed (`/pricing`, `/faq`): `node node_modules/tsx/dist/cli.mjs scripts/indexnow-submit.ts --from af196a3 --to <merge commit>`, dry run first. Purge the Cloudflare cache. Watch each sale (Stripe's email and the sales script); for each FIDReC pack sold, its `update_flags` and Elena's look at the pack. Watch the OpenAI limit. | Running IndexNow. Every read of production in this step. | IndexNow accepts the list; the pages show the new line when fetched. | Not applicable. |
| 11 | **Record the release** in the requirements under a new 12.x or 15.x entry: each step's result, time and commit, counts only. | | | |

**The rule for purchases on production (Elena, 10 Dec).** A purchase on production is not a routine step of a
release. A release that changes how a pack is made may have one purchase for its main path, on Elena's go; every
other case rests on the staging checks. Every release has the read-only production checks: here the corpus counts,
the corpus check passing on production, the switch and the function versions, gathered in step 9. **This release has
no purchase on production** (Elena, 10 Dec): the main path rests on the staging checks with the switch off (step 6)
and the gate.

**Undo order, if the whole release has to come back:** first the switch confirmed off in all three places (the Edge
secret unset or `false`, both Render services unset or `false`; under route R2 it is never turned on in this release,
but it is checked and set off first if found on), then web and worker to
`af196a3` (step 7), then the functions from step 1's copies (step 6). The loaded rows (step 4) and the eight migrations (step 3)
are read by nothing once the switch is off, so they are left in place, as step 3's undo says; migrations are not
reversed piece by piece. If the database itself must go back, it is restored from the backup of step 2a. The four
repaired document names are put back by the inverse `UPDATE`s only if Elena wants the old names back.

**Settings that differ between staging and production for this release (names only).**
- `FIDREC_UPDATE_SECTIONS_ENABLED`: on `guidebuoy-prod-web`, `guidebuoy-prod-worker` and as an Edge secret. The only
  new setting the release reads in production. Unset or `false` in all three places for this release (route R2).
- `IP_DB_DATABASE_URL`, `IP_DB_DATA_DIR`: optional, for the IP database. Not set unless Elena decides on step 8 of
  the staging runbook for production too.
- The other names new since `af196a3` (`FIDREC_UPDATE_TEST_DATABASE_URL`, `IP_DB_TEST_DATABASE_URL`,
  `STANDARDS_PDFTOTEXT`, `STANDARDS_TEST_PSQL`, `UPDATE_FIDREC_SNAPSHOTS`, `HARBOR_FAILURE_DIAGNOSTICS`,
  `HARBOR_PUBLIC_SKIP_VISUAL`) are read only by tests and scripts.

**Public pages.** `/pricing` and `/faq` change: the refunds line becomes the line about a pack that goes wrong (commit
`c3471b97`, U-22). The reference screenshots of both are taken again on the release branch. No other public page
changes between `af196a3` and `31340f7d`.

**Not known until step 1:** which Edge function versions production runs and their `verify_jwt`; whether the
switch already exists as a production secret, and with which digest; production's row counts for the legacy tables; whether
production's legacy rows match the list migration 1 repairs.
