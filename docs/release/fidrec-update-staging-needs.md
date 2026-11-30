# What the FIDReC update needs on staging

Written 30 Nov 2026 for Elena. Nothing here has been run or changed. Every migration, deploy, data load and setting needs her go.

**Compared:** branch `merge/fidrec-update-build1`, with Build 2, against the head of #121 (`ec84f58`). On 30 Nov the upload times of staging's functions fitted `aa73215`, not yet `ec84f58`: #121's own deploy comes first.

**How staging was checked (read-only):** function list, secret names and schema names through the Supabase CLI. The web service's settings on Render were **not** checked.

## 1. Migrations (7, none on staging)

None of the tables or database functions they create is in staging's schema. Apply in this order.

| Migration | What it adds |
|---|---|
| `20261201120000_standards_corpus.sql` | The versioned corpus: documents, versions, clauses, statements |
| `20261202120000_standards_review_links.sql` | Institution codes and review links |
| `20261203120000_standards_statement_exclusions.sql` | Statements saying a paragraph does not apply to a payment type |
| `20261204120000_standards_as_of_rule.sql` | Which date a document is read for |
| `20261204120100_standards_published_pages.sql` | A bank's published web page as its own document kind |
| `20261204120200_case_ip_locations.sql` | The IP database and each case's lookups |
| `20261205120000_standards_clause_nearest.sql` | "Nearest version held" read. Its header says it needs Elena's approval before it is merged or applied anywhere |

These are dated 1 to 5 December. Any migration written for `main` from 1 December on must not be given a date that sorts between or after them without checking the order first.

## 2. Supabase functions to deploy (4 of 10)

| Function | Why |
|---|---|
| `evidence_processed_v2` | Three new document types, with the switch on |
| `bright-function` | Shared facts code changed |
| `run_bank_pack_v1` | The bank pack's new lines |
| `run_fidrec_pack_v1` | The new sections, police investigation, sources |

The other six bundle no changed file. No new function.

## 3. Web app and worker

Deploy the web app from the merged commit (fact reading, the device question, the pack PDFs, the data export). The worker does not read the switch; deploy it with the web app so both run one commit.

## 4. Settings

| Setting | Where | Value | State on staging |
|---|---|---|---|
| `FIDREC_UPDATE_SECTIONS_ENABLED` | Supabase function secret | `true` | Not set |
| `FIDREC_UPDATE_SECTIONS_ENABLED` | Render web service | `true`, same as above | Not checked |

- Both must hold the same value. Anything but `true` is off.
- `scripts/check-env-set.ts` reports **FAIL** when it is on, by design, until you decide otherwise.
- Turning it on makes **every existing case be read again** on its next visit (model cost), and confirmed facts can reopen.
- `IP_DB_DATABASE_URL`, `IP_DB_DATA_DIR` and `STANDARDS_PDFTOTEXT` are for the loading scripts on your machine, not for staging services.

## 5. Data to load (a person does this; the scripts refuse a hosted database)

After the migrations.

| Step | What | Notes |
|---|---|---|
| 1 | Institutions, statement drafts and rule citations, without confirming yet | `scripts/standards/seed.ts --no-confirm --sql-out`. **First:** bank documents are refused until their institution exists. It does not load bank term requests |
| 2 | Standards documents: 69 manifests, as drafts | `scripts/standards/load.ts ... --sql-out`. All 69 source files are present in `C:\guidebuoy-backups\standards-sources`, and all loaded into a local database on 30 Nov |
| 3 | Your recorded confirmations | `scripts/standards/confirm.ts --sql-out` |
| 4 | IP database | `C:\guidebuoy-backups\ip-data\2026-11\build\` (`ip-db.csv`, `ip-db.meta.json`). December's edition is due from 1 Dec |

No embeddings are needed: the "Standards" by retrieval section prints nothing today.

**Before the switch is turned on (requirement U-13):** `scripts/standards/check-coverage.ts --sql-out <file>` writes a read-only query. Run it on that environment's database. Any row is a gap, and the switch stays off while there is one. See `fidrec-update-corpus-gaps.md`.

## 6. Decide before loading: what can be verified today

`confirm.ts` with no option, on this branch:

- **Regulator documents:** 15 ready, **5 waiting for your review of server rules.**

| Waiting document | Rules to review |
|---|---|
| ABS card code | `srf.card_rules` |
| MAS/IMDA Response to Consultation | `srf.other_remedies`, `srf.telco_sms` |
| E-Payments User Protection Guidelines | `srf.other_remedies` |
| Shared Responsibility Framework Guidelines | `srf.other_remedies`, `srf.telco_sms` |
| FIDReC Terms of Reference | `fidrec.earliest_filing_days_after_complaint`, `fidrec.excluded_under_investigation` |

- **Statements:** 4 ready, 29 waiting, nearly all on those documents.

Loaded as things stand, much of the new sections would say a paragraph "is not held in a verified version", the bank pack's E-Payments lines would not print, and the police investigation section would print without citing FIDReC's Rule 5 in its sources list.

## 7. To go back

Set the switch to anything but `true` on both places, then redeploy the earlier web commit and the four functions. The migrations only add objects and can stay.
