# Confirmations

A person's record that they checked part of the standards corpus. The loader and the seed step only write drafts;
`scripts/standards/confirm.ts` turns these records into verified versions, dependant reviews and approved statements.

One file per person per sitting: `<date>-<name>.json`.

```json
{
  "by": "Name of the person who checked",
  "at": "2026-11-25T17:48:00+08:00",
  "versions": [
    { "manifest": "<file in ../manifests>", "content_sha256": "<the manifest's>", "clauses_sha256": "<see below>", "note": "optional" }
  ],
  "statement_reviews": [
    { "manifest": "<file>", "statement_key": "<key>", "revision": 1, "text_sha256": "<sha256 of the statement text>", "outcome": "unchanged" }
  ],
  "rule_reviews": [
    { "manifest": "<file>", "rule_id": "<id in standard_rule_citations>", "outcome": "unchanged" }
  ],
  "statements": [
    { "statement_key": "<key>", "revision": 1, "text_sha256": "<sha256 of the statement text>", "clauses_as_of": "2026-11-25" }
  ]
}
```

- `versions`: the stored text of every clause matches the source, and the dates are right.
- `statement_reviews`, `rule_reviews`: the statement or server rule was read against that version's wording of the
  clauses it rests on. `outcome` is `unchanged`, `reworded` or `retired`. The database will not verify a version until
  every statement (drafts included) and rule resting on a clause it changes has one.
- `statements`: the statement is approved as written. Every clause it rests on must be in a verified version in force
  on `clauses_as_of`.

A record names content by hash. `clauses_sha256` is the sha256 of the manifest's `clause_key:text_sha256` lines,
sorted and joined by a newline (`clausesSha256` in `scripts/standards/confirmations.ts`). If a manifest or a
statement's wording changes afterwards, the record no longer covers it: it is reported as stale and skipped, and
`tests/contracts/standards-confirmations.test.ts` fails until the record is renewed or removed in the same change.

Only the person named in `by` decides what goes in a record. An agent may write the file from that person's stated
result (for example the confirmation workbook); it never adds a line the person did not give.

```
npx tsx scripts/standards/confirm.ts                      # what is ready and what each item is waiting on
npx tsx scripts/standards/confirm.ts --psql "<command>"   # apply to a database on this machine; any other host is refused
npx tsx scripts/standards/confirm.ts --sql-out <file>     # write the SQL; a hosted database only with Elena's OK
npx tsx scripts/standards/confirm.ts --require-ready      # also fail while any recorded item is still waiting
```

The command fails, and writes or applies nothing, while any record is malformed, contradicts another or is stale.
`scripts/standards/seed.ts --psql` applies the records after seeding, so a reloaded database gets its confirmations
back (load every confirmed version first; `--no-confirm` leaves the step out).

Card scheme statements (`seeds/statements/schemes`) are seeded as drafts (U-7). Each counts for an edition only where
a `statement_reviews` entry names that edition, even where the edition changes none of its clauses, so a card scheme
version waits on every statement resting on a clause it holds. `load.ts --sheet-dir` writes, beside each edition's
verification sheet, a `.statements.html` sheet setting each statement beside its clauses.

## Not in use

`../not-in-use.json` lists the statements and term requests the platform has set aside because no pack section reads
them (Elena, 1 Dec 2026). They are not loaded, no version waits on them, and a record that answers one stops the run.
The mark is not a person's review, and it is not `retired`, which is a review's answer. `confirm.ts` lists them as
`NOT IN USE`. To bring one back into use, remove its line; it then waits for its confirmation and reviews as usual.

## Bank term requests (approval C-2)

`scripts/standards/seed.ts` loads the DBS requests only, once their documents are loaded (run it again after the
manifests). OCBC and UOB requests are not loaded yet; their versions wait in the plan all the same.

Two steps, both a person's:

```json
{
  "term_confirmations": [
    { "institution": "<code>", "product": "<product>", "purpose": "<purpose>", "request_sha256": "<see below>",
      "outcome": "uses_undefined", "term": "negligence",
      "clauses": [{ "manifest": "<file>", "clause_key": "<key>", "text_sha256": "<the manifest's>" }] }
  ],
  "term_reviews": [
    { "manifest": "<file>", "institution": "<code>", "product": "<product>", "purpose": "<purpose>",
      "clauses_sha256": "<the version's>", "outcome": "unchanged" }
  ]
}
```

1. `term_confirmations`: what the terms say for that request: `defines` or `uses_undefined` (with the term), or
   `not_used`, and the clauses read. Those clauses become the request's clauses. Where no clause was found, `outcome`
   is `not_used` and `clauses` is empty. A `wallet_provisioning` request also records
   `wallet_waiting_period_stated`, `wallet_waiting_period_hours` (only if stated), `wallet_authentication_required`
   and, if the page gives one, `wallet_applies_from`. `request_sha256` is `termRequestSha256` of the seed row.
2. `term_reviews`: the confirmed request was read against one version. A version is refused while a request resting
   on it has no review, or its request is not confirmed. A later version is asked again only where it changes one of
   the confirmed clauses (every change, where no clause was found).

A changed request, clause or manifest makes the record stale, as for statements.

Not covered yet:
- A reworded statement. "Change" needs a new revision in the seed file first; the old revision's review is then
  recorded as `reworded` and the new revision is approved on its own.
- A changed confirmation of a request already confirmed in a database is not applied over it; the run says so.
