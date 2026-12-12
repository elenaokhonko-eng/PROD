# FIDReC update: staging log, 10 December 2026

Operator: agent 1. Checker: the update session (agent 2). Runbook: `docs/release/fidrec-update-staging-runbook-2026-12-08.md`
at `d13be445`. Release commit `31340f7db3ff463ab9577688ad30cff3b95a6eed` (`31340f7d`), branch
`release/fidrec-update-2026-12-09-b`. Only the operator edits this file. Counts, versions, hashes and names only.

## Elena's checks before the move (10 Dec)

- Nightly staging backup: Elena, 10 Dec: "the nightly backup has run".
- **Restore point for step 3** (Elena's dashboard screenshot, staging → Database → Backups → Scheduled backups):
  latest **10 Dec 2026 11:58:28 UTC = 10 Dec 19:58:28 SGT**, physical. The one before it is 9 Dec 18:21:44 UTC = 10 Dec
  02:21:44 SGT, the usual nightly time. Point in time is not enabled. Storage objects are not included. Nothing was
  written to staging by this move before 3.3; every step above is read-only.
- Usage warning on the staging organisation: the dashboard shows "EXCEEDING USAGE LIMITS" (which limit, and by how
  much: Elena gives it before step 9). Supabase shows scheduled maintenance for 15 Dec, 22:15 to 23:15.
- OpenAI limit left: Elena gives it before step 9.

## Setup — passed (10 Dec, SGT morning)

- `C:\guidebuoy-backups\fidrec-update-staging\release-31340f7d`: clone with `core.autocrlf=true`, detached at
  `31340f7db3ff463ab9577688ad30cff3b95a6eed`; `git status --porcelain` empty.
- `pnpm install --frozen-lockfile`: exit 0. A first attempt failed on a Windows file lock (`EBUSY` copying from the pnpm
  store) and was repeated once; the checkout stayed clean.
- Docker 29.6.1 with `postgres:17-alpine`; Supabase CLI 2.116.0; `STANDARDS_PDFTOTEXT` set.
- `HARBOR_PREVIEW_CONFIRM_SUPABASE_REF` = `yqqkkftfddxuxmpxwbcj`; the connection check passed: the connection is bound to
  the staging project. The connection string is in the process environment only.
- Not yet pulled: `denoland/deno:2.1.4` (step 6; the type check is run by the update session).

## Precondition 4 — passed

- Production's live commit, read from Render (Elena's go, 10 Dec): web `guidebuoy-prod-web` and worker
  `guidebuoy-prod-worker` both live on `af196a3d62ee1bc1bbe8bf75412cbcfc8bf7ac44` (deployed 9 Dec 10:32 and 10:34 UTC).
- `git cat-file -e` and `git merge-base --is-ancestor af196a3d… 31340f7d…`: both exit 0. **Contained.**

## Step 2 — the read-only count — passed

Run with `Invoke-StagingQuery` (psql in Docker, `postgres:17-alpine`), inside `begin transaction read only` and rolled
back; the output ends with `ROLLBACK`. First use of the Docker helper on staging: it reaches the same database as
Elena's SQL editor (10 and 175).

| regulatory_documents | regulatory_clauses | legacy_to_copy | misspelt_keys | both_spellings | n06_title_to_fix | n13_title_to_fix |
|---|---|---|---|---|---|---|
| 10 | 175 | 10 | 2 | 0 | 1 | 1 |

- 10 and 175 as expected; `both_spellings` 0, so the key repair cannot hit a duplicate.
- For step 3.4: `legacy_copied` must be 10; all four row repairs apply (two keys, both titles), so
  `misspelt_keys_left`, `n06_wrong_title_left` and `n13_wrong_title_left` must each be 0.
- Backup line: point in time not enabled (Elena, 9 Dec). Today's backup: see "Elena's checks" above.

## Step 3.1 — the eight hashes — passed

`Get-FileHash -Algorithm SHA256` in the `core.autocrlf=true` checkout of `31340f7d`. All eight equal the runbook's.
No other migration after `20261128120000` is in the checkout.

```
ea60e51f55044dafaf1835ffe9f16167ea63284762f46e514a4c33ad091653da  20261201120000_standards_corpus.sql
3c409a4b4eb70de70d17674e0a297a9d79930daa0089c2a5b996370ca06e3ead  20261202120000_standards_review_links.sql
24d27bce5e36615fa55ec3db9065512e7122f0cc80bafa21c7fdea1c2b72f565  20261203120000_standards_statement_exclusions.sql
910d50f7e0fb2f5cc6eb0b96c7abc8957e91623ec681b57b6b7dc72a407c8051  20261204120000_standards_as_of_rule.sql
58ba922195f323af6225cab7fa268b871a5a0dd5763afc0198bc2a13994086e2  20261204120100_standards_published_pages.sql
19171cd94f1d51c89556e8777bea53073d3c9cde3c56329450e348180babc571  20261204120200_case_ip_locations.sql
1ea7baea3b90a3775fdda4a7958bb8395f8a90d86a43fe2cf0846932b5658f97  20261205120000_standards_clause_nearest.sql
1508d62a7f3bc1aae748dbac4f851a992d6e09f90c7115cdcd40271b149d4a2b  20261206120000_standards_scheme_statement_reviews.sql
```

## Step 3.2 — the dry run — passed

`supabase db push --db-url <staging> --dry-run` (CLI 2.116.0, from the checkout), exit 0, no `--include-all`. No error
about local and remote history. "Would push these migrations", exactly the eight, in this order:

1. `20261201120000_standards_corpus.sql`
2. `20261202120000_standards_review_links.sql`
3. `20261203120000_standards_statement_exclusions.sql`
4. `20261204120000_standards_as_of_rule.sql`
5. `20261204120100_standards_published_pages.sql`
6. `20261204120200_case_ip_locations.sql`
7. `20261205120000_standards_clause_nearest.sql`
8. `20261206120000_standards_scheme_statement_reviews.sql`

Seeds: none. Roles: none.

## Check by the update session — passed (10 Dec)

The update session checked `782fbb99` against the runbook (`d13be445`) and `31340f7d`. Precondition 4: it confirmed `af196a3d`
is in `31340f7d`. 3.1: it took the CRLF hashes itself, and all eight are the same. 3.2: the list is exactly the eight
migrations `31340f7d` adds on top of main `1cbaf198`. Step 2: the counts fit the runbook. One gap: the backup's time,
which is the restore point, is still to be recorded. Elena gives it before her step 3 go.

## Step 3.3 — the eight applied — passed

Elena's go (10 Dec): "Go for step 3: push all eight migrations to staging in one command, then the 3.4 checks. Stop on
any difference." Given after the checksums and the dry run's list, and after the restore point above.

`supabase db push --db-url <staging>` from the checkout, 12:16:09 to 12:16:15 UTC (20:16 SGT), exit 0. It applied the
dry run's eight, in the same order, `20261201120000_standards_corpus.sql` to
`20261206120000_standards_scheme_statement_reviews.sql`. Seeds: none. Roles: none.

## Step 3.4 — checks — passed

