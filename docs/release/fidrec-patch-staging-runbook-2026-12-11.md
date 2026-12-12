# FIDReC patch: staging runbook (the switch on, the checks moved from the update, the three-run gate)

Prepared 11 Dec 2026 by the agent (gb-assess-0a) on `fix/fidrec-patch-story-dates`, from Elena's decisions of 11 Dec
(route R2, requirements 15.11); completed 12 Dec with the patch as built (P-1, Fix A, and the checking reads). It follows the update's staging runbook
(`fidrec-update-staging-runbook-2026-12-08.md`): the same three rules, the same setup and helpers, the same staging
project. Where this runbook says "as in the update's runbook", that runbook's text applies word for word.

**Not started until:** the FIDReC update (`31340f7d`) is in production, and Elena has given her go for the patch's
release branch. Nothing here runs before that. The patch has no migration and no corpus load.

**Who does what.** The operator (agent 1) runs every step; the agent checks each result against the patch's release
commit; Elena gives the go. **Three rules for every step**, as in the update's runbook: a step marked **Elena's go**
waits for her go in her own words; **Report** sends the named output, word for word (never a key, a connection
string or case data), and the next step waits for the agent's check; **Stop** means run nothing more, change nothing
back, report.

Staging project: `yqqkkftfddxuxmpxwbcj`. Web `guidebuoy-staging-web`, and the staging worker.

## What the patch changes

| Item | What it does | Switch |
|---|---|---|
| Story payments, fix (a) | In the story only, a payment whose quote the model reworded is kept by the sentence holding its amount (whole amount, never a sentence stating a total). (`68a39b70`) | on and off |
| Story dates, prompt line | Both prompts: "A payment's date: where the payment's own sentence gives no date, use the date an earlier sentence gives for these events." (`ec442fcc`) | on and off |
| Story dates, Fix A (P-1) | Where no disputed payment has a date, the update's rules are read as they stood on the confirmed discovery date, and the FIDReC pack says once, first under "The institution's duties and what the records show": "The payment dates are not confirmed by a statement. The rules below are read as they stood on [date], the date the Complainant discovered the scam." A payment's own date is never filled; card scheme rows keep "The records provided do not show the date of this payment …". The bank pack needs no sentence (Elena, 12 Dec). (`ec442fcc`, `ad952877`) | on |
| Card line | Both prompts: "A card payment's date: use the date the card was charged, not the posting date." (`92d8b56f`) | on and off |
| `fact-extract-v3.1` | The switch-off prompt is labelled v3.1 (main's v3 with the card line and the prompt line). Every case is read once more on its next read after the deploy (model cost). (`1e53e2ec`) | off |
| L-56 | An institution's record (`bank_access_record`) not read in full is left out, and the record table says: "The events listed in the institution's report are not shown: the report could not be read in full." (`f3b5e59a`) | on |
| Story-only gate test | `paid-pack-journeys.spec.ts`: the FIDReC pack bought first on a fresh CI account, a made-up story whose date is only in an earlier sentence, no dated answer, the statement's rows not ticked. Checks the confirmed payment is dated 3 Oct 2026 and, switch on, that no update flag was read without a date. (`6bba12f6`) | on and off (gate) |

**The proof, 12 Dec** (made-up Kallang Bank story, `gpt-6-luna`, the staging key never shown; outputs in
`C:\guidebuoy-backups\proof-story-dates-2026-12-12`, outside the repo; US$0.0468 for 100 reads). A date only in an
earlier sentence than the payment: before the prompt line, v4 dated 5 of 10 reads and v3.1 4 of 10 (the original v3,
without the card line, 10 of 10); with it, 10 of 10 for both. A date in the payment's own sentence: 10 of 10 in every
run. Three of the 40 checking reads kept 2 or 3 of the story's 4 payments: the model returned all 4, and a quote it had
reworded ("a charge of S$350 was made", where the story says "two charges of S$350 and S$250 were made") was not
found in the story, so the reading left that payment out (1 of the first 40 reads; 0 of 20 under the original v3).
Fix (a) (Elena, 12 Dec; `68a39b70`): in the story, a quote not found is kept by the first sentence that holds the
payment's amount and states no total, and that sentence is the quote. The 40 checking reads on `ad952877`: every read
4 payments, all dated (US$0.0193; the model reworded no quote in that run). The four earlier reads that had lost
payments, parsed again with fix (a): 4 payments each, all dated.

## Before anything is changed

1. **Staging is free** (Elena says so).
2. **The patch's release commit** `<patch commit>` on branch `<patch release branch>`, cut by the agent with Elena's go
   after the update is in production. Every file below comes from a clean checkout of it (setup as in the update's
   runbook, with `$Release` set to it).
3. **It contains production's live commit** (the check of item 4 in the update's runbook, unchanged). **Stop** if not.
4. **Staging runs the update now:** web and worker live on `31340f7d` (or the commit production runs), switch off in
   all three places (digest of `false`: `fcbcf165908dd18a9e49f7ff27810176db8e9f63b4352213741664245224f8aa`).
   **Report:** both commits and the digest.
