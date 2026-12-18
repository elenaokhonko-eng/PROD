# FIDReC update: staging runbook (eight migrations, the corpus load, the switch)

Prepared 8 Dec 2026 by the agent on `feat/fidrec-update`, in the form of the production checklist (requirements
12.64); rewritten 9 Dec so that it can be followed by someone who did not write it.

**Who does what.** The operator (the other session) runs every step. The agent cannot reach staging; it supplies the
hashes and checks every result the operator reports against the release commit. Elena gives the go.

**Three rules for every step.**
1. A step marked **Elena's go** is not started until Elena has given her go for that step, in her own words, at the
   time. A go for one step is not a go for the next.
2. **Report:** after each step, the operator sends Elena and the agent the output the step names, word for word (counts,
   versions, hashes, names; never a key, a connection string or case data). The next step waits for the agent's check.
3. **Stop** means: run nothing more, change nothing back, report the output and the step it came from. Nothing is
   undone without Elena's go.

Staging project: `yqqkkftfddxuxmpxwbcj` (`guidebuoy-staging`). Web: `guidebuoy-staging-web`, and the staging worker.
No value of any key or connection string is shown or copied here, and no command below prints one.

## Before anything is changed

1. **Staging is free.** Elena says no other session is using staging (the guides are out, no gate run is on it).
2. **The release commit** is `31340f7db3ff463ab9577688ad30cff3b95a6eed` (`31340f7d`), branch
   `release/fidrec-update-2026-12-09-b`, cut 9 Dec with main at `1cbaf198` (L-51 included; main is frozen until the
   update is in production). The full gate passed on the same files (`f418638b`, run 48312135896). The earlier cut at
   `35026b46` is deleted and must not be used. Every file used below comes from a clean checkout of this commit.
3. **The corpus check (U-13)** is in the release commit (`scripts/standards/check-coverage.ts`). It is run against
   staging at step 5 only, after the load and before the switch; that is the check that counts. (For information: on
   9 Dec at the release commit it reports no gap on the seeded corpus, with FSM-N13 and OCBC's and UOB's terms set
   aside, accepted defects 2 and 3.)
4. **The release commit holds what production runs.** Production's live commit is read from Render (the production
   web service → Events → the live deploy's commit) and must be an ancestor of the release commit, or the release
   would take something out of production. After the setup below:

   ```powershell
   $ProductionLive = "<the full 40-character commit Render shows for production's live deploy>"
   git -C $Checkout cat-file -e "$ProductionLive^{commit}"; if ($LASTEXITCODE -ne 0) { throw "Production's commit is not in the repository" }
   git -C $Checkout merge-base --is-ancestor $ProductionLive $Release
   if ($LASTEXITCODE -ne 0) { throw "The release commit does not contain production's live commit" }
   ```

   **Stop** if either throws. **Report:** production's live commit and "contained".
5. **The "terms not held" lines are approved:** Elena, 9 Dec, 23:32, as placeholder wording (approvals file, Part 14,
   N-1 to N-3). "[heading] link not held" cannot print with the data loaded and is not approved.
6. **The Deno type check** of the five functions in step 6: three are clean; the errors in `evidence_processed_v2`
   (24) and `run_case_decision_v1` (55), the same as production, are accepted by Elena (9 Dec) as a known defect.
   Step 6.2 stops on any other count.
7. **The three counted gate runs** come after the switch is on (step 9), then Elena's walkthrough (step 10). Run
   48312135896 on `f418638b` is not one of them.
8. **OpenAI.** Staging and production spend from one OpenAI organisation; when its limit was reached on 6 Dec both
   stopped. The remaining limit is checked before step 9 and again before the walkthrough.
9. **How SQL reaches staging.** This runbook uses `supabase db push` for the migrations (the same method as the
   production plan, agreed with its author on 9 Dec, so the ledger rows are the same on both) and psql in Docker
   (`postgres:17-alpine`, on this machine) for every other file and query. Every generated corpus file starts with the
   psql command `\set ON_ERROR_STOP on` (44 of 44 files, checked 9 Dec), which no other client can run: Node's `pg`
   rejects it, so those files cannot be applied with `pg` as they are. A file is never edited to work round that; use
   psql in Docker. Each corpus file holds its own `BEGIN`/`COMMIT`, so it is not wrapped in another transaction.

**After each go-live** (a web or worker deploy, a function deploy, the switch turned on): wait one minute after it
shows live before any check, so the service has settled and a check does not read the old version.

### Setup (once, on the operator's Windows machine, PowerShell 7)

Needs Git, Node and pnpm, the Supabase CLI (2.116 or later), Docker with the images `postgres:17-alpine` and
`denoland/deno:2.1.4`, `pdftotext` (the loader reads the PDFs with it; on this machine it is
`C:\Program Files\Git\mingw64\bin\pdftotext.exe`, set as `STANDARDS_PDFTOTEXT`), and the source store
`C:\guidebuoy-backups\standards-sources`. The operator supplies, in the process environment only and never
on a command line or in shell history: `SUPABASE_STAGING_DB_URL` (staging's database connection string, with its SSL
setting) and `HARBOR_PREVIEW_CONFIRM_SUPABASE_REF` set to `yqqkkftfddxuxmpxwbcj`. The Supabase CLI must be logged in to
an account that can deploy to staging (steps 6 and 7).