Read-only, rolled back; output ends with `ROLLBACK`.

Ledger: exactly 13 rows. `on staging` for `20261120120000`, `20261121120000`, `20261124120000`, `20261127120000`,
`20261128120000`; `one of the eight` with `present = true` for all eight.

| regulatory_documents | regulatory_clauses | legacy_copied | not_draft | misspelt_keys_left | n06_wrong_title_left | n13_wrong_title_left |
|---|---|---|---|---|---|---|
| 10 | 175 | 10 | 0 | 0 | 0 | 0 |

All as expected: 10 and 175 as in step 2; `legacy_copied` 10 equals step 2's `legacy_to_copy`; the four row repairs are
done. The switch is still off; the new tables are read by nothing yet.

Checked by the update session (10 Dec): matches the runbook's 3.3 and 3.4. The restore point (11:58:28 UTC) is before
the push (12:16:09 UTC). It asks Elena which limit "EXCEEDING USAGE LIMITS" is before her go for step 4, the first step
that writes a lot of data: if it is database size or egress, Supabase could restrict the project during the load.

## Staging compute resize, and 3.4 again — passed

Elena (10 Dec) upgraded the staging project's compute size (`yqqkkftfddxuxmpxwbcj`); the resize finished and the project
shows healthy ("yes staging is healthy now"). Usage warning after the resize: not given yet (Elena gives it before step 9).
Production purchase: Elena, 10 Dec, final: no purchase; the production plan stays at `217b9aef`.

Step 3.4's read-only checks re-run after the restart, rolled back: ledger exactly 13 rows (five `on staging`, all eight
present); `regulatory_documents` 10, `regulatory_clauses` 175, `legacy_copied` 10, `not_draft` 0, `misspelt_keys_left` 0,
`n06_wrong_title_left` 0, `n13_wrong_title_left` 0. Same as before the resize.

## Step 4 — Elena's go (10 Dec): load, then 4a and step 5 without waiting; stop on any difference

### 4.1 Write the SQL — passed

In the checkout (touches no database). `load.ts` with the runbook's 42 manifests: exit 0, 42 "SQL written to" lines,
42 files. `seed.ts --sql-out seed.sql`: exit 0. `confirm.ts --require-ready --sql-out confirm.sql`: exit 0, 93 `READY`,
20 `NOT IN USE`, no `WAIT`, `ERROR` or `STALE`; its last 25 lines are statement and term-request keys only (5 `READY`
Visa statements, 18 `NOT IN USE` DBS term requests, 2 `NOT IN USE` Visa statements). Checkout still clean. SHA-256 of
the 44 files: `C:\guidebuoy-backups\fidrec-update-staging\sql-hashes-44.txt` (for production's step 4).

### 4.2 Apply — **STOPPED at file 3 of 44**

12:30:09 UTC. In the runbook's order (42 load files by name, then `seed.sql`, then `confirm.sql`):

1. `abs.card_code.revised-2-july-2020.sql`: applied, draft, 13 rows changed, 11 clauses.
2. `abs.media_2025_02_card_provisioning.17-february-2025.sql`: applied, draft, 11 rows changed, 9 clauses.
3. `dbs.accounts.01-08-2026-reissued.sql`: **failed**; its transaction rolled back (read-only check after: no
   `dbs.accounts` row in `standard_document_versions`). Files 4 to 44, `seed.sql` and `confirm.sql`: not run.

psql's `ERROR` line was not kept (the helper threw before its output was saved; the log tool is refused to this
operator). Nothing was re-run.

**Cause (read-only evidence):** `public.standard_institutions` has **0 rows** on staging. Migration 2
(`20261202120000_standards_review_links.sql`) adds a foreign key from `standard_documents.institution` to
`standard_institutions(code)`; every DBS document has institution `dbs`; the institution rows are written by `seed.sql`,
which the runbook's 4.2 runs **after** the load files. The two ABS documents have no institution, so they loaded. The
release's own `docs/release/fidrec-update-staging-needs.md` (section 5) gives the order: first
`seed.ts --no-confirm` ("bank documents are refused until their institution exists"), then `load.ts`, then
`confirm.ts`. The runbook's 4.1 writes `seed.sql` without `--no-confirm`.

**State now:** the eight migrations, the four row repairs, and two ABS versions as drafts (12 versions in all: 10 legacy,
2 ABS; 0 verified). Drafts are read by nothing; the switch is off. Nothing undone.

**Waiting:** the update session to correct steps 4.1 and 4.2 of its runbook; then Elena's go to resume 4.2.