5. **OpenAI.** The organisation's remaining limit is read before step 4 and reported. The v3.1 re-read and the v4
   re-read each read every case on staging once more as it is opened.

## 1. Record what staging runs (read-only, for undo)

As in the update's runbook 6.1: the live commit and branch of web and worker, and the functions to be deployed,
downloaded to `$Work\functions-before-patch` with their versions and `verify_jwt`. The agent lists the functions to
deploy at the cut: every function whose imports include a file the patch changes (expected:
`run_fidrec_pack_v1` and `run_bank_pack_v1`). **Report:** the commits, the functions' versions and `verify_jwt`.

## 2. Deno type check (read-only)

As in the update's runbook 6.2, for the functions listed in step 1. **Expected:** the same counts as accepted for the
update (0 for `run_fidrec_pack_v1` and `run_bank_pack_v1`). **Stop** on any other count.

## 3. Deploy the patch, switch off — Elena's go

Web then worker on `<patch commit>`; each live, wait one minute; signed-in `/api/health/release` shows the commit.
Then the functions of step 1, each with its recorded `verify_jwt`. **Report:** the commits and versions.

**Check, switch off.** A new made-up case (Kallang Bank documents from the generator, signed in as a CI test
identity, never `userGolden`): free evaluation and FIDReC pack. **Expected:**
- the fact readings carry `prompt_version` `fact-extract-v3.1` (query: `select distinct prompt_version from
  case_fact_candidates where case_id = '<case id>'`);
- the story's payments are dated (the prompt line reaches the switch-off prompt too);
- the card statement's two rows are dated 2 Oct 2026 (the day charged), not 3 Oct (posting), and the two date-check
  questions the posting date caused in the update's 7.1b are not asked;
- the packs' sections and headings as in the update's 6.6 after-picture.