```powershell
$Release  = "31340f7db3ff463ab9577688ad30cff3b95a6eed"
$Work     = "C:\guidebuoy-backups\fidrec-update-staging"     # outside the repo; holds the checkout and the SQL files
$Checkout = "$Work\release-31340f7d"
$SqlDir   = "$Work\sql"
$env:STANDARDS_PDFTOTEXT = "C:\Program Files\Git\mingw64\bin\pdftotext.exe"
New-Item -ItemType Directory -Force $Work, $SqlDir | Out-Null

# A clean checkout of the release commit, with Windows line endings (the hashes below are taken this way).
git clone -c core.autocrlf=true --no-checkout https://github.com/elenaokhonko-eng/PROD.git $Checkout
git -C $Checkout checkout --detach $Release
if ((git -C $Checkout rev-parse HEAD) -ne $Release) { throw "Checkout is not the release commit" }
if (git -C $Checkout status --porcelain) { throw "Checkout is not clean" }
Push-Location $Checkout
pnpm install --frozen-lockfile
if ($LASTEXITCODE -ne 0) { throw "pnpm install failed" }

# Staging must be the database the connection names. Stops otherwise.
$approvedStagingRef = "yqqkkftfddxuxmpxwbcj"
if ($env:HARBOR_PREVIEW_CONFIRM_SUPABASE_REF -cne $approvedStagingRef) { throw "Staging project confirmation does not match" }
if ([string]::IsNullOrWhiteSpace($env:SUPABASE_STAGING_DB_URL)) { throw "SUPABASE_STAGING_DB_URL is required" }
$databaseUri  = [Uri]$env:SUPABASE_STAGING_DB_URL
$databaseUser = [Uri]::UnescapeDataString(($databaseUri.UserInfo -split ":", 2)[0])
$refPattern   = "(^|\.)$([Regex]::Escape($approvedStagingRef))(\.|$)"
if (($databaseUri.Scheme -notin @("postgres", "postgresql")) -or
    (($databaseUri.Host -notmatch $refPattern) -and ($databaseUser -notmatch $refPattern))) {
  throw "Database connection is not bound to the staging project"
}

# Two helpers. The connection string goes to the container by name only (-e NAME), so it is never on a command line.
function Invoke-StagingQuery([string]$Sql) {
  $Sql | docker run --rm -i -e SUPABASE_STAGING_DB_URL postgres:17-alpine sh -c 'psql "$SUPABASE_STAGING_DB_URL" -X -v ON_ERROR_STOP=1 -f -'
  if ($LASTEXITCODE -ne 0) { throw "Staging query failed" }
}
function Invoke-StagingSqlFile([string]$Path) {
  $full = (Resolve-Path $Path).Path
  $dir = Split-Path -Parent $full; $name = Split-Path -Leaf $full
  docker run --rm -e SUPABASE_STAGING_DB_URL -v "${dir}:/sql:ro" postgres:17-alpine sh -c ('psql "$SUPABASE_STAGING_DB_URL" -X -v ON_ERROR_STOP=1 -f "/sql/' + $name + '"')
  if ($LASTEXITCODE -ne 0) { throw "Staging SQL failed: $name" }
}
```

**Stop** if any line above throws. A read-only query can also be run in the dashboard's SQL editor for staging
instead of `Invoke-StagingQuery`; the result is the same.

## 1. Read the ledger (read-only)

```sql
with eight(version) as (values
  ('20261201120000'), ('20261202120000'), ('20261203120000'), ('20261204120000'),
  ('20261204120100'), ('20261204120200'), ('20261205120000'), ('20261206120000'))
select 'one of the eight' as kind, e.version, (m.version is not null) as present
from eight e left join supabase_migrations.schema_migrations m on m.version = e.version
union all
select 'on staging', m.version, true
from supabase_migrations.schema_migrations m
where m.version >= '20261120' and m.version not in (select version from eight)
order by kind, version;
```

**Expected, exactly 13 rows:** `on staging` for `20261120120000`, `20261121120000`, `20261124120000`,
`20261127120000`, `20261128120000` (the five migrations on main from 20 Nov on: `product_readiness`, `fidrec_pack`,
`document_complainant_item`, `pack_first_cases`, `fidrec_sold_upfront`), and `one of the eight` with `present = false`
for each of the eight. **Stop** on any other row, any missing row, or any of the eight `true`.

**Report:** the 13 rows.

**Result (9 Dec, run by Elena in the staging SQL editor):** exactly as expected. Passed.

## 2. Restore point (read-only)

1. Dashboard → staging → Database → Backups. Record whether "Point in time" is enabled, and the time of the latest
   scheduled backup (shown in UTC; record it in SGT as well).
2. Run the query below with `Invoke-StagingQuery` (setup). **This is the first use of the Docker helpers on staging,
   and it changes nothing:** it runs inside a read-only transaction that is rolled back. It also proves the helper
   reaches the same database as the SQL editor of step 1: its first two numbers must be the 10 and 175 Elena read there.
   If the helper fails, **stop** and report the error (without the connection string); do not go on to step 3.

```powershell
Invoke-StagingQuery @'
begin transaction read only;
select
  (select count(*) from public.regulatory_documents) as regulatory_documents,
  (select count(*) from public.regulatory_clauses)   as regulatory_clauses,
  (select count(*) from public.regulatory_documents where document_key in (
     'MAS E-Payments User Protection Guidelines (2018, revised 2024)', 'MAS SRF Guidelines (2024)',
     'MAS Anti-Scam Measures for MPI E-Wallets (2024)', 'MAS Notice FSM-N05 (2024)', 'MAS Notice FSM-N06 (2024)',
     'MAS Notice FSM-N08 (2024)', 'MAS Notice FMS-N08 (2024)', 'MAS Notice FSM-N13 (2024)', 'MAS Notice FSM-N14 (2024)',
     'ABS CODE OF PRACTICE BANKS CREDIT CARDS 2020', 'ABS MEDIA RELEASE ENHANCED SAFEGUARDS (2025)',
     'ABS MEDIA RELEASE ENHANCED SAFEGUARDS (2025))')) as legacy_to_copy,
  (select count(*) from public.regulatory_documents where document_key in
     ('MAS Notice FMS-N08 (2024)', 'ABS MEDIA RELEASE ENHANCED SAFEGUARDS (2025))')) as misspelt_keys,
  (select count(*) from public.regulatory_documents a join public.regulatory_documents b
     on (a.document_key, b.document_key) in (('MAS Notice FMS-N08 (2024)', 'MAS Notice FSM-N08 (2024)'),
       ('ABS MEDIA RELEASE ENHANCED SAFEGUARDS (2025))', 'ABS MEDIA RELEASE ENHANCED SAFEGUARDS (2025)'))) as both_spellings,
  (select count(*) from public.regulatory_documents
     where document_key = 'MAS Notice FSM-N06 (2024)' and document_title = 'NOTICE ON TECHNOLOGY RISK MANAGEMENT') as n06_title_to_fix,
  (select count(*) from public.regulatory_documents
     where document_key = 'MAS Notice FSM-N13 (2024)' and document_title = 'NOTICE ON CYBER HYGIENE') as n13_title_to_fix;
rollback;
'@
```

