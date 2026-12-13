# FIDReC update: what the corpus is missing (U-13, 30 Nov 2026)

`scripts/standards/check-coverage.ts` lists every clause and statement a section of the update can cite and reads each on every date it can be read for. It must find nothing before the switch is turned on in an environment.

The figures below are the same from the repository's seed and from a throwaway local database seeded with the real files. Dates checked: 16 Dec 2024 to 30 Nov 2026.

| Missing | Before PR #128 | Now, with #128 (the five rule reviews) merged |
|---|---|---|
| Clauses | 78 | 18 |
| Statements | 43 | 14 |
| Bank term requests not confirmed | 66 of 66 | 66 of 66 |

## What is still missing

| Group | Count | What it needs |
|---|---|---|
| Visa and Mastercard clauses | 16 | The card scheme versions recorded as verified (waits for the U-7 loader) |
| Visa and Mastercard statements | 14 (all of them) | The U-7 loader and your review per edition |
| `mas.circular.mpi_anti_scam` | 1 | **Not in the corpus at all.** Read for an e-wallet licensee (major payment institution) |
| `mas.fsm-n13` | 1 | **Not in the corpus at all.** Read for a payment system licensee |
| Bank term requests | 66 | Confirmation and review (U-7). See the tag problem in the U-7 design |

## Before #128

The Shared Responsibility Framework Guidelines, the E-Payments User Protection Guidelines, the Response to Consultation, the ABS card code and FIDReC's Terms of Reference were not verified, so nearly every clause and statement was missing.

## Assumptions to confirm

1. **Earliest event date.** The check starts at 16 Dec 2024. A payment before that date is not checked. Use `--from` for another date.
2. **Read dates.** E-Payments Section 8 and the fraud surveillance duty are read from 16 Jun 2025; the ABS release from 17 Feb 2025; FIDReC's Rule 5 and MAS's written replies on the day the pack is generated.
3. **Cards.** The check asks for each card scheme clause on every date. The pack can fall back to the nearest edition held, with a line saying so; the check does not count that as covered.

## How to run it

```
npx tsx scripts/standards/check-coverage.ts                      # the repository's seed
npx tsx scripts/standards/check-coverage.ts --psql "<command>"   # a database on this machine
npx tsx scripts/standards/check-coverage.ts --sql-out <file>     # a read-only query for a hosted database
```

The same check is a test (`tests/contracts/corpus-coverage.test.ts`). **It fails today, on purpose.**
