# U-27 with W-2 to W-4 on production: runbook

Prepared 14 Dec 2026 by agent 1, from the FIDReC update production runbook of 9 Dec
(`fidrec-update-production-runbook-2026-12-09.md`) and the release of 13 Dec that followed it (requirements 15.17).
The update's session checks it against the 9 Dec runbook and the switch-on rules. Nothing here has been applied, and
nothing in it has been read from production: step 1 reads production, on Elena's go. **Every step needs Elena's go in
her own words, at the time; a go for one step is not a go for the next.** Settings appear by name only; keys and
sign-ins are never shown or copied.

**Marked ⚑: needs Elena's decision before the step it names.**

**What this release is (Elena, 14 Dec; requirements 15.18).** The patch release: U-27 (the alerts file read page by
page) and W-2 to W-4 (the pack page's "made from the facts you confirmed" line, "Download PDF"/"Download Word", and
"Your Bank dispute pack"). W-1 is not in it; it moves later. Release commit
`d35fbbcb09914a379709c13d289df2d98347ff31` on `release/u27-w24-2026-12-14-b`, locked: `d8805324` (U-27 at `2f203ab1` plus the
type-only fix of item 2 below) with `fix/walkthrough-w1-w4` at `3af4ce2b` merged in (`--no-ff`). It replaces `a857955`
(`release/u27-w24-2026-12-14`, kept locked), which differs from it only by that fix. Unlike 13 Dec, **this release turns the switch on** (step 8).

**Where production stands (from the records of 13 Dec, 15.17; step 1 confirms each before anything changes):**
- Web and worker live on `0b6c61c7` (main, the merge of `31340f7d`), since 15:18 and 15:15 UTC on 13 Dec.
- Database: 54 migrations; the corpus loaded (42 verified versions, 45 approved statements, 6 confirmed term requests).
- Edge functions, as listed after step 6 of 13 Dec (`step9d-functions.json`):

  | Function | Version | `verify_jwt` |
  |---|---|---|
  | `run_fidrec_pack_v1` | v3 | on |
  | `run_bank_pack_v1` | v3 | on |
  | `evidence_processed_v2` | v4 | off |
  | `bright-function` | v6 | off |
  | `run_case_decision_v1` | v5 | off |
  | `run_case_extract_v4` | v4 | off (not deployed by this release) |

- The switch `FIDREC_UPDATE_SECTIONS_ENABLED` off in all three places (13 Dec step 9c: the Edge secret absent or with
  the digest of `false`; Elena confirmed both Render services unset or `false`).
- Both paid packs on sale. Every step below happens on a site that is selling.

**What changes between `0b6c61c7` and the release (checked 14 Dec on a clean checkout of `d35fbbcb`):**
- **No migrations** (`git diff --name-status 31340f7d d35fbbcb -- supabase/migrations` is empty), **no corpus load**.
- **No new setting.** The only setting the new code reads is `FIDREC_UPDATE_SECTIONS_ENABLED`.
- **No public page changes.** The changed screens are the case dashboard and the free evaluation (signed in), plus a
  new route, `/api/cases/[caseId]/free-evaluation/docx`, with the same access check as the PDF route.
- **Functions:** by import closure, six functions use changed code: the five below and `run_case_extract_v4`. The
  only change `run_case_extract_v4` sees is in `_shared/model-usage.ts`, two new exports
  (`GEMINI_THINKING_LEVEL`, `evidenceGenerationConfig`) that it does not import, so it runs the same and is **not**
  deployed. The five deployed: `run_fidrec_pack_v1`, `run_bank_pack_v1`, `evidence_processed_v2`, `bright-function`,
  `run_case_decision_v1`.
- `0b6c61c7`'s tree equals `31340f7d`'s, and `31340f7d` is in `d35fbbcb`, so the release removes nothing that is live.

**Production database access** (reads only in this release): only through the session pooler, project
`ottnvtqltxinxasedbjp`, with `psql` in Docker (`postgres:17-alpine`), the connection string passed to the container by
the name of its setting only, inside `begin transaction read only; … rollback;`. The connection is checked to name
`ottnvtqltxinxasedbjp` before anything runs.