**The corrected order (update session, 10 Dec; checked by the operator against `31340f7d`):** `seed.sql`, then the 42
load files, then `seed.sql` again, then `confirm.sql`. The seed inserts a bank term request only when its document
already exists (`scripts/standards/seeds.ts`: "run the seed again after the manifests"; confirmations `README.md`, "Bank
term requests"), and `confirm.sql` raises "term request ... is not loaded" without them. `seed.ts` with `--sql-out` and no
`--psql` returns before it reads `--no-confirm`, so the `seed.sql` already written is the right file and the 44 hashes
stand; 4.1 is not re-run. Expected: the first seed changes institutions and statements, 0 term requests; the second
0 institutions, 0 statements, 0 citations, 6 term requests. The two ABS drafts need nothing (a re-run changes 0 rows);
the load resumes at file 3. `fidrec-update-staging-needs.md` section 5 is wrong on one point: the seed does load the
DBS term requests, on the run after the loads. The production plan's step 4 is corrected to the same order.

Runbook corrected by the update session on Elena's word at `2c0a3911`.

### 4.2 resumed — passed

Elena's go (10 Dec): "Go to resume step 4 in the corrected order: the seed, the 40 remaining load files from file 3,
the seed again, the confirmations, then the 4.3 checks. Then 4a and step 5 without waiting for me." From now on each
file's full output, error included, is kept: `C:\guidebuoy-backups\fidrec-update-staging\step4.2-outputs\` (one file per step, 43 files).

12:46:33 to 12:48:18 UTC, 43 files, every one exit 0; no `ERROR` line in any output.

| # | File | Result |
|---|---|---|
| 1 | `seed.sql` | institutions 25, statements 45 (drafts), rule citations 50, term requests 0 changed |
| 2–41 | load files 3 to 42 | each a draft; rows changed and clauses as the per-file outputs show |
| 42 | `seed.sql` again | institutions 0, statements 0, rule citations 0, term requests 6 changed |
| 43 | `confirm.sql` | 180 lines, ends `COMMIT` |

Load files 3 to 42, clauses: `dbs.accounts` 103, 101, 102, 103, 103, 101; `dbs.credit_card_agreement` 20, 20, 20;
`dbs.debit_card_agreement` 22; `dbs.electronic_services` 11, 11; `dbs.wallet_provisioning` 6, 6; `fidrec.tor` 6;
`mas.eupg` 138; `mas.fsm-n05` 22; `mas.fsm-n06` 25; `mas.fsm-n07` 16; `mas.fsm-n08` 18;
`mas.media_2022_01_digital_banking` 22; `mas.media_2022_06_digital_banking` 20; `mas.media_2024_07_otp_login` 6;
`mas.media_2024_09_singpass_face_verification` 6; `mas.reply.20250107` 11; `mas.reply.20260113` 7;
`mas.reply.20260203` 12; `mas.srf_consultation` 1; `mas.srf_response` 16; `mas.srf` 89; `mas.srf.workflow` 8; `mas.trm` 35;
`mastercard.chargeback_guide` 14, 14, 14; `visa.core_rules` 33, 33, 33, 33, 33. With the two ABS files (11, 9): 42 versions.

### 4.3 Checks — passed

Read-only, rolled back.

| verified_versions | approved_statements | confirmed_term_requests | legacy_not_draft | n13_n14_verified |
|---|---|---|---|---|
| 42 | 45 | 6 | 0 | 0 |

By document, 27 rows: `dbs.accounts` 6, `dbs.credit_card_agreement` 3, `visa.core_rules` 5, `mastercard.chargeback_guide` 3,
`dbs.electronic_services` 2, `dbs.wallet_provisioning` 2, and 1 for each of the other 21. As expected.

### 4a. The soft-token delay — passed

One row: `19 January 2022`, `hour_figures` = `{12}`.

## Step 5 — the corpus check (U-13) — passed

`check-coverage.ts --sql-out coverage.sql` exit 0 (SHA-256 `71e9df6fec5c31b3bcef69a3ac845d6e7a53a9e67c66bdc06ab0f9e575efa1ad`);
applied with psql in Docker, exit 0: **(0 rows)**. Output kept in `C:\guidebuoy-backups\fidrec-update-staging\step5-output.txt`.
Checkout still clean.

Checked by the update session (10 Dec): steps 4, 4a and 5 match. It regenerated `seed.sql`, `confirm.sql` and
`coverage.sql` from a clean `31340f7d` with the same hashes; `seed.sql` holds 25 institutions, 45 statements, 50
citations and 6 term requests; all 40 loader notices give their manifest's clause count; no `ERROR` in the 43 outputs.
The production plan's step 4 change is right.

## Step 6 — Elena's go (10 Dec): 6.1 to 6.6 in order; 6.4 and 6.6 by the operator with Playwright (CI test identity, made-up Kallang Bank documents only; Stripe test mode confirmed on the checkout page before paying); 6.5 by the Render API, or Elena in the dashboard if Render refuses

### 6.1 What staging runs now — passed

- Render: `guidebuoy-staging-web` and `guidebuoy-staging-worker` both live on `fee7dcbe6e4cc5f24ad364c6c0c6578f6d5d360f`,
  deploying from branch `main` (deployed 9 Dec 09:32 and 09:31 UTC). Undo target for web and worker.
- Functions (`functions-at-step-6.json` against `functions-before.json`): `run_fidrec_pack_v1` v19/v19, verify_jwt true;
  `run_bank_pack_v1` v18/v18, true; `evidence_processed_v2` v27/v27, false; `bright-function` v55/v55, false;
  `run_case_decision_v1` v23/v23, false. As recorded. Saved copies present. The other five functions unchanged (10 in all).

### 6.2 Deno type check — passed (run by the update session)

The runbook's script, unchanged, on a fresh worktree of `31340f7d`, `denoland/deno:2.1.4`; it did not throw.

| Function | Exit | Errors | Accepted |
|---|---|---|---|
| `run_fidrec_pack_v1` | 0 | 0 | 0 |
| `run_bank_pack_v1` | 0 | 0 | 0 |
| `bright-function` | 0 | 0 | 0 |
| `evidence_processed_v2` | 1 | 24 | 24 |
| `run_case_decision_v1` | 1 | 55 | 55 |

Accepted defect 7 (Elena, 9 Dec). The deploy checkout is separate and unchanged.

### 6.3 The switch is off — passed

- Edge secrets (`supabase secrets list`, names and digests only): `FIDREC_UPDATE_SECTIONS_ENABLED` is not listed. Off.
- Render: the API refuses this operator's key with 403 on environment-variable reads for both services (the list and
  the single key).
- Render, read by Elena in the dashboard (10 Dec): `FIDREC_UPDATE_SECTIONS_ENABLED` is `false` on both
  `guidebuoy-staging-web` and `guidebuoy-staging-worker`. **6.3 passed: the switch is off in all three places.**

### 6.4 Before-picture — passed

Playwright, by the operator, against `https://guidebuoy-staging-web.onrender.com` (web and worker on `fee7dcbe`, functions as
in 6.1, switch off). Two fresh Clerk development test users (`+clerk_test@example.com`), deleted afterwards. The made-up
case: Kallang Bank (fictional), documents from `scripts/generate-synthetic-case-documents.ts` at `31340f7d`
(statement, police report, final reply); a story and intake answers written to match them. The flow follows the
release's `paid-pack-journeys.spec.ts`; the operator's spec and config are kept in the checkout's git-ignored
`tests/e2e/.auth/step6/` (checkout still clean).

- **Stripe test mode, before each payment:** the Checkout session id starts `cs_test_` and the page shows the test
  mode badge, for both payments (`bank-` and `fidrec-stripe-test-mode.json`, with a screenshot of each checkout page).
- Case 1, the bank pack bought first: S$18 test payment, `self_serve_report` paid; bank pack generated.
- Case 2, the free evaluation, then the FIDReC pack: S$188 test payment, `escalation_pack` paid; pack generated.
  The first attempt stopped before payment at the free evaluation's confirm step: the story's S$4,600 and the
  S$4,350 read as disputed payments differ, and the app asks to tick "Both figures are correct"; the operator's flow
  did not tick it. Fixed in the flow (it ticks the box, as a person would; the story is unchanged), and the case run
  again on a new account (14:16 to 14:21 UTC). Attempt 1's output is kept.