**Expected:** `regulatory_documents` 10 and `regulatory_clauses` 175 (as read in the SQL editor); **stop** if either
differs. `legacy_to_copy` is the number of legacy documents migration 1 copies in (its list of 10); `misspelt_keys` is
how many of the two misspelt keys it repairs; `n06_title_to_fix` and `n13_title_to_fix` (each 0 or 1) say whether the
two swapped titles are present to be put right. **Stop** if `both_spellings` is not 0 (the repair would fail on a
duplicate key). The output ends with `ROLLBACK`.

**Report:** the backup line and the seven numbers. Counts only: no key or title is copied out of staging.

**Result (9 Dec, Elena):** point in time is **not enabled**. Latest scheduled backup 8 Dec 2026 18:21:46 UTC =
9 Dec 02:21:46 SGT; scheduled backups are daily at about 02:21 SGT and do not include Storage objects.
`regulatory_documents` 10, `regulatory_clauses` 175. `legacy_to_copy`, `misspelt_keys` and `both_spellings`: not yet run
(added to this step on 9 Dec).

**What this means for undo.** Without point in time, a restore puts staging back to the last daily backup, losing
everything written to staging since then. Elena decides before step 3 whether that is enough or whether a newer backup
is taken first (the next daily backup, or a manual one).

## 3. The eight migrations — Elena's go

**3.1 Hashes.** In the checkout, before anything is applied. All eight hashes were taken again from `31340f7d` by the
agent on 9 Dec (a `core.autocrlf=true` checkout, `Get-FileHash`), including migration 7's, whose header changed with
#155: its hash at `31340f7d` is `1ea7baea…`, not the `71c5a449…` it had at `bff39141`. The other seven are unchanged
from `bff39141`. The operator sends the agent the eight lines below before the push; the agent checks them against
`31340f7d`.

```powershell
$expected = [ordered]@{
  "20261201120000_standards_corpus.sql"                   = "ea60e51f55044dafaf1835ffe9f16167ea63284762f46e514a4c33ad091653da"
  "20261202120000_standards_review_links.sql"             = "3c409a4b4eb70de70d17674e0a297a9d79930daa0089c2a5b996370ca06e3ead"
  "20261203120000_standards_statement_exclusions.sql"     = "24d27bce5e36615fa55ec3db9065512e7122f0cc80bafa21c7fdea1c2b72f565"
  "20261204120000_standards_as_of_rule.sql"               = "910d50f7e0fb2f5cc6eb0b96c7abc8957e91623ec681b57b6b7dc72a407c8051"
  "20261204120100_standards_published_pages.sql"          = "58ba922195f323af6225cab7fa268b871a5a0dd5763afc0198bc2a13994086e2"
  "20261204120200_case_ip_locations.sql"                  = "19171cd94f1d51c89556e8777bea53073d3c9cde3c56329450e348180babc571"
  "20261205120000_standards_clause_nearest.sql"           = "1ea7baea3b90a3775fdda4a7958bb8395f8a90d86a43fe2cf0846932b5658f97"
  "20261206120000_standards_scheme_statement_reviews.sql" = "1508d62a7f3bc1aae748dbac4f851a992d6e09f90c7115cdcd40271b149d4a2b"
}
foreach ($file in $expected.Keys) {
  $actual = (Get-FileHash -Algorithm SHA256 "supabase\migrations\$file").Hash.ToLowerInvariant()
  "{0}  {1}" -f $actual, $file
  if ($actual -cne $expected[$file]) { throw "Hash differs: $file" }
}
```

**Stop** on any difference. **Report:** the eight lines.

**3.2 Dry run.**

```powershell
supabase db push --db-url $env:SUPABASE_STAGING_DB_URL --dry-run
if ($LASTEXITCODE -ne 0) { throw "Dry run failed" }
```

**Expected:** the migrations it would push are exactly the eight files above, in that order, and nothing else.
**Stop** on any other list, or on an error about local and remote history (an older migration missing on staging).
No `--include-all`: an older missing migration must stop the step, not be applied. **Report:** the list.