**Stop** on anything else. **Undo (Elena's go only):** web, worker and functions back to what step 1 recorded.

## 4. The switch on — Elena's go

Set `FIDREC_UPDATE_SECTIONS_ENABLED` to `true` in all three places, as in the update's runbook step 7. **Expected:**
secret digest `b5bea41b6c623f7c09f1bf24dcae58ebab3c0cdd90ad966bc43a45b44867e12b`, both services redeployed at
`<patch commit>`; wait one minute. Each pack's flags are read with the query in the update's runbook step 7.

## 5. The checks, switch on

Each on a new made-up case, signed in as a CI test identity. **Report** for each: the section headings, the lines
named below as printed, and the flag query's row.

**5.1 A DBS case, story and statements (the main path).** The documents in `$Work\synthetic-DBS`, the bank and card
statement rows ticked as the product intends. **Expected:** every payment from the story and the answers has a date
(the fix); card rows dated 2 Oct; DBS's terms in force on the payment dates quoted; no "not held" line; flags = 0.
**Stop** on any flag or any undated payment.

**5.2 A story-only case (no statement).** The same story, no documents. **Expected:** every story payment dated
2 Oct 2026 (the prompt line); no "Fix A" sentence (the payments are dated); no flag whose date is empty (the flag
query's `on_date`). **Stop** on an undated payment. **Report** in full.

**5.2b A story with no payment date at all (Fix A, P-1).** A new made-up case: the story of 5.2 with every date
taken out, the date found out given as 2 Oct 2026 where the app asks for it, no documents. **Expected:**
- the payments undated in the confirmed facts;
- the FIDReC pack prints, once and first under "The institution's duties and what the records show": "The payment
  dates are not confirmed by a statement. The rules below are read as they stood on 2 October 2026, the date the
  Complainant discovered the scam.";
- the update's sections print, the rules quoted as in force on 2 Oct 2026, and no flag whose date is empty;
- a card payment, if any, keeps "The records provided do not show the date of this payment, so no edition of
  [scheme]'s rules is set beside it.";
- the bank pack prints no Fix A sentence.

**Stop** on the sentence printed twice, on a payment given the discovery date, or on a flag with no date.
**Report** in full.

**5.3 An OCBC or UOB case (moved from the update's 7.2, accepted defect 3).** As written in the update's runbook 7.2,
unchanged: the "terms in force on [date] are not held" lines, no OCBC or UOB clause quoted, every flag
`clause_not_held` with a key starting `ocbc.` (or `uob.`). **Stop** on any other flag or a missing line.

**5.4 An alerts file (moved from the update's 7.3, accepted defect 4).** As written in the update's runbook 7.3,
unchanged: the pack prints "The times in the screenshots of payment alerts are not shown: the file could not be read
in full." and no record line is marked as from the screenshots. U-27 is not in the patch. **Stop** on anything else,
including a count of payment alerts.

**5.5 L-56, the count on a made-up report (moved from the update's step 10).** A made-up investigation report with
an SMS table (number, date and time with the year, the words of each SMS; every value made up, no real card or
identity number). Before upload, count its SMS lines (the table's rows, not the heading). **Expected**, one of:
- read in full: the record table lists the same number of entries from it ("SMS sent" or "Alert sent"), and the L-56
  sentence does not print; or
- not read in full: no entry from it in the record table, and under the table: "The events listed in the
  institution's report are not shown: the report could not be read in full."

**Stop** on a smaller count with no sentence (L-56 not fixed), or on the sentence with every line listed. **Report:**
both counts, and whether the report was read as the institution's record or as a letter.

## 6. Three counted gate runs, switch on — Elena's go

The rule is 12.65 as amended on 8 Dec, word for word as in the update's runbook step 9: three counted runs on
`<patch commit>`, one after the other, at most six attempts; void and clean-only-if kinds as there; **any other
failure is real: stop, no rerun.** Before each run: both OpenAI keys answer (signed-in `/api/health/release` 200), the
saved test cases are refreshed (dry run, then applied) and the two fixture secrets updated. The refresh uses the three
CI test accounts in the allowlist secret; never the gb.demo accounts (Elena, 11 Dec). The story-only gate test needs
no saved case: it makes its own fresh account and Stripe test payment, and runs once per release commit (the
`chromium-1440` project, paid stages on), with the other paid-pack journeys.

```powershell
gh workflow run harbor-release-gates.yml --ref <patch release branch>
gh run list --workflow harbor-release-gates.yml --branch <patch release branch> -L 1 --json databaseId,headSha,status
```

**Expected:** `headSha` is `<patch commit>`; the run ends `success`, the story-only test among the passed. The release
branch does not move during the series.

## Undo (Elena's go only)

The switch to `false` in all three places, wait one minute; then web, worker and functions back to step 1's record.
Cases read with v3.1 or v4 keep their readings; reading them again under the update's prompts is a model cost Elena
decides on.

## Open (Elena's decisions before the patch's release commit is cut)

1. Decided 12 Dec: reworded quotes, fix (a), built; the bank pack needs no Fix A sentence.
2. **`deno check`** was not run by the agent: Deno is not installed on its machine. Step 2 runs it before deploying.

## Afterwards

Each step's result, time and commit go into the requirements file under a new 12.x entry and the patch's staging log.
Production follows with its own plan and Elena's go for each step.
