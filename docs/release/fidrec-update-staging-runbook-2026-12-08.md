# FIDReC update: staging runbook (eight migrations, the corpus load, the switch)

Prepared 8 Dec 2026 by the agent on `feat/fidrec-update`, in the form of the production checklist (requirements
12.64). Nothing here has been run. **Every step marked "Elena's go" needs her go, in her own words, at the time.**
Staging is not used until Elena says the guides are out of staging.

Staging project: `yqqkkftfddxuxmpxwbcj`. Web: `guidebuoy-staging-web`, and the staging worker. No value of any key or
connection string is shown or copied here, and none is printed by any command below.

## Before anything is changed

1. **Staging is free.** Elena says the guides are out of staging. Agent 1's gate runs are not using it.
2. **The release commit.** A `release/fidrec-update-…` branch at one commit holding: the update with main at
   `b5a93f3` (#156), F-1 (`fix/f1-payment-date-rule`), and the items of the first release as Elena settles them.
   The contract and release tests, the type check, lint and `pnpm build` pass on it. Its commit is written here
   before step 1: `31340f7db3ff463ab9577688ad30cff3b95a6eed` (`31340f7d`), branch
   `release/fidrec-update-2026-12-09-b`, cut 9 Dec with main at `1cbaf198` (L-51 included; main is frozen until the
   update is in production). The full gate passed on the same files (`f418638b`, run 48312135896). The earlier cut at
   `35026b46` is deleted and must not be used.
3. **The corpus check (U-13) passes in the tests** against the seeded corpus, for the sections in the release. It is
   not built yet (see the agent's report of 8 Dec); the switch is not turned on anywhere until it is.
4. **The release gate.** The three-run rule (12.65): two full clean runs on the release commit, a void run recorded
   and replaced, any product failure stops the release. Then Elena's walkthrough of real packs on staging, with the
   switch on (step 9).

## 1. Read the ledger (read-only)

```sql
select version from supabase_migrations.schema_migrations where version >= '20261120' order by version;
```

**Expected:** every migration on main up to `20261124120000` and #121's are present; none of the eight below is.
Any other difference: stop and report to Elena. Record the result here.

**Result (9 Dec, run by Elena in the staging SQL editor; the agent's connection has no access to staging):** present
`20261120120000`, `20261121120000`, `20261124120000`, `20261127120000`, `20261128120000`, which are the five
migrations on main (`1cbaf198`) from 20 Nov on, none missing and none extra; none of the eight below is present. Passed.

## 2. Restore point (read-only)

Record the time (SGT) and the point-in-time restore window shown for staging, before step 3. Record the row counts
that step 3 can touch: `select count(*) from public.regulatory_documents;` and `public.regulatory_clauses`.

## 3. The eight migrations, in this order, one at a time — Elena's go

Verify each file's SHA-256 at the release commit immediately before applying it (Windows working tree,
`core.autocrlf=true`, as the staging procedure in `docs/release-operations.md`). The hashes below are of the files at
`bff39141`. **Migration 7's header changes when #155 is merged, so its hash must be taken again from the release
commit.** A hash that differs from the release commit's: stop.

| Order | Migration | SHA-256 at `bff39141` | What it changes | Undo |
|---|---|---|---|---|
| 1 | `20261201120000_standards_corpus.sql` | `ea60e51f55044dafaf1835ffe9f16167ea63284762f46e514a4c33ad091653da` | New corpus tables and the as-of read functions. **Changes existing rows:** the two misspelt legacy keys (`FMS-N08`, `(2025))`) and the swapped FSM-N06/N13 titles in `regulatory_documents`. Copies the legacy documents in as drafts (nothing reads a draft) | Drop the new objects in reverse order; the four legacy repairs are reversed by the inverse `UPDATE`s (the corrected names are the right ones, so Elena decides whether to reverse them) |
| 2 | `20261202120000_standards_review_links.sql` | `3c409a4b4eb70de70d17674e0a297a9d79930daa0089c2a5b996370ca06e3ead` | Institution codes; statements tied to the wording they were checked against | Drop its objects |
| 3 | `20261203120000_standards_statement_exclusions.sql` | `24d27bce5e36615fa55ec3db9065512e7122f0cc80bafa21c7fdea1c2b72f565` | Statements that say a paragraph does not apply | Drop the column and its check |
| 4 | `20261204120000_standards_as_of_rule.sql` | `910d50f7e0fb2f5cc6eb0b96c7abc8957e91623ec681b57b6b7dc72a407c8051` | Which date a document is read for | Drop its column and two functions |
| 5 | `20261204120100_standards_published_pages.sql` | `58ba922195f323af6225cab7fa268b871a5a0dd5763afc0198bc2a13994086e2` | `published_page` documents (wallet pages), archive dates | Drop the added value and column |
| 6 | `20261204120200_case_ip_locations.sql` | `19171cd94f1d51c89556e8777bea53073d3c9cde3c56329450e348180babc571` | IP database table and each case's lookups | Drop its tables and function |
| 7 | `20261205120000_standards_clause_nearest.sql` | `71c5a44913256046dbeef3c31019af04b30b1ed5ec5e7d5b7e9f2749db0ac54f` (before #155) | The "nearest version held" read | Drop the function |
| 8 | `20261206120000_standards_scheme_statement_reviews.sql` | `1508d62a7f3bc1aae748dbac4f851a992d6e09f90c7115cdcd40271b149d4a2b` | Card scheme statements need a review per edition | Drop its objects |

**Check after each:** the ledger shows it; no error. **Check after all eight:** the legacy counts from step 2 are
unchanged; `select count(*) from public.standard_documents where legacy_document_id is not null;` equals the number
of legacy documents the migration's list matched. **Nothing a customer sees changes** while the switch is off: the
packs still read the legacy tables.

## 4. Load the verified documents — Elena's go

The loader writes SQL for a hosted database; it never connects to one. Written on this machine from the release
commit, then applied to staging with `psql -v ON_ERROR_STOP=1 -1 -f <file>` using the staging connection from the
environment.

```powershell
npx tsx scripts/standards/load.ts <the 20 manifests below> --sources C:\guidebuoy-backups\standards-sources --sql-out <dir>
npx tsx scripts/standards/seed.ts --sql-out <dir>\seed.sql
npx tsx scripts/standards/confirm.ts --require-ready --sql-out <dir>\confirm.sql
```

The 20 manifests verified by Elena (25 Nov):
`abs.card_code.2020-07-02`, `abs.media_2025_02_card_provisioning.2025-02-17`, `fidrec.tor.2025-07-01`,
`mas.eupg.2024-12-16`, `mas.fsm-n05.2024-05-10`, `mas.fsm-n06.2024-05-10`, `mas.fsm-n07.2024-05-10`,
`mas.fsm-n08.2024-05-10`, `mas.media_2022_01_digital_banking.2022-01-19`,
`mas.media_2022_06_digital_banking.2022-06-02`, `mas.media_2024_07_otp_login.2024-07-09`,
`mas.media_2024_09_singpass_face_verification.2024-09-18`, `mas.reply.20250107.2025-01-07`,
`mas.reply.20260113.2026-01-13`, `mas.reply.20260203.2026-02-03`, `mas.srf.2024-12-16`,
`mas.srf.workflow.2024-12-16`, `mas.srf_consultation.2023-10-25`, `mas.srf_response.2024-10-24`,
`mas.trm.2021-01-18`.

**The 8 card scheme editions** (in the first release, requirements 15.11), once Elena's review of the 42 card scheme
rows is saved and written as a confirmation record (the editions she marked verified on 25 Nov, each statement
reviewed for each edition, the statements approved): `mastercard.chargeback_guide.2025-05-13`,
`mastercard.chargeback_guide.2026-01-27`, `mastercard.chargeback_guide.2026-05-19`, `visa.core_rules.2025-06-07`,
`visa.core_rules.2025-10-18`, `visa.core_rules.2025-11-24`, `visa.core_rules.2026-04-18`, `visa.core_rules.2026-10-24`.

**Add the DBS manifests only if Elena's DBS review is saved as a confirmation record** before this step.

Not loaded in the first release: FSM-N13 (drafts) and FSM-N14 (not held), requirements 15.11, accepted defect 2.

Order: the load SQL, then `seed.sql`, then `confirm.sql`. **Check:** `confirm.ts` reported every recorded item
ready; on staging, 28 verified versions (20 with the card scheme editions) and 45 approved statements (33 and the
12 card scheme statements), as `confirm.ts` prints them, and no verified version of any other document. **Undo:** delete the loaded rows by document key (the tables are new; nothing else
reads them while the switch is off).

### 4a. The soft-token delay is read from the loaded text (3(c)) — read-only

The industry practice section reads the number of hours of the soft-token delay from the stored text of
`mas.media_2022_01_digital_banking/3(c)` (`hoursStatedIn`). If the stored text states no single figure, the section
prints no comparison and flags the clause as not held, and U-13 does not catch it (U-13 checks that a clause is held,
not what its text says). Confirm it on the real text after the load. The query returns the figures only, not the text:

```sql
select v.version_label,
       array(select distinct m[1] from regexp_matches(c.text_content, '(\d{1,3})(?:\s|-)hours?\M', 'gi') as m) as hour_figures
from public.standard_clauses c
join public.standard_document_versions v on v.id = c.version_id
where c.clause_key = 'mas.media_2022_01_digital_banking/3(c)' and v.status = 'verified';
```

**Expected:** one row, `hour_figures` = `{12}`. Checked on 8 Dec against the local source store: the loader cuts the
clause with the manifest's hash and the section reads 12 hours. **Anything else:** stop and report to Elena; the
switch stays off. Record the result here: `…`.

## 5. The corpus check (U-13) against staging — read-only

Run the U-13 check against staging's database for the sections in the release. **It must pass before step 7.** While
it fails, the switch stays off. Record the result here.

`npx tsx scripts/standards/check-coverage.ts --sql-out <file>` writes the read-only query (branch
`feat/u13-corpus-check`). It checks the card schemes from their first editions held (Mastercard 13 May 2025, Visa
7 June 2025) and leaves out FSM-N13 (requirements 15.11, accepted defects 1 and 2). **As of 8 Dec it fails on the
seeded corpus** on the 16 card scheme clauses and 12 statements (Elena's card review closes them) and on 48 bank term
requests not confirmed: DBS 6, OCBC 18, UOB 24.

## 6. Deploy the release commit — Elena's go

Web and worker (Render), and the Edge Functions that carry the update's code: `run_fidrec_pack_v1`,
`run_bank_pack_v1`, `evidence_processed_v2`, and the two that build from the same shared fact code,
`bright-function` and `run_case_decision_v1`:

```powershell
supabase functions deploy run_fidrec_pack_v1 run_bank_pack_v1 evidence_processed_v2 bright-function run_case_decision_v1 --project-ref yqqkkftfddxuxmpxwbcj
```

**Check, switch still off:** a free evaluation, a bank pack and a FIDReC pack on a made-up case print as before the
update (no new section, line or heading). **Undo:** redeploy web, worker and the five functions at the commit staging
ran before.

## 7. The switch on — Elena's go

`FIDREC_UPDATE_SECTIONS_ENABLED=true` on the staging web and worker (Render, which redeploys them), and as a staging
Edge Function secret, to the same value:

```powershell
supabase secrets set FIDREC_UPDATE_SECTIONS_ENABLED=true --project-ref yqqkkftfddxuxmpxwbcj
```

`pnpm check:env-set` reports it on for staging only. **Check:** a made-up case's FIDReC pack prints the update's
sections; the analytics event `fidrec_pack_generated` records `update_flags: 0` (no clause or statement gap printed).
**FSM-N13 is set aside** (requirements 15.11, accepted defect 2): a case whose institution is a payment service provider
prints **no MAS notices section, heading included**, and its event records one flag, `clause_not_held` for
`mas.fsm-n13`. That flag is expected and does not stop the release; any other flag does. The made-up case for this
check is against a bank.
**Undo:** set it to `false` in both places. Cases read with it on keep their fact checks; their confirmed facts stay
(switch readiness tests, 8 Dec).

## 8. The IP database (optional for the first release) — Elena's go

Without it the "IP locations" section prints nothing (it is not a gap line). `scripts/ip-db/load-ip-db.ts` loads local
databases only; a hosted load is a separate step for Elena.

## 9. Elena's walkthrough

Real packs on staging with the switch on: a case outside the SRF, a card case and an SRF case. The release goes no
further until she signs it off.

## Afterwards

Each step's result, time and commit go into the requirements file under a new 12.x entry. Production follows the same
steps with its own ledger, hashes and Elena's go for each.