- Saved in `C:\guidebuoy-backups\fidrec-update-staging\before\`: `free-evaluation.pdf` (3 pages), `bank-pack.pdf` (3), `fidrec-pack.pdf` (5),
  their text (`.txt`) and section headings (`-headings.txt`), and each run's output.

Section headings, before:

- Free evaluation: GuideBuoy free evaluation; Free evaluation summary; Report it now; Evidence checklist; What you've
  shown us; What's still missing; Facts you confirmed; The payments you dispute; How the rules may apply (bank account
  payments S$4,000: the SRF applies; card payments S$600: card rules apply, not the SRF).
- Bank pack: Executive summary; Timeline; Disputed transactions; How the rules may apply (the same two lines);
  Requested resolution; Evidence checklist.
- FIDReC pack: Executive summary; Filing with FIDReC; Chronology; Disputed transactions; The Complainant's position;
  The institution's position; Points for the Complainant; Points for the institution; The institution's duties and
  what the records show; Evidence index; How the rules may apply (the same two lines); Evidence checklist.

For 6.6: a made-up pack cannot be generated twice on one case without a new purchase, so the after-picture is the same
flow on two new accounts with the same documents, story and answers, not the same case ids.

Checked by the update session (10 Dec): 6.3 and 6.4 match, with two differences from the runbook for Elena to accept:
(1) fresh Clerk development test users rather than "one of the CI test identities"; (2) 6.6 on new accounts with the
same documents, story and answers rather than "the same made-up case again", so the comparison is of sections and
headings, which is what 6.6 checks.

**Elena's decision (10 Dec):** "I accept both departures: throwaway Clerk test accounts deleted after the run, and 6.6
on new accounts with the same documents, story and answers."

Documents used (SHA-256, first 16 characters; full list in `synthetic-hashes.txt`): `01-police-report.pdf`
`acc5870c9b072754`, `02-bank-statement-oct-2026.pdf` `86098797beef917d`, `08-bank-final-reply.pdf` `83c35d54ec3f5ed1`.
6.6 uses the same files.

Corrected names (step 3) in the before-picture: the FIDReC pack cites `ABS MEDIA RELEASE ENHANCED SAFEGUARDS (2025)`
(one closing bracket, the corrected key); no output cites FSM-N08, FSM-N06 or FSM-N13.

### 6.5 Deploy — Render refused the operator; Elena sets web and worker in the dashboard

- Render API, `PATCH` of `guidebuoy-staging-web`'s branch to `release/fidrec-update-2026-12-09-b`: **403**, "Your API key
  lacks required permissions ... services.read_write". Nothing changed. As agreed, Elena sets the branch and deploys
  `31340f7d` on web, then worker, in the dashboard.
- The five functions are deployed by the operator after web and worker show live on `31340f7d` and a minute has
  passed, in the runbook's order.
- Elena (10 Dec): web and worker set to `release/fidrec-update-2026-12-09-b` and deployed `31340f7d` in the dashboard.
  At 14:31:56 UTC Render showed both on the new branch with the `31340f7d` builds in progress and `fee7dcbe` still
  live; the operator waits for both to show live, then one minute.
- Render (read by the operator): web live on `31340f7db3ff463ab9577688ad30cff3b95a6eed` at 14:33:50 UTC, worker at
  14:32:36 UTC, both on branch `release/fidrec-update-2026-12-09-b`. Elena: "deployed succeeded".
- One minute after, signed in (a throwaway Clerk test user, deleted): `/api/health/release` HTTP 200, `commitSha`
  `31340f7db3ff463ab9577688ad30cff3b95a6eed`. No 503. Render's worker record shows the same commit.
- The five functions, from the clean checkout, 14:35:31 to 14:36:07 UTC, each exit 0; full output of each in
  `C:\guidebuoy-backups\fidrec-update-staging\step6.5-function-deploys\`:

| Function | Before | After | verify_jwt |
|---|---|---|---|
| `run_bank_pack_v1` | v18 | v19 (14:35:35) | true, unchanged |
| `run_fidrec_pack_v1` | v19 | v20 (14:35:42) | true, unchanged |
| `bright-function` | v55 | v56 (14:35:49) | false, unchanged |
| `evidence_processed_v2` | v27 | v28 (14:35:59) | false, unchanged |
| `run_case_decision_v1` | v23 | v24 (14:36:07) | false, unchanged |

  The other five functions unchanged (`backfill_embeddings_v1` v19, `run_case_extract_v4` v27, `url_catalogue` v18,
  `run_report_selfserve_v1` v21, `ai_model_health_v1` v10). Edge function logs: not readable by the operator (the log
  tool is refused); 6.6 exercises the five. Checkout still clean.

**6.5 passed.** 6.6 starts one minute after the last function deploy (14:37:10 UTC).

### 6.6 After-picture, switch off — **STOPPED: sections and headings match; some fixed wording differs**

Same flow as 6.4 on two new throwaway Clerk test users (deleted), the same documents (hashes as in 6.4), story and
answers (Elena's decision above). 14:37:11 to 14:43:45 UTC, both cases passed; Stripe test mode confirmed before both
payments (`cs_test_`, badge). Outputs, text, headings and diffs in `C:\guidebuoy-backups\fidrec-update-staging\after\`.

| Output | Pages before / after | Section headings | Corrected names |
|---|---|---|---|
| Free evaluation | 3 / 3 | identical, 12, same order | none cited |
| Bank pack | 3 / 3 | identical, 9, same order | none cited |
| FIDReC pack | 5 / 5 | identical, 15, same order | ABS 2025 media release cited with the corrected key (one bracket); FSM-N08 not cited |

No new section or heading. Most differences are the wording the model writes (allowed). **But fixed wording changed
in both packs, with the switch off:**

- "the Complainant's bank assesses which rules apply" → "the institution assesses which rules apply"; in the SRF
  and EUPG lines, "the bank" → "the institution" (How the rules may apply, both packs).
- Bank pack: "I reported the scam to the bank" → "I reported the scam to you" (Timeline); evidence lines
  "Whether the Complainant told the bank" → "told the institution", "The bank's case reference" → "The
  institution's case reference".
- FIDReC pack: "a letter or email from the bank" → "from the institution" (Evidence index).

Source: commit `aa6aea0` (30 Nov, "Packs say 'the institution'; the bank letter speaks to it as 'you'; W-12"; the rule
in the approvals file under W-12/W-13b). It is in `31340f7d`, not in production's `af196a3` nor staging's former
`fee7dcbe`, and it is not behind the switch. The runbook's 6.6 does not list it.

Also seen: the FIDReC pack's duties section says "For the institution-account payments" (three times; before: "For
the bank account payments"). **Correction (update session, checked by the operator against `31340f7d`): a defect in
`aa6aea0`'s code, not the model's wording.** `fidrec-pack.ts` applies `theInstitution()` (`pack-voice.ts` line 50) to
the model's prose; its lookahead keeps "the bank account/statement/transfer/card" only when a space follows "bank", so
the model's "the bank-account" becomes "the institution-account". It depends on how the model hyphenates, and would
happen in production packs too. The heading "Bank account payments (S$4,000)" is fixed text and unchanged.

The update session confirms the reading of `aa6aea0`: Elena's W-12 change of 30 Nov, in `31340f7d`, not in `af196a3`,
`fee7dcbe` or `1cbaf198`, not behind the switch; the runbook's 6.6 should have named it.

Stopped here; nothing undone. Elena decides whether the W-12 wording is accepted as part of this release with the
switch off, and whether "institution-account" needs anything. Step 7 waits.

**Elena's decisions (10 Dec):**
- "The W-12 'the institution' wording is accepted as part of this release, with the switch off. It is my rule of 30
  November. Add it to the runbook's 6.6 as an expected difference." (The runbook is the update session's file; it adds
  the line.)
- "'institution-account' is accepted. The code is doing what I asked: it replaces 'the bank' with 'the institution'
  in the pack. No fix is planned."
- "Step 6 is complete. Go on to step 7."

**6.6 passed, with the W-12 wording as an expected difference. Step 6 complete.**

## Step 7 — the switch on (Elena's go, 10 Dec)

Runbook 6.6 names W-12 as an expected difference (update session, `c267e5aa`); the production plan's step 6 check
names it too.

- Precondition: the "terms not held" lines are approved (Elena, 9 Dec, 23:32; approvals file, Part 14). Holds.
- Made-up documents for a named bank, from copies of the generator (deleted afterwards; checkout clean): 9 PDFs each
  in `synthetic-DBS` and `synthetic-OCBC`. The alerts file: `page-limit-test\real-shape-v2\01-payment-alerts-screenshots.pdf`
  (made up; its README says every value is invented).
- **Edge secret:** `supabase secrets set FIDREC_UPDATE_SECTIONS_ENABLED=true`, 15:10:52 UTC, exit 0; listed with digest
  `b5bea41b6c623f7c09f1bf24dcae58ebab3c0cdd90ad966bc43a45b44867e12b` (`true`).
- Render web and worker: Elena sets `true` in the dashboard.
- Render, set by Elena in the dashboard (her message: "saved at 11;32 ... worker at 11:33"; those times match neither
  UTC nor SGT, so Render's own times are recorded): worker redeploy (`service_updated`) at `31340f7d` live 15:34:18 UTC
  = 23:34:18 SGT; web redeploy at `31340f7d` live 15:36:30 UTC = 23:36:30 SGT. The operator cannot read Render's
  environment (403); Elena reports `true` on both.
- **The switch is on in all three places.** Checks start one minute after the web went live (15:37:31 UTC).

### 7.1 DBS case: STOPPED on a difference

- Health before 7.1 (15:37:35 UTC): `/api/health/release` 200, commit `31340f7d`. Release checkout clean before and after.
- Run 15:37:54 to 15:44:44 UTC: 2 of 2 Playwright tests passed (free evaluation, FIDReC pack S$188 in Stripe test mode,
  bank pack S$18 in test mode). Throwaway Clerk test user deleted after. Case id `6d2258c9-6187-46af-9db3-4edce49f87cd`.
  Outputs in `C:\guidebuoy-backups\fidrec-update-staging\step7-dbs\`.
- Bank name as printed: DBS Bank.
- The update's sections print: "The institution's duties and what the records show", "MAS notices",
  "Industry codes, announced measures and MAS's stated positions", "Card scheme rules ...", and others.
- **Difference 1, flags.** Expected 0. Got `has_sections = t`, **24 flags**:
  - 22 `clause_not_held`: 18 in `duty_time_checks` (`mas.srf/4.2.1`-`4.2.5`, `7.3`, `7.5`, `7.9`, `7.10`;
    `mas.eupg/3.14`, `4.7`, `4.9`, `4.10`, `4.14`, `4.21`, `4.25`, `4.26`, `7.7`), 1 in `mas_notice_comparison`
    (`mas.fsm-n05/9`), 3 in `industry_practice_comparison` (`mas.media_2022_01_digital_banking/3(c)`,
    `abs.media_2025_02_card_provisioning/para4.verification`, `.../para4.removal`).
  - 2 `statement_under_review` in `mas_notice_comparison`: `bridge.mas_requirement`, `bridge.mas_requirement.cards`.
- **Difference 2, the pack text.** "Applicable Standard: The text of paragraph ... is not available in this pack." is
  printed 7 times (SRF, EUPG and FSM-N05 paragraphs). No "What each framework says about customer fault" section and no
  "version in force on" line: the DBS/POSB terms are not quoted. No "not held" line (0 in all three PDFs).
- Per Elena's rule, nothing more was changed and nothing undone. The switch stays on in all three places.
  7.2 and 7.3 not run.
- Read-only check after the stop, asked by gb-assess-0a (`begin transaction read only ... rollback` on staging; nothing
  changed): the date is empty on all 24 flags. For 15 Oct 2026, `get_clause_as_of_v1('mas.srf/4.2.1')` = 1,
  `get_clause_as_of_v1('mas.eupg/4.7')` = 1, `get_statement_as_of_v1('bridge.mas_requirement')` = 1. `mas.srf` versions:
  draft from 2024-12-16, verified from 2024-12-16. On this reading the corpus answers and the pack looked up the
  clauses with no date. Not yet confirmed by gb-assess-0a.
- Cause, found by gb-assess-0a: the flag's date field is `onDate`, so the empty dates are genuine. Case
  `6d2258c9` has no payment dates: the pack's four payment rows print "Not known", where step 6 printed "2 Oct 2026".
  With no payment date, the duty checks look clauses up with no date, flag `clause_not_held` and print "not available".
- Second read-only check (nothing changed, nothing re-run): the transactions fact in `case_fact_snapshots`, compared with
  step 6's after case `1f6ef0cb`:
  - step 6 after: `confirmed`, 4 rows, all dated 2026-10-02, at the free and fidrec stages;
  - 7.1: `confirmed`, 4 rows, all dates NULL, at both stages, with the same amounts.
- The story and the typed answers were the same as in step 6 (bank name only). The uploaded documents were the DBS copies,
  not the Kallang ones. 7.1 therefore did not test the main path. gb-assess-0a is putting a rerun and the undated-payment
  reading to Elena.

### 7.1 investigation (Elena, 10 Dec: read-only with gb-assess-0a; switch stays on; change nothing; 7.2 and 7.3 wait)

Rule from Elena: run only the read-only queries gb-assess-0a asks for, each inside a rolled-back transaction, and log
each one. The two queries above (flag dates and clause counts; the transactions fact) were both run that way.

**Payment dates of the made-up DBS case (`6d2258c9`)**, as Elena asked:

| Source | S$2,400 | S$1,600 | S$350 | S$250 |
|---|---|---|---|---|
| Story typed (same text as step 6, bank name only changed) | 2 Oct 2026 | 2 Oct 2026 | 2 Oct 2026 | 2 Oct 2026 |
| Made-up DBS statement uploaded (`synthetic-DBS\02-bank-statement-oct-2026.pdf`) | 02 Oct 2026 | 02 Oct 2026 | not on this statement (card) | not on this statement (card) |
| Stored transactions fact, free and fidrec snapshots (`confirmed`) | NULL | NULL | NULL | NULL |
| FIDReC pack as printed | Not known | Not known | Not known | Not known |
| Step 6 after case `1f6ef0cb`, stored fact (for comparison) | 2026-10-02 | 2026-10-02 | 2026-10-02 | 2026-10-02 |

The DBS statement's text matches the Kallang statement used in step 6 except for the bank name in two lines: the
heading and the account line. The two files' hashes differ (DBS `275f80a0c4b1ee05...`, Kallang `86098797beef917d...`).

**Query 3 (asked by gb-assess-0a; read-only, rolled back).** Output saved as `diag-query-3-output.txt` in the step 7.1
outputs folder.
- (B) As `service_role`, for 2 Oct 2026: `mas.srf/4.2.1` 1, `mas.fsm-n05/9` 1, `bridge.mas_requirement` 1,
  `bridge.mas_requirement.cards` 1. Verified versions: 42. The pack's role sees the corpus.
- (A) Transactions candidates in `case_fact_candidates`: 4 readings per case, each the same across its 4 runs, model
  `gpt-6-luna`.

| Source (rows) | Step 6 after `1f6ef0cb`, `fact-extract-v3`, switch off | 7.1 DBS `6d2258c9`, `fact-extract-v4`, switch on |
|---|---|---|
| story (4) | all 2026-10-02 | all null |
| document (3: 142.6, 2400, 1600) | 2026-10-01, 2026-10-02, 2026-10-02 | 2026-10-01, 2026-10-02, 2026-10-02 |
| answer (4) | all 2026-10-02 | all null |
| answer (2: 2400, 350) | 2026-10-02 | 2026-10-02 |

  Same amounts in both cases. The stored fact (`confirmed`, 4 rows, no dates) matches the undated 4-row readings.
  The extraction prompt changed from v3 to v4 between the runs, and the switch was turned on between them; that the
  switch selects v4 is not yet checked.

### 7.1b DBS case, the way the product intends (Elena's go, 10 Dec)

Elena: "Go for a new 7.1 run with the bank statement and the card statement uploaded and the disputed rows ticked.
Stripe in test mode as before. Log it as 7.1b; the first 7.1 stays in the log as it is. 7.2 and 7.3 wait."
The release and its settings stay as they are: switch on, commit `31340f7d`.

- Changes are in the operator's git-ignored spec only and are switched on by `STEP6_INTENDED=1`. The 7.1 copy of the spec
  is kept as run.
  - The DBS copies of `02-bank-statement-oct-2026.pdf` and `03-credit-card-statement.pdf` are uploaded together.
  - The four disputed rows (S$2,400, S$1,600, S$350, S$250) are ticked one by one in the statements' list. "Tick all" is
    not used, because it would also tick the GIRO and an unrelated card charge.
  - Stop before paying unless the free evaluation's payments line shows "2 Oct 2026" and the free snapshot's
    transactions rows are all dated.
- Health check, then the free evaluation and FIDReC pack test only (no bank pack). Outputs go to `step7-dbs-b\`.
- **Attempt 1, 16:00 to 16:04 UTC: failed in the operator's script, not the product.** Health returned 200 on
  `31340f7d`.
  - The tick boxes only show as ticked once the save returns, so Playwright's `check()` stopped at the first row
    ("Clicking the checkbox did not change its state").
  - Free case `1725affc` stopped at the free confirm; no FIDReC payment.
  - The test filter did not apply, so the bank pack test also ran. It made one S$18 Stripe test-mode payment
    (`cs_test`, test-mode badge) on case `8e645abe`, then stopped at the same step. Both Clerk test users were deleted.
  - Output kept in `step7-dbs-b-attempt1\`.
  - Rows offered for ticking:
    - bank statement: 1 Oct 2026 S$142.60; 2 Oct 2026 S$2,400; 2 Oct 2026 S$1,600;
    - card statement: 24 Sep 2026 S$86.35; 3 Oct 2026 S$350; 3 Oct 2026 S$250. The card rows show the posting
      date (03 Oct), not the transaction date (02 Oct).
- Attempt 2 started about 16:08 UTC.
  - Fix: click each box and wait until it shows ticked.
  - Filter: the FIDReC test only.
- **Attempt 2, about 16:05 to 16:10 UTC: stopped at the free confirm, before any FIDReC payment.** Health returned 200 on
  `31340f7d`. Case `65400ff4`.
  - Ticked: 2 Oct 2026 S$2,400; 2 Oct 2026 S$1,600; 3 Oct 2026 S$350; 3 Oct 2026 S$250.
  - The page then asked 2 date checks, each with "These dates are correct." unticked:
    - "Your payments are dated 2 Oct 2026 to 3 Oct 2026. You told us you found out on 2 Oct 2026. Please confirm the
      dates."
    - the same for "you told your bank on 2 Oct 2026".
  - The confirm button stayed disabled. The 3 Oct comes from the card statement's posting date.
  - The pre-payment check was not reached.
  - The test filter again did not apply. The bank pack test ran and passed: a second S$18 Stripe test-mode payment
    tonight. Its Clerk test user was deleted.
  - Stopped; waiting for Elena: tick "These dates are correct." (keep 3 Oct for the card rows) or "Change" them to 2 Oct.
- Elena's decision, option (a): "at both questions the test person ticks 'These dates are correct.' Card rows stay dated
  3 Oct as the statement shows. Rerun 7.1b with only the FIDReC test, check before paying that every payment has a date,
  and log the result. If the pack is complete, go on to 7.2 and 7.3 on the same path. If anything differs, stop."
- Attempt 3 started about 16:20 UTC.
  - The spec now ticks each "These dates are correct." box.
  - The bank pack test is skipped on this path, inside the spec, so no further bank payment.
  - Attempt 2's output is kept in `step7-dbs-b-attempt2\`.
- **Attempt 3, 16:3x to 16:42 UTC: stopped before paying, at the operator's own line check.** Health returned 200 on
  `31340f7d`. Case `62df5ed2`. The bank pack test was skipped.
  - Ticked: 2 Oct S$2,400, 2 Oct S$1,600, 3 Oct S$350, 3 Oct S$250. Both date questions ticked "These dates are
    correct.".
  - Free snapshot transactions: `confirmed`, 4 rows dated 2026-10-02, 2026-10-02, 2026-10-03, 2026-10-03. Every
    payment has a date.
  - The free evaluation's payments line prints "4 payments, S$4,600 in total, 2 to 3 Oct 2026". The script's literal
    "2 Oct 2026" test, written before option (a), failed on the range, so the run stopped before paying.
  - Output kept in `step7-dbs-b-attempt3\`.
- Attempt 4 started about 16:47 UTC. The line check now accepts "2 Oct 2026" or "2 to N Oct 2026", and every snapshot
  row must still be dated.
- **Attempt 4, 16:4x UTC: passed. 7.1b complete; matches the expected result.** Health returned 200 on `31340f7d`.
  Case `d61f95c7-f11d-422d-a5b3-255614a27f17`. FIDReC test only (bank pack skipped). FIDReC pack S$188 paid in Stripe
  test mode (`cs_test`, badge). Clerk test user deleted. Outputs in `step7-dbs-b\`.
  - Check before paying, passed. Payments line: "4 payments, S$4,600 in total, 2 to 3 Oct 2026". Free snapshot
    transactions: `confirmed`, 4 rows dated 2026-10-02, 2026-10-02, 2026-10-03, 2026-10-03.
  - At the FIDReC stage there was nothing left to tick: the rows were already ticked, and no date question was asked.
  - Flags query: `has_sections = t`, **flags = 0**.
  - Bank name as printed: DBS Bank (story) and DBS/POSB (terms).
  - "not available in this pack": **0**. "not held": **0**.
  - "What each framework says about customer fault" prints. 3 "version in force on" lines:
    - DBS/POSB's Terms and Conditions Governing Accounts, version in force on 2 October 2026;
    - DBS/POSB's Terms and Conditions Governing Electronic Services, version in force on 2 October 2026;
    - DBS/POSB's DBS Credit Card Agreement, version in force on **3 October 2026**.
  - Lines that print 3 Oct for the card charges (from the card statement's posting date, kept under option (a)):
    - summary "between 2 and 3 Oct 2026";
    - the chronology "4 payments, S$4,600 in total, 2 to 3 Oct 2026";
    - the payments table, 3 Oct 2026 S$350 and S$250;
    - the alert-threshold records for payments 3 and 4 "on 3 October 2026";
    - the card agreement "version in force on 3 October 2026", and "The institution's own terms in force on
      3 October 2026 use the term 'negligence'".
  - No line compares the card charges with the 02 Oct alert times. The alerts file was not part of 7.1b, and no
    20:05 or 20:07 time is printed.
- Attempt 4's line check was changed by the operator after attempt 3: "2 Oct 2026" or "2 to N Oct 2026", every row
  still dated. Reason: option (a) keeps the card rows on 3 Oct, so the line reads as a range. gb-assess-0a agreed. The
  check Elena set ("every payment has a date") is unchanged.

### Elena's decisions, 11 Dec (as relayed by gb-assess-0a, recorded in the requirements 15.11 at `b9f80aa2`)

"Route R2: production gets 31340f7d with steps 0 to 7; the switch stays off until the patch. Update the production plan
to match. On staging: let 7.1b finish and report it. Then the switch goes back off in all three places, on my go,
before step 9. The three counted runs and my walkthrough are with the switch off, as production will be. 7.2 and 7.3
move to the patch. The patch, first after this release: look into why fact-extract-v4 drops story dates (half a day)
and report before choosing between a prompt line and Fix A. The card line "use the date the card was charged, not the
posting date" goes into both prompts. Add the gate test for a story-only case. L-56, the bank report count, goes in the
same patch. The patch gets its own three-run gate with the switch on, including 7.2 and 7.3."

Elena to agent 1, 11 Dec: "Finish 7.1b and log it. Then stop. I am taking route R2: the switch goes back off on staging
before the gate runs, on my go, and 7.2 and 7.3 move to the patch."

- **Stopped after 7.1b.** The switch is still on in all three places on staging and goes off only on Elena's go.
  7.2 and 7.3 are not run in this release.
- Stripe feedback, as Elena approved: sent through the Stripe CLI (`stripe feedback`). The CLI printed nothing, not even
  for `--help`, so receipt is not confirmed.
- gb-assess-0a checked 7.1b from the saved outputs: it matches (flags 0, 0 "not available", 0 "not held", three
  "version in force on" lines; the 3 Oct card lines follow from option (a)). It also reviewed the production plan at
  `db41e32d` and found it matches route R2, with no changes needed.
- Next: switch off on staging in all three places, on Elena's go only.

### Switch off on staging, 10 Dec 17:15 UTC (11 Dec 01:15 SGT), route R2

Elena: "Go to switch staging off: set the Edge secret to false. I have set FIDREC_UPDATE_SECTIONS_ENABLED to false on
both guidebuoy-staging-web and guidebuoy-staging-worker just now 1:10am both live again at 1:11am. Confirm the false
digest and the commit, run the health check, wait one minute, and log it."

- Render, set by Elena in the dashboard. From Render's records, both services are live on
  `31340f7db3ff463ab9577688ad30cff3b95a6eed`, branch `release/fidrec-update-2026-12-09-b`:
  - web live at 17:10:12 UTC (01:10:12 SGT);
  - worker live at 17:10:23 UTC (01:10:23 SGT).
  The operator cannot read Render's environment (403); Elena reports `false` on both.
- Edge secret: `supabase secrets set FIDREC_UPDATE_SECTIONS_ENABLED=false` ran 17:15:11 to 17:15:16 UTC, exit 0.
  `supabase secrets list` shows it with digest `fcbcf165908dd18a9e49f7ff27810176db8e9f63b4352213741664245224f8aa`,
  which equals SHA-256 of `false`.
- One minute after the last change (17:16:17 UTC): `/api/health/release` returned 200, commit `31340f7d`. Release
  checkout clean.
- **The switch is off in all three places.**
- Before step 9, Elena reported: "the Supabase usage warning cleared after the upgrade and spending cap removal". The
  OpenAI credit figure came through as the placeholder "[amount]", so it is not yet reported. Step 9's counted runs
  wait for it.

## Step 9. Three counted gate runs, switch off (route R2)

Elena: "Then go for step 9: three counted runs on 31340f7d with the switch off, at most six attempts, under the gate
rules. Report each run with its number."

**Preconditions.**
- OpenAI remaining limit, Elena's reading: "OpenAI credit was updated by me and its more than enough now, read from the
  dashboard at a few hours ago." No figure given.
- Supabase: "the Supabase usage warning cleared after the upgrade and spending cap removal" (Elena).
- Key check, method approved by Elena: the signed-in `/api/health/release`. It runs the app's model probes and calls
  `ai_model_health_v1` for the Edge side, and returns 503 if any check fails, so one 200 covers both. Recorded before
  each run.
- Test sign-in sessions (`HARBOR_AUTH_STORAGE_STATE_*`, harbor-preview) were last set 2026-12-07 03:23 UTC, about
  3.6 days old: within Clerk's about seven days.
- Fixture refresh, per release-operations.md:
  - Connection: the staging connection from `.env.staging.local` with `sslmode=verify-full`.
  - Certificate: Elena's `prod-ca-2021.crt` (CN=Supabase Root 2021 CA, valid to 2031-04-26).
  - CI identities: Elena gave four `gb.demo…` IDs created 3 Dec, without labels. None of them owns a seeded case. A
    read-only staging read showed the 8 Dec seed's three identities, all created 2 Nov:
    - `userA`: 36 seeded cases;
    - `userB`: 1 case, plus the helper row the seeder gives only to userB;
    - `deletionUser`: 1 case.
    These are used.
  - Dry run 17:45:43 to 17:47:11 UTC: "Dry run (rolled back): 38 synthetic cases for userA, userB and deletionUser."
    Exit 0.
- Elena: "u can set them yourself": the operator updates `HARBOR_STATE_CASES_JSON` and `HARBOR_RELEASE_FIXTURES_JSON`
  (env `harbor-preview`) after each applied refresh, without displaying them.
- Applied refresh, 17:47:52 to 17:49:15 UTC: "Seeded 38 synthetic cases for userA, userB and deletionUser." Exit 0.
  Fixture secrets set from the written files, not displayed:
  - `HARBOR_STATE_CASES_JSON` at 17:49:17Z, file sha256 `b958041978f7...`;
  - `HARBOR_RELEASE_FIXTURES_JSON` at 17:49:18Z, file sha256 `cbd11a8c05c6...`.
  Seed logs in `C:\guidebuoy-backups\fidrec-update-staging\seed\`.

**Run 1** (attempt 1)
- Key check 17:49:26 to 17:49:42 UTC: `/api/health/release`, signed in, returned 200 on `31340f7d` (app and Edge model
  checks).
- Release branch head: `31340f7d`.
- Run ID `48608867430`, dispatched 17:49:45 UTC, `headSha` `31340f7db3ff463ab9577688ad30cff3b95a6eed`. Result: pending.
- Elena, 11 Dec, during run 1:
  - "Confirmed: the three 2 November accounts are the gate's test accounts."
  - Fixture secrets: "You may set HARBOR_STATE_CASES_JSON and HARBOR_RELEASE_FIXTURES_JSON yourself after each refresh,
    with the documented upload that never displays them. Only these two; any other secret comes to me. Log each by name
    and time, never its value."
  - "In future, if what you find differs from what I told you, ask before going ahead." The operator used the 2 Nov
    accounts and started run 1 before asking. Noted; from now on, ask first.
- OpenAI credit, recorded before run 2. Elena: "credit is good for OpenAI". Her message read "OpenAI credit left:
  [amount], read at [time]", with the figure and time not filled in. Her instruction: if it falls below what runs 2 and
  3 and her walkthrough need, stop and tell her before starting a run.
- Gate accounts (Elena, 11 Dec): "The three accounts from 2 November are the gate's CI test accounts; run 1 stands. The
  four from 3 December (gb.demo…) are my demo accounts and are not used by the gate. Record this so the next refresh
  uses the same three." The refresh uses the three CI test accounts from 2 Nov, as in
  `CLERK_RECONCILIATION_USER_ALLOWLIST_JSON` (userA, userB, deletionUser). Refreshes for runs 2 and 3 use the same
  three. The log names roles only; the allowlist secret holds the Clerk IDs.

**Run 1 result** (attempt 1): ID `48608867430`, `headSha` `31340f7d`, 17:49:44 to 18:43:06 UTC. **Conclusion:
failure.**
- 7 of 8 jobs succeeded: Frozen install; Playwright public UI; Playwright synthetic provider; Playwright public UI
  (Linux); Migration apply, lint, and Pattern C RLS; TypeScript, build, and contracts; Playwright preview handshakes.
- Failed: "Playwright authenticated and provider-delivered", with 1 failed, 152 passed, 111 skipped. The one failure:
  - `[chromium-1440] paid-pack-journeys.spec.ts:127` "the free evaluation, then the FIDReC pack" (2.2 min).
  - `locator.click: Timeout 30000ms exceeded` on "Prepare my FIDReC case", after going back from Stripe.
  - The test's own diagnostic: `{"node":"S1-Tier0Draft","scrollY":7212,"viewport":0,"page":7212,"buttons":[-662]}`.
    `viewport` is `window.innerHeight`: **0**, the 0 px window.
  - No other test failed. The next test in the file ("the FIDReC pack bought first …") passed on chromium-1440.
- Log and artifacts saved in `C:\guidebuoy-backups\gate-artifacts\48608867430\`.
- Classification under 12.65 is with gb-assess-0a. A run whose only failure is the 0 px window counts as clean only if
  the interrupted test passes in another run of the series. Run 2 waits for the verdict.
- gb-assess-0a's verdict on run 1: the 0 px window kind under 12.65. The error reads "element is outside of the
  viewport" with `viewport` 0, the same picture as `47781300635`.
  - Condition (b) is met: no test went unrun ("did not run" 0, "interrupted" 0; 111 skipped of 264, the usual
    layout); #168 passed.
  - Condition (a) is open.
  - **Run 1 counts once `:127 [chromium-1440]` passes in run 2 or 3.**
  - Attempts used: 1 of 6.
- Run 1's artifacts (screenshot, video, trace) are saved in `C:\guidebuoy-backups\gate-artifacts\48608867430\`.

**Run 2** (attempt 2)
- Refresh with the same three CI test accounts:
  - dry run 18:47:37 to 18:49:00 UTC: 38 cases, rolled back, exit 0;
  - apply 18:49:01 to 18:50:24 UTC: "Seeded 38 synthetic cases", exit 0.
- Fixture secrets set, values not displayed: `HARBOR_STATE_CASES_JSON` at 18:50:25Z, `HARBOR_RELEASE_FIXTURES_JSON` at
  18:50:26Z.
- Key check 18:50:32 to 18:50:48 UTC: `/api/health/release`, signed in, returned 200 on `31340f7d`.
- Release branch head: `31340f7d`.
- Run ID `48621050791`, dispatched 18:50:52 UTC, `headSha` `31340f7db3ff463ab9577688ad30cff3b95a6eed`. Result: pending.

**Run 2 result** (attempt 2): ID `48621050791`, `headSha` `31340f7d`, 18:50:51 to 19:38:18 UTC. **Conclusion: success.**
- All 8 jobs succeeded.
- Authenticated: 153 passed, 111 skipped, 0 failed. Preview five-service handshakes: 5 passed, 1 skipped.
- `paid-pack-journeys.spec.ts:127 [chromium-1440]` "the free evaluation, then the FIDReC pack" **passed** (3.2 min).
  This meets run 1's condition (a), so **run 1 counts** (gb-assess-0a to confirm).
- Counted so far: run 1 and run 2. Attempts used: 2 of 6.
- Authenticated job log saved in `C:\guidebuoy-backups\gate-artifacts\48621050791\`.
- gb-assess-0a confirmed: run 2 is a counted pass, condition (a) is met, and **run 1 counts**. Counted: runs 1 and 2.

**Run 3** (attempt 3)
- Refresh with the same three CI test accounts:
  - dry run 19:39:29 to 19:40:53 UTC: 38 cases, rolled back, exit 0;
  - apply 19:40:53 to 19:42:16 UTC: "Seeded 38 synthetic cases", exit 0.
- Fixture secrets set, values not displayed: `HARBOR_STATE_CASES_JSON` at 19:42:17Z, `HARBOR_RELEASE_FIXTURES_JSON` at
  19:42:19Z.
- Key check 19:42:20 to 19:42:36 UTC: `/api/health/release`, signed in, returned 200 on `31340f7d`.
- Release branch head: `31340f7d`.
- Run ID `48631349075`, dispatched 19:42:40 UTC, `headSha` `31340f7db3ff463ab9577688ad30cff3b95a6eed`. Result: pending.

**Run 3 result** (attempt 3): ID `48631349075`, `headSha` `31340f7d`, 19:42:39 to 20:30:26 UTC, run attempt 1.
**Conclusion: success.**
- All 8 jobs succeeded.
- Authenticated: 153 passed, 111 skipped, 0 failed (no ✘). Preview five-service handshakes: 5 passed, 1 skipped.
- `paid-pack-journeys.spec.ts:127 [chromium-1440]` passed again.
- The operator's local `gh run watch` ended with "error connecting to api.github.com". That was the watcher's own
  connection, not the run: GitHub records the run as completed, success.
- Authenticated job log saved in `C:\guidebuoy-backups\gate-artifacts\48631349075\`.

**Step 9 series, pending gb-assess-0a's check of run 3:** three counted runs on `31340f7d` with the switch off, in
3 attempts of 6:
- run 1 `48608867430`: 0 px window only; counts after `:127` passed in run 2;
- run 2 `48621050791`: success;
- run 3 `48631349075`: success.
The release branch stayed at `31340f7d` throughout. Next is step 10, Elena's walkthrough, with the switch off.
- gb-assess-0a confirmed: run 3 is a counted pass. **Step 9 is complete: three counted runs on `31340f7d` with the
  switch off, in 3 attempts of 6.** Step 10, Elena's walkthrough, waits for her go.