**3.3 Apply (Elena's go).** One go for all eight together (Elena, 10 Dec), given after she has seen the eight
checksums of 3.1 and the dry run's list of 3.2; `db push` applies them in one command. Not before tonight's backup
(Elena, 10 Dec: step 3 waits for it; record its time in step 2). The CLI applies the eight in filename order and asks
for confirmation; answer yes only if the list it shows is the dry run's.

```powershell
supabase db push --db-url $env:SUPABASE_STAGING_DB_URL
if ($LASTEXITCODE -ne 0) { throw "Push failed" }
```

If it fails: **stop**, then run the step 1 query and report which of the eight are present.

**3.4 Checks.** Run the step 1 query again. **Expected:** the same five `on staging` rows and all eight
`present = true`. Then:

```sql
select
  (select count(*) from public.regulatory_documents) as regulatory_documents,
  (select count(*) from public.regulatory_clauses)   as regulatory_clauses,
  (select count(*) from public.standard_documents where legacy_document_id is not null) as legacy_copied,
  (select count(*) from public.standard_document_versions where status <> 'draft') as not_draft,
  (select count(*) from public.regulatory_documents where document_key in
     ('MAS Notice FMS-N08 (2024)', 'ABS MEDIA RELEASE ENHANCED SAFEGUARDS (2025))')) as misspelt_keys_left,
  (select count(*) from public.regulatory_documents
     where document_key = 'MAS Notice FSM-N06 (2024)' and document_title = 'NOTICE ON TECHNOLOGY RISK MANAGEMENT') as n06_wrong_title_left,
  (select count(*) from public.regulatory_documents
     where document_key = 'MAS Notice FSM-N13 (2024)' and document_title = 'NOTICE ON CYBER HYGIENE') as n13_wrong_title_left;
```

**Expected:** `regulatory_documents` and `regulatory_clauses` as in step 2 (10 and 175); `legacy_copied` equals step
2's `legacy_to_copy`; `not_draft` 0; `misspelt_keys_left` 0; `n06_wrong_title_left` 0; `n13_wrong_title_left` 0.
**Stop** on any difference. **Report:** both results.

**What a customer sees, switch off.** The new tables are read by nothing. Migration 1 (section 6 of
`20261201120000_standards_corpus.sql`) changes up to four existing rows of `regulatory_documents`, whose name the packs
print. Each applies only where the "before" value is present (step 2's counts):

| # | Row | Field | Before | After |
|---|---|---|---|---|
| 1 | FSM-N08 | `document_key` | `MAS Notice FMS-N08 (2024)` | `MAS Notice FSM-N08 (2024)` |
| 2 | ABS media release | `document_key` | `ABS MEDIA RELEASE ENHANCED SAFEGUARDS (2025))` | `ABS MEDIA RELEASE ENHANCED SAFEGUARDS (2025)` |
| 3 | `MAS Notice FSM-N06 (2024)` | `document_title` | `NOTICE ON TECHNOLOGY RISK MANAGEMENT` | `NOTICE ON CYBER HYGIENE` |
| 4 | `MAS Notice FSM-N13 (2024)` | `document_title` | `NOTICE ON CYBER HYGIENE` | `NOTICE ON TECHNOLOGY RISK MANAGEMENT` |

FSM-N06 is MAS's notice on cyber hygiene for banks; FSM-N13 is the technology risk management notice for payment
system operators, settlement institutions and DPT service providers. A pack that cites one of those documents prints
the corrected name or title.

**Undo (Elena's go only).** Migrations are not reversed piece by piece (`docs/release-operations.md`, rollback). The
new tables are harmless while the switch is off, so the first answer to a problem is to stop and leave them. To reverse
everything, staging is restored to the backup recorded in step 2. The four row repairs alone can be reversed by the
inverse `UPDATE`s, if Elena wants the old names back:

```sql
UPDATE public.regulatory_documents SET document_key = 'MAS Notice FMS-N08 (2024)' WHERE document_key = 'MAS Notice FSM-N08 (2024)';
UPDATE public.regulatory_documents SET document_key = 'ABS MEDIA RELEASE ENHANCED SAFEGUARDS (2025))' WHERE document_key = 'ABS MEDIA RELEASE ENHANCED SAFEGUARDS (2025)';
-- Only if step 2's n06_title_to_fix was 1:
UPDATE public.regulatory_documents SET document_title = 'NOTICE ON TECHNOLOGY RISK MANAGEMENT' WHERE document_key = 'MAS Notice FSM-N06 (2024)' AND document_title = 'NOTICE ON CYBER HYGIENE';
-- Only if step 2's n13_title_to_fix was 1:
UPDATE public.regulatory_documents SET document_title = 'NOTICE ON CYBER HYGIENE' WHERE document_key = 'MAS Notice FSM-N13 (2024)' AND document_title = 'NOTICE ON TECHNOLOGY RISK MANAGEMENT';
```

## 4. Load the verified documents — Elena's go

**4.1 Write the SQL (on the operator's machine, touches no database).** In the checkout:

```powershell
$Manifests = @(
  "abs.card_code.2020-07-02", "abs.media_2025_02_card_provisioning.2025-02-17",
  "dbs.accounts.2025-07-28", "dbs.accounts.2026-08-01", "dbs.accounts.2026-09-29", "dbs.accounts.2026-10-01",
  "dbs.accounts.2026-11-01", "dbs.accounts.2026-12-01",
  "dbs.credit_card_agreement.2025-05-01", "dbs.credit_card_agreement.2025-12-01", "dbs.credit_card_agreement.2026-06-30",
  "dbs.debit_card_agreement.2020-10-31", "dbs.electronic_services.2024-12-17", "dbs.electronic_services.2025-11-15",
  "dbs.wallet_provisioning.2025-06-13", "dbs.wallet_provisioning.2026-11-24",
  "fidrec.tor.2025-07-01", "mas.eupg.2024-12-16",
  "mas.fsm-n05.2024-05-10", "mas.fsm-n06.2024-05-10", "mas.fsm-n07.2024-05-10", "mas.fsm-n08.2024-05-10",
  "mas.media_2022_01_digital_banking.2022-01-19", "mas.media_2022_06_digital_banking.2022-06-02",
  "mas.media_2024_07_otp_login.2024-07-09", "mas.media_2024_09_singpass_face_verification.2024-09-18",
  "mas.reply.20250107.2025-01-07", "mas.reply.20260113.2026-01-13", "mas.reply.20260203.2026-02-03",
  "mas.srf.2024-12-16", "mas.srf.workflow.2024-12-16", "mas.srf_consultation.2023-10-25", "mas.srf_response.2024-10-24",
  "mas.trm.2021-01-18",
  "mastercard.chargeback_guide.2025-05-13", "mastercard.chargeback_guide.2026-01-27", "mastercard.chargeback_guide.2026-05-19",
  "visa.core_rules.2025-06-07", "visa.core_rules.2025-10-18", "visa.core_rules.2025-11-24", "visa.core_rules.2026-04-18",
  "visa.core_rules.2026-10-24"
) | ForEach-Object { "supabase\standards\manifests\$_.json" }
if ($Manifests.Count -ne 42) { throw "Expected 42 manifests" }

pnpm exec tsx scripts/standards/load.ts @Manifests --sources C:\guidebuoy-backups\standards-sources --sql-out "$SqlDir\load"
if ($LASTEXITCODE -ne 0) { throw "load.ts failed" }
pnpm exec tsx scripts/standards/seed.ts --sql-out "$SqlDir\seed.sql"
if ($LASTEXITCODE -ne 0) { throw "seed.ts failed" }
pnpm exec tsx scripts/standards/confirm.ts --require-ready --sql-out "$SqlDir\confirm.sql"
if ($LASTEXITCODE -ne 0) { throw "confirm.ts is not ready" }
(Get-ChildItem "$SqlDir\load\*.sql").Count
```

These 42 are every version the confirmation records in the release commit verify: the 20 MAS, ABS and FIDReC
versions, the 8 card scheme editions, and the 14 DBS versions (Elena's records of 25 Nov and 9 Dec, including the card
scheme reviews and the DBS version reviews of 9 Dec). Not loaded: FSM-N13 (drafts) and FSM-N14 (not held), accepted
defect 2.

**Expected:** `load.ts` prints one "SQL written to" line per manifest and exits 0 (it refuses any source file or clause
whose hash differs from its manifest); the count is 42. `confirm.ts` prints 93 `READY` lines (42 versions, 45
statements, 6 term requests) and 20 `NOT IN USE` lines, and no `WAIT`, `ERROR` or `STALE`. **Stop** otherwise.
**Report:** the count and `confirm.ts`'s last 25 lines.

`seed.sql` is written once and applied twice in 4.2. It is the same file with or without `--no-confirm`: with
`--sql-out` and no `--psql`, `seed.ts` returns after writing the file, before it reads that flag (`seed.ts:33`).

**4.2 Apply (Elena's go).** Each file is its own transaction. In this order (corrected 10 Dec, after staging stopped at
the third load file: a bank document is refused until its institution exists, and the institutions come from
`seed.sql`):

```powershell
Invoke-StagingSqlFile "$SqlDir\seed.sql"      # 1. institutions, statement drafts, rule citations
Get-ChildItem "$SqlDir\load\*.sql" | Sort-Object Name | ForEach-Object { Invoke-StagingSqlFile $_.FullName }   # 2. the 42
Invoke-StagingSqlFile "$SqlDir\seed.sql"      # 3. again: the DBS term requests, which wait for their documents
Invoke-StagingSqlFile "$SqlDir\confirm.sql"   # 4. the recorded confirmations
```

Why twice: the seed inserts a bank term request only once its document is loaded (`seeds.ts:227`), and `confirm.sql`
raises `term request ... is not loaded` for a missing one (`confirm-sql.ts:175`). **Expected:** the seed's notice
`standards seed: institutions N changed, statements N changed (drafts), rule citations N changed, term requests N
changed`. The first run reports term requests 0. The second reports institutions 0, statements 0, rule citations 0,
term requests 6: the six DBS requests `confirm.ts` lists as `READY`; the 18 `NOT IN USE` are not in `seed.sql`. Each
load file prints a notice `standards loader: <document> "<version>" (...): N row(s) changed, M clause(s)`; a load
file applied again to a draft changes 0 rows, so a stopped run resumes at the failed file.
If one fails: **stop**; the files before it stay loaded (drafts, read by nothing); report the failing file's name and
its `ERROR` line.

**4.3 Checks.**

```sql
select
  (select count(*) from public.standard_document_versions where status = 'verified') as verified_versions,
  (select count(*) from public.definition_statements where status = 'approved') as approved_statements,
  (select count(*) from public.institution_term_requests where confirmed_at is not null) as confirmed_term_requests,
  (select count(*) from public.standard_document_versions where provenance = 'legacy_import' and status <> 'draft') as legacy_not_draft,
  (select count(*) from public.standard_document_versions v join public.standard_documents d on d.id = v.document_id
     where d.document_key in ('mas.fsm-n13', 'mas.fsm-n14') and v.status = 'verified') as n13_n14_verified;

select d.document_key, count(*) as verified
from public.standard_document_versions v join public.standard_documents d on d.id = v.document_id
where v.status = 'verified' group by d.document_key order by d.document_key;
```

**Expected:** 42, 45, 6, 0, 0. By document: `dbs.accounts` 6, `dbs.credit_card_agreement` 3, `visa.core_rules` 5,
`mastercard.chargeback_guide` 3, `dbs.electronic_services` 2, `dbs.wallet_provisioning` 2, and 1 for each of the other
21 documents (27 rows in all). **Stop** on any difference. **Report:** both results.

**Undo (Elena's go only):** the loaded rows sit in the new tables only and nothing reads them while the switch is off;
the agent writes the delete by document key if Elena asks for it, or staging is restored as in step 3.

### 4a. The soft-token delay is read from the loaded text (3(c)) — read-only

The industry practice section reads the hours of the soft-token delay from the stored text of
`mas.media_2022_01_digital_banking/3(c)`. U-13 checks that a clause is held, not what it says, so this is checked
here. The query returns figures only, not the text:

```sql
select v.version_label,
       array(select distinct m[1] from regexp_matches(c.text_content, '(\d{1,3})(?:\s|-)hours?\M', 'gi') as m) as hour_figures
from public.standard_clauses c
join public.standard_document_versions v on v.id = c.version_id
where c.clause_key = 'mas.media_2022_01_digital_banking/3(c)' and v.status = 'verified';
```

**Expected:** one row, `hour_figures` = `{12}` (checked on 8 Dec against the local source store). **Stop** otherwise;
the switch stays off. **Report:** the row.

## 5. The corpus check (U-13) against staging — read-only

```powershell
pnpm exec tsx scripts/standards/check-coverage.ts --sql-out "$SqlDir\coverage.sql"
if ($LASTEXITCODE -ne 0) { throw "check-coverage.ts failed" }
Invoke-StagingSqlFile "$SqlDir\coverage.sql"
```

**Expected:** `(0 rows)`. Every row is a gap: a clause or statement with dates and nothing to read, or a bank term
request not confirmed. **Stop** on any row; the switch stays off until it returns none. **Report:** the row count, and
the rows if any (they hold keys and dates only).

## 6. Deploy the release commit — Elena's go

**6.1 Record what staging runs now (for undo).** Render → `guidebuoy-staging-web` and `guidebuoy-staging-worker` →
Events: the commit of the live deploy and the branch each service deploys from (agent 1, 10 Dec, requirements 15.14:
both live on `fee7dcbe`, which the release commit contains, both deploying from branch `main`; the five functions
`run_fidrec_pack_v1` v19, `run_bank_pack_v1` v18, `bright-function` v55, `run_case_decision_v1` v23,
`evidence_processed_v2` v27, already downloaded to `$Work\functions-before` with `functions-before.json`; their source
commit could not be found, so those copies are the undo). Do not download them again: the folder is the undo and is
not overwritten. Check that nothing has changed since:

```powershell
if (-not (Test-Path "$Work\functions-before.json")) { throw "The saved function list is missing" }
supabase functions list --project-ref yqqkkftfddxuxmpxwbcj -o json | Set-Content "$Work\functions-at-step-6.json"
$before = Get-Content -Raw "$Work\functions-before.json" | ConvertFrom-Json
$now    = Get-Content -Raw "$Work\functions-at-step-6.json" | ConvertFrom-Json
foreach ($f in "run_fidrec_pack_v1", "run_bank_pack_v1", "evidence_processed_v2", "bright-function", "run_case_decision_v1") {
  $b = $before | Where-Object slug -eq $f; $n = $now | Where-Object slug -eq $f
  "{0}: saved v{1}, now v{2}, verify_jwt {3}" -f $f, $b.version, $n.version, $n.verify_jwt
  if (-not $b -or -not $n -or $b.version -ne $n.version) { throw "$f differs from the saved copy" }
  if (-not (Get-ChildItem -Recurse "$Work\functions-before" | Where-Object { $_.FullName -match [Regex]::Escape($f) })) { throw "No saved copy of $f" }
}
```

If the list does not show `verify_jwt`, read it in the dashboard (Edge Functions → the function → its details,
"Enforce JWT"). **Expected (as recorded for #121):** on for `run_bank_pack_v1` and `run_fidrec_pack_v1`, off for
`bright-function`, `evidence_processed_v2` and `run_case_decision_v1`. **Stop** if it differs, or if the script throws. **Report:** the commits, and the five
lines the script prints.

**6.2 Deno type check (read-only, before any deploy).** Deploying a function does not type-check it, so it is done
here, in the checkout, with Deno in Docker (`denoland/deno:2.1.4`):

```powershell
# Errors accepted as a known defect (Elena, 9 Dec): the same counts as main 1cbaf198, which production runs.
$accepted = [ordered]@{ "run_fidrec_pack_v1" = 0; "run_bank_pack_v1" = 0; "bright-function" = 0;
                        "evidence_processed_v2" = 24; "run_case_decision_v1" = 55 }
$differs = @()
foreach ($f in $accepted.Keys) {
  $out = docker run --rm -e NO_COLOR=1 -v "${Checkout}:/repo" -w /repo denoland/deno:2.1.4 deno check --node-modules-dir=none "supabase/functions/$f/index.ts" 2>&1 | Out-String
  $exit = $LASTEXITCODE
  $m = [regex]::Match($out, 'Found (\d+) errors?')
  $count = if ($exit -eq 0) { 0 } elseif ($m.Success) { [int]$m.Groups[1].Value } else { -1 }   # -1: failed without a count
  "{0}: exit {1}, {2} errors (accepted {3})" -f $f, $exit, $count, $accepted[$f]
  if ($count -ne $accepted[$f]) { $differs += $f }
}
if ($differs) { throw "deno check differs from the accepted counts: $($differs -join ', ')" }
```

**Elena's decision (9 Dec):** the two functions deploy as they are, as a known defect (15.11, accepted defect 7): the
type errors in `evidence_processed_v2` and `run_case_decision_v1` are the same as production's and are not fixed in
this release. **Expected:** `run_fidrec_pack_v1`,
`run_bank_pack_v1` and `bright-function` exit 0; `evidence_processed_v2` "Found 24 errors"; `run_case_decision_v1`
"Found 55 errors" (each line printed by the script above; agent, local, 9 Dec at `31340f7d`, twice). **Stop** on any
other count, more or fewer, or a failure with no count: the release commit would not be the one checked. **Report:**
the five lines the script prints (counts, not the source lines).

**6.3 The switch is off now.** Render → each service → Environment: `FIDREC_UPDATE_SECTIONS_ENABLED` is absent or
`false`. `supabase secrets list --project-ref yqqkkftfddxuxmpxwbcj` (names and digests only): either it is not listed
or its digest is `fcbcf165908dd18a9e49f7ff27810176db8e9f63b4352213741664245224f8aa` (the SHA-256 of `false`). The
digest of `true` is `b5bea41b6c623f7c09f1bf24dcae58ebab3c0cdd90ad966bc43a45b44867e12b`. **Stop** if it is on anywhere,
or listed with any other digest.

**6.4 Before-picture.** On the made-up case (below), generate the free evaluation, the bank pack and the FIDReC pack
and save the three PDFs outside the repo, under `$Work\before`.

The made-up case: signed in to staging as one of the CI test identities, a new case against the fictional "Kallang
Bank" with the synthetic documents from `pnpm exec tsx scripts/generate-synthetic-case-documents.ts --out
$Work\synthetic` (every page says it is synthetic). Never a real case, and never `userGolden`.

**6.5 Deploy (Elena's go).**
- Render, web then worker: Settings → Branch = `release/fidrec-update-2026-12-09-b`; then Manual Deploy → Deploy a
  specific commit → `31340f7d`. When each shows live, wait one minute. Then, signed in,
  `https://guidebuoy-staging-web.onrender.com/api/health/release` must show the commit
  `31340f7db3ff463ab9577688ad30cff3b95a6eed`; the worker's Events show the same commit. A 503 "AI model
  unavailable": **stop**.
- Edge functions, from the checkout:

Each function keeps the `verify_jwt` recorded in 6.1. `supabase/config.toml` sets none, and the CLI deploys with it
on unless told otherwise, so three take `--no-verify-jwt`:

```powershell
supabase functions deploy run_bank_pack_v1 --project-ref yqqkkftfddxuxmpxwbcj
if ($LASTEXITCODE -ne 0) { throw "Deploy failed: run_bank_pack_v1" }
supabase functions deploy run_fidrec_pack_v1 --project-ref yqqkkftfddxuxmpxwbcj
if ($LASTEXITCODE -ne 0) { throw "Deploy failed: run_fidrec_pack_v1" }
foreach ($f in "bright-function", "evidence_processed_v2", "run_case_decision_v1") {
  supabase functions deploy $f --no-verify-jwt --project-ref yqqkkftfddxuxmpxwbcj
  if ($LASTEXITCODE -ne 0) { throw "Deploy failed: $f" }
}
supabase functions list --project-ref yqqkkftfddxuxmpxwbcj -o json | Set-Content "$Work\functions-after.json"
```

**Expected:** each of the five shows a new version and an update time of now, with the same `verify_jwt` as in 6.1;
the other functions are unchanged. Edge function logs: no start-up error. Wait one minute before 6.6. **Report:** each
function's version and `verify_jwt`, before and after.

**6.6 Check, switch still off.** Generate the same three outputs on the same made-up case again, into `$Work\after`.
**Expected:** the same sections and headings in the same order as the before-picture; no new section, line or heading.
The wording the model writes may differ. A cited FSM-N08 or ABS 2025 media release shows its corrected name (step 3).

**Expected difference, switch off (Elena, 10 Dec): W-12, "the institution"** (`aa6aea0`, her rule of 30 Nov; in
`31340f7d`, not in `af196a3` or `fee7dcbe`, and not behind the switch). In both packs GuideBuoy's own words say "the
institution" where they said "the bank" or "the Complainant's bank", in the rules text, evidence lines, document names
and chronology. The bank pack addresses the institution as "you" ("I reported the scam to you"). The model's prose in
the FIDReC pack goes through the same replacement, so "the bank-account payments" written with a hyphen prints as "the
institution-account payments". Elena accepts that as the rule working as she asked; no fix is planned. Quotations,
"bank account", "bank statement", "bank transfer" and "bank card", and names with a capital Bank stay as written. The
screens keep "your bank". Production's step 6 check expects the same.

**Stop** on anything else. **Report:** the section headings of each, before and after.

**Undo (Elena's go only):** redeploy web and worker at the commit recorded in 6.1 (`fee7dcbe`; Settings → Branch back
to `main`, as recorded there), and the five functions from the copies downloaded in 6.1, each with its recorded
`verify_jwt`. A function that could not be downloaded: Elena decides from which commit.

## 7. The switch on — Elena's go

**These checks are the only proof** of the main path and of accepted defects 3 and 4 (Elena, 10 Dec): production makes
no purchase for this release and runs read-only checks only. 7.1, 7.2 and 7.3 are each done and reported in full.

**Before:** Elena has approved the "terms not held" lines (item 5 above). Without that approval, stop here.

Set `FIDREC_UPDATE_SECTIONS_ENABLED` to `true` in three places, to the same value: Render → `guidebuoy-staging-web` →
Environment, the staging worker → Environment (each save redeploys it), and the Edge Function secret:

```powershell
supabase secrets set FIDREC_UPDATE_SECTIONS_ENABLED=true --project-ref yqqkkftfddxuxmpxwbcj
supabase secrets list --project-ref yqqkkftfddxuxmpxwbcj
```

**Expected:** the secret is listed with digest `b5bea41b6c623f7c09f1bf24dcae58ebab3c0cdd90ad966bc43a45b44867e12b` (the
SHA-256 of `true`, as in 6.3); both Render services show `true` and have redeployed at `31340f7d`. When the last
of the three is live, wait one minute before any check. `pnpm check:env-set` is not a check here: it fails any env
file with the switch on, by design, until Elena changes that rule.

**The checks.** Three made-up cases, each a new case signed in as one of the CI test identities, never a real case and
never `userGolden`. Each FIDReC pack's flags are read with this query (the case's ID in place of the placeholder):

```sql
select r.report_json->'update_sections' is not null as has_sections,
       jsonb_array_length(coalesce(r.report_json->'update_flags', '[]'::jsonb)) as flags,
       (select jsonb_agg(jsonb_build_object('code', f->>'code', 'key', f->>'key', 'section', f->>'sectionId'))
          from jsonb_array_elements(coalesce(r.report_json->'update_flags', '[]'::jsonb)) f) as flag_list
from public.reports r
where r.case_id = '<case id>' and r.report_type = 'fidrec_pack_v1';
```

The flag list holds codes, document keys and section names only.

**The made-up documents for a named bank.** The generator writes its documents for the made-up "Kallang Bank". The
same documents under a real bank's name are written from a copy of it in the checkout (the copy's name must keep
`generate-synthetic-case-documents` in it; it is deleted afterwards and never committed). Every page still says it is
synthetic; the dates (October 2026) fall inside DBS's verified versions.

```powershell
$gen = Get-Content -Raw scripts\generate-synthetic-case-documents.ts
foreach ($b in "DBS", "OCBC") {
  $copy = "scripts\generate-synthetic-case-documents-$b.ts"
  $gen.Replace("Kallang Bank", "$b Bank").Replace("Kallang Everyday", "$b Everyday").Replace("Kallang Visa", "$b Visa") |
    Set-Content -NoNewline -Encoding utf8 $copy
  pnpm exec tsx $copy --out "$Work\synthetic-$b"
  if ($LASTEXITCODE -ne 0) { throw "Generator failed for $b" }
  Remove-Item $copy
}
if (git status --porcelain) { throw "Checkout is not clean" }
```

**Expected:** nine PDFs in each folder (tested by the agent on 9 Dec). For UOB, use "UOB" in place of "OCBC".

In the lines below, [bank] is the bank's name as the pack prints it: for a bank GuideBuoy knows, its name in the
institutions list ("DBS/POSB", "OCBC", "UOB"), whatever form the documents use; for any other, the name as the
documents give it.

**7.1 A DBS case.** A new case with the documents in `$Work\synthetic-DBS`. **Expected:** the pack prints the update's
sections; DBS's own terms in force on the payment dates are quoted under "What each framework says about customer
fault", with their headings ("DBS/POSB's …, version in force on [date], …:"); no "not held" line; `flags` = 0.
**Stop** on any flag or any "not held" line. (FSM-N13, accepted defect 2: a case against a payment service provider
prints no MAS notices section, heading included, and records one flag, `clause_not_held` for `mas.fsm-n13`; that is
not this case.)

**7.2 An OCBC or a UOB case (accepted defect 3).** A new case with the documents in `$Work\synthetic-OCBC` (or the UOB
ones). **Expected:**
- "What each framework says about customer fault" prints, once for each date: "[bank]'s terms in force on [date] are
  not held."
- "The conduct the records show, and what each document refers to" prints: "The institution's own terms in force on
  [date] are not held for that date."
- No clause of OCBC's or UOB's own terms is quoted anywhere.
- Every flag is `clause_not_held` with a key starting `ocbc.` (or `uob.`): their term requests are loaded but not
  confirmed. **Stop** on any other flag, or on a missing "not held" line.

**7.3 An alerts file (accepted defect 4).** A new case with the DBS documents of 7.1 plus the made-up file of alert
screenshots (`C:\guidebuoy-backups\page-limit-test\real-shape-v2`; made up, no real values). **Expected:** the upload
check classes the file as payment alert screenshots; under the table of "The institution's record of logins, devices
and alerts" the pack prints "The times in the screenshots of payment alerts are not shown: the file could not be read
in full."; no line of the record table is marked as from the screenshots. **Stop** on anything else, including a count
of payment alerts (that would mean the file was read, unlike every read of the proof of 9 Dec, and Elena decides).

**Report:** for each case, the section headings, the "not held" and alert lines as printed, and the query's row.

**Undo (Elena's go only):** set it to `false` in all three places and wait one minute. Cases read with it on keep their
fact checks and their confirmed facts (switch readiness tests, 8 Dec).

## 8. The IP database (optional for the first release) — Elena's go

Without it the "IP locations" section prints nothing (it is not a gap line). `scripts/ip-db/load-ip-db.ts` loads local
databases only; a hosted load is a separate step, written up when Elena wants it. If it is loaded, it is loaded before
step 9, so that the gate runs cover it. It does not go to production with this release unless Elena decides otherwise
(the production plan assumes it does not).

## 9. Three counted gate runs — Elena's go

On staging with the release commit deployed and the switch off in all three places, after 7.1b (route R2, Elena,
11 Dec; requirements 15.11), before Elena's walkthrough.
The rule is 12.65 as amended on 8 Dec: three counted runs on `31340f7d`, one after the other, at most six attempts. A
run is **void**, counted neither as a pass nor as a retry, only where its only failure is `ERR_NO_BUFFER_SPACE` or a
browser failing to start before the page loaded, with no product check failed anywhere. A run whose only failure is
the 0 px window, or a lost connection, counts as clean only under the conditions of 12.65 (the interrupted test, and
every test it stopped, pass in another run of the series; for a lost connection also the staging database log and
Render evidence). **Any other failure is real: stop, no rerun.**

Before the first run: the OpenAI organisation's remaining limit (shared with production) is read in the OpenAI
dashboard and reported; **stop** if it would not cover three runs and the walkthrough. Before each run: both OpenAI keys
answer; the saved test cases are refreshed (dry run, then applied) and the two
fixture secrets updated, as before the series of 8 Dec (12.70). The refresh uses the three CI test accounts in the
allowlist secret; never the gb.demo accounts (Elena, 11 Dec):

```powershell
pnpm exec tsx scripts/seed-harbor-staging-fixtures.ts --out-dir $Work\seed          # dry run: rolled back
pnpm exec tsx scripts/seed-harbor-staging-fixtures.ts --apply --out-dir $Work\seed  # only if the dry run was clean
```

Each run:

```powershell
gh workflow run harbor-release-gates.yml --ref release/fidrec-update-2026-12-09-b
gh run list --workflow harbor-release-gates.yml --branch release/fidrec-update-2026-12-09-b -L 1 --json databaseId,headSha,status
```

**Expected:** `headSha` is `31340f7db3ff463ab9577688ad30cff3b95a6eed`; the run ends `success`. **Stop** on a real
failure, two void runs in a row of the buffer kind, or a seventh attempt. The release branch must not move during the
series. **Report:** each run's ID, result and, for a void or conditionally clean run, its log saved under
`C:\guidebuoy-backups\gate-artifacts\<run id>\`.

## 10. Elena's walkthrough

Real packs on staging with the switch off (route R2, Elena 11 Dec): a case outside the SRF, a card case and an SRF
case. The made-up case below (L-56) is checked in the patch, with the switch on, not in this walkthrough:

- **A made-up investigation report with an SMS table** (the bank's report listing the SMS it sent: number, date and time
  with the year, and the words of each SMS; every value made up, no real card or identity number). Before upload, count
  its SMS lines (the rows of the table, not the heading). After the FIDReC pack is generated, count the lines of
  "The institution's record of logins, devices and alerts" that come from that report (entries such as "SMS sent" or
  "Alert sent"). **Report:** both counts, and whether the report was read as the institution's record or as a letter.
  A smaller count in the pack, with nothing printed to say so, is L-56; it is recorded and does not by itself stop the
  release (Elena, 9 Dec: first after the release, with U-27).

The release goes no further until she signs it off.

## Afterwards

Each step's result, time and commit go into the requirements file under a new 12.x entry. Production follows the same
steps with its own ledger, hashes and Elena's go for each.