**Undo files:** `C:\guidebuoy-backups\release-<date>\`, outside the repository.

## Before step 1

1. **Staging is done on `d35fbbcb`, with the switch on** (Elena's overnight go of 14 Dec): the five functions, web and
   worker deployed; the switch on in all three staging places; the gate's three counted runs (rules 4.6 and 4.7: at
   most six attempts, no retry of a failed run); and Elena's signed-off walkthrough
   (`u27-w24-staging-walkthrough-2026-12-14.md`). Each result in the requirements.
2. **The type check (decided, Elena, 14 Dec).** At `a857955`, `evidence_processed_v2` had 27 errors against the 24
   accepted: three new, all in U-27's code. Elena: fix them only if the fix is type-only and changes no behaviour. Fixed
   in `d8805324` (two lines: a parameter type and an `as` assertion; confirmed type-only by the update's session;
   contracts, tsc and the replay of the ten saved run-3 readings unchanged). `deno check` at `d35fbbcb` (Docker,
   `denoland/deno:2.1.4`, `--node-modules-dir=none`; agent 1, and again by the update's session): `run_fidrec_pack_v1` 0,
   `run_bank_pack_v1` 0, `bright-function` 0, `evidence_processed_v2` 24 (the same messages as at `31340f7d`),
   `run_case_decision_v1` 55. `run_case_extract_v4` has 104 errors at both `31340f7d` and the release (the same 104
   lines): accepted by Elena as existing (14 Dec) and recorded in the follow-ups; it is not deployed.
3. **The switch on: wording.** The customer-facing sentences the switch turns on (the update's sections, the "terms
   not held" lines approved as placeholder wording on 9 Dec, and U-27's alert lines) have Elena's approval as recorded
   in the approvals ("Documents cited in the sections above": approved 30 Nov, approvals W-14; the code comment at
   `fidrec-pack-pdf.ts:30` that says it awaits approval is out of date, a comment only). ⚑ If any sentence printed with the switch on during the staging walkthrough has no recorded
   approval, it is listed for her before step 8.
4. **OpenAI.** Staging and production spend from one OpenAI organisation. With the switch on, each FIDReC pack and
   each alerts file reads more. Elena reads the remaining limit on the day, after the staging walkthrough; when it is
   reached, both stop (it shows as "couldn't check your facts").
5. **The time.** A quiet hour, agreed with Elena. Steps 6 and 7 back to back, switch off; then 7a and step 8.

## The steps

Times are from 13 Dec unless marked.

| # | Action | Elena approves | How it is checked | How to undo | Time |
|---|---|---|---|---|---|
| 0 | **Stripe and settings, unchanged.** Elena checks in the dashboard that both price settings on `guidebuoy-prod-web` start with `price_`, and that `FIDREC_UPDATE_SECTIONS_ENABLED` is unset or `false` on web and worker (the Render key gets 403 on env-vars, so agent 1 cannot read them). `pnpm check:env-set` passes for production. | Her check. | Her word, recorded with the time. | Not applicable. | 5 min |
| 1 | **Record production before changing it (read only).** (a) The ledger: 54 migrations, the newest as recorded on 13 Dec. (b) The corpus counts of 13 Dec step 9a (42 / 45 / 6 / 0 / 0, 27 rows by document). (c) The Edge functions: `supabase functions list -o json` saved, updated time (`updated_at`), bundle hash (`ezbr_sha256`), `verify_jwt` and version of each, and a downloaded copy of the five (`supabase functions download`, into `functions-before`). (d) The Edge secrets, names and digests only: `FIDREC_UPDATE_SECTIONS_ENABLED` absent, or with the digest of `false` (`fcbcf165908dd18a9e49f7ff27810176db8e9f63b4352213741664245224f8aa`). (e) Render: web and worker live on `0b6c61c7`, branch `main`, autoDeploy off. (f) Counts only: FIDReC and bank packs being made at that moment, and paid packs sold in the last 24 hours. | Her go for step 1. Read only. | Each as listed under "Where production stands". Anything different: stop and report. | Nothing to undo. | 10 min |
| 2 | **Merge the release into main** (pull request from `release/u27-w24-2026-12-14-b`, merge commit). Main is at `0b6c61c7`. | The merge. | `git rev-parse origin/main^{tree}` equals the tree of `d35fbbcb` (main's tree is `31340f7d`'s, which `d35fbbcb` contains, so no conflict is expected); required checks green. Record the merge commit's ID. | Production does not change: Render deploys only on request. To take it out of main, a revert pull request. | 10 min |
| 2a | **Elena confirms production's latest backup and its time**, and the point-in-time window. No database change is planned in this release; the backup is the last resort only. | Her check. | She records the time. | Not applicable. | 2 min |
| 3 | **No migrations in this release.** Not applicable. | | | | |
| 4 | **No corpus load in this release.** Not applicable. | | | | |
| 5 | **The corpus check moves to 7a**, just before the switch (U-13 below). The corpus does not change in this release. | | | | |
| 6 | **Five Edge functions** from a clean checkout of `d35fbbcb`, one at a time, each keeping its `verify_jwt` as recorded in step 1: `supabase functions deploy run_bank_pack_v1 --project-ref ottnvtqltxinxasedbjp` and the same for `run_fidrec_pack_v1` (on); `--no-verify-jwt` for `bright-function`, `evidence_processed_v2` and `run_case_decision_v1`. Packs being made at the time (step 1(f), counted again just before) finish first. **First, the type check** on the checkout: 0, 0, 0 for `run_fidrec_pack_v1`, `run_bank_pack_v1`, `bright-function`; 55 for `run_case_decision_v1`; 24 for `evidence_processed_v2` ("Before step 1", item 2). **Stop** on any other count, or a failure with no count. The function list is saved before and after. | The deploy. | **Each function is judged by its update time (`updated_at`) and bundle hash (`ezbr_sha256`) against the list saved in step 1; the version number is supporting evidence only.** (On staging, between the deploy of 13 Dec and 14 Dec 09:50 SGT, all ten functions' version numbers rose by one with no deploy: update time, bundle hash, `verify_jwt` and status unchanged. A number alone can neither show nor rule out a deploy.) `run_fidrec_pack_v1`, `run_bank_pack_v1`, `evidence_processed_v2` and `bright-function`: a new update time from this step and a new bundle hash, `verify_jwt` as in step 1; the version is expected one up (if step 1 finds the versions above: v4, v4, v5, v7), and a different number with the right time and hash is reported, not a stop. `run_case_decision_v1`: its only changed import is a TypeScript interface (`update/contract.ts`, 6 type lines), removed before bundling, so the CLI reports "No change found": update time and bundle hash **unchanged** from step 1, same `verify_jwt` (as on staging, 13 Dec: time and hash kept, v26 kept). `run_case_extract_v4` and the others: update time and bundle hash unchanged. Any other result: stop and report. Edge function log: no start-up error. With the switch still off, packs are made as before. | Deploy the copies downloaded in step 1, each with its recorded `verify_jwt`. Any not downloaded: from `31340f7d`. | 2 min (40 s on 13 Dec) + 10 min check |
| 7 | **Web and worker on the merge commit** (Render: one deploy each, `guidebuoy-prod-worker` then `guidebuoy-prod-web`, by commit, with the guard that each is live on `0b6c61c7` first). | The deploy. | Both live on the merge commit. **One minute after live:** `/api/health/live` 200 on `guidebuoyai.sg`; the home page, `/pricing` and `/faq` load unchanged. Web and worker logs: no error at start. | Deploy `0b6c61c7` to both. | Worker 1 min, web 3 min; + 5 min check |
| 7a | **The corpus check (U-13) on production, on the day, before the switch.** Requirement U-13: the coverage check runs before the switch is turned on in any environment, against that environment's database; while it fails, the switch stays off there. The check is date-bound (`check-coverage.ts` writes the run day into the query), so 13 Dec's pass does not carry over. The update's session generates `coverage.sql` from `check-coverage.ts` at `d35fbbcb` on the day and gives its SHA-256; agent 1 checks the hash and runs it with `psql` in Docker inside a read-only transaction that is rolled back. | Running it. | `(0 rows)`. Any row: stop; the switch stays off. | Nothing to undo. | 5 min |
| 8 | **The switch on.** `FIDREC_UPDATE_SECTIONS_ENABLED=true` in three places, to the same value: the production Edge secret (`supabase secrets set FIDREC_UPDATE_SECTIONS_ENABLED=true --project-ref ottnvtqltxinxasedbjp`), and on `guidebuoy-prod-web` and `guidebuoy-prod-worker` in Render, each save redeploying the service. Render refuses agent 1 (the key gets 403 on env-vars, for reading and, on staging on 14 Dec, for writing), so Elena sets the two Render values in the dashboard. ⚑ **The order is Elena's decision**: no rule fixes it (the 9 Dec runbook and staging step 7 list the three places without one). A pack bought between the first change and the last is final and gets a mixed state either way: Edge last gives a pack without sections from facts read by the switch-on web; Edge first gives sections from facts read by the switch-off web. Whichever order: just before the first change, count the packs in progress (counts only); afterwards, list the packs created between the first change and one minute after the last (counts and case IDs only, for Elena). | The switch, and its order. | **One minute after the last of the three is live:** `supabase secrets list` shows the secret with the digest of `true` (`b5bea41b6c623f7c09f1bf24dcae58ebab3c0cdd90ad966bc43a45b44867e12b`); Elena confirms `true` on both Render services, both redeployed at the merge commit (Render's Events); the step 7 checks again. (`pnpm check:env-set` fails with the switch on, by design: not a check here.) | `false` in all three places, one minute's wait. Cases read with it on keep their fact checks and confirmed facts (switch readiness tests, 8 Dec). | 10 min |
| 9 | **Read-only checks after the switch**, gathered and reported together: (9a) the corpus counts of step 1(b), unchanged; (9b) the switch **on** in all three places, as at step 8; (9c) every function's update time, bundle hash and `verify_jwt` as saved after step 6 (the version number as supporting evidence only, as in step 6); (9d) for every FIDReC pack made on production after step 8, until Elena says otherwise: `update_sections` present, and the flag list (codes, document keys and section names only, with the staging runbook's step 7 query); any flag other than `clause_not_held` for `ocbc.` or `uob.` keys, or `mas.fsm-n13` for a payment-service-provider case, is reported to Elena at once. (9e) Edge logs of `evidence_processed_v2`: no error since step 6. **No purchase on production** unless Elena decides one (her rule of 10 Dec: a release that changes how a pack is made may have one, for its main path, on her go). ⚑ | Her go for the reads, and for a purchase if she wants one. | Each as written; any difference: stop and report. | Nothing to undo; the switch's undo is step 8's. | 15 min |
| 10 | **After release.** No public page changes, so no IndexNow send is planned. The IndexNow script lists every page when `lib/` or `components/` change (follow-up of 15.17), so its dry run is not a guide here; nothing is sent without Elena's go. Watch each sale (Stripe's email and the sales script); for each FIDReC pack sold, its flags (9d) and Elena's look at the pack. Watch the OpenAI limit. | Every read of production in this step. | | Not applicable. | Ongoing |
| 11 | **Record the release** in the requirements under a new 15.x entry: each step's result, time and commit, counts only. | | | | 15 min |

**Total, steps 0 to 9:** about 85 minutes, plus Elena's checks.

**Undo order, if the whole release has to come back:** first the switch off in all three places (step 8's undo), then
web and worker to `0b6c61c7` (step 7), then the five functions from step 1's copies (step 6). No database change to
undo. Cases read with the switch on keep their fact checks and confirmed facts.

**Settings that differ between staging and production for this release (names only).**
`FIDREC_UPDATE_SECTIONS_ENABLED`: on in all three places on both after this release. No other new setting.
