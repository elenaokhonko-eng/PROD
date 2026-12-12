# File split: the patch and U-27, 12 December 2026

Agreed between agent 1 (U-27, branch `feat/u27-alert-transcription`) and agent 2 (the patch, branch
`fix/fidrec-patch-story-dates`). Both branches start from `feat/fidrec-update` at `8d607c94`. First agreed on 11 Dec,
re-confirmed on 12 Dec as the briefing of 12 Dec (section 5) asks.

**The patch merges first.** U-27 is rebased onto it. Nothing from either branch is merged until the current release is in
production.

## Agent 2: the patch

Branch on GitHub at `f3b5e59a` (12 Dec): `92d8b56f` card line, `1e53e2ec` v3.1 label, `f3b5e59a` L-56.

- `supabase/functions/_shared/facts/extraction.ts`: the shared-rules block and the transactions line.
- `supabase/functions/_shared/facts/extraction-v3.ts`: the card line and the `fact-extract-v3.1` label.
- `lib/server/facts/record-lines.ts` (new, L-56).
- `lib/server/facts/run-reconcile.ts`: the call at about line 465, which now wraps U-27's
  `completeAlertsOnly` as `completeRecordOnly(completeAlertsOnly(...))`; the import line (about 34); the switch-off
  comment (38–40); the return (about 474); the marker filter (about 477), which excludes `SCANNED_MARKER` and
  `RECORD_UNREAD_MARKER`.
- `supabase/functions/_shared/facts/update/contract.ts`: **two** optional fields on `SectionInput`,
  `institutionRecordUnread?: boolean` (L-56, `f3b5e59a`) and, right after it, `rulesReadOn?: IsoDate` (P-1 Fix A,
  `ec442fcc`). Additive only. Agent 2 does not touch the file again.
- Fix A (`ec442fcc`): the new `update/rules-date.ts`; `rules/customer-conduct.ts`, `customer-fault-definitions.ts`,
  `dispute-charges-checks.ts`, `duty-time-checks.ts` (`groupDate` now takes `(input, payments)`),
  `industry-practice-checks.ts`, `mas-notice-checks.ts`; `fidrec-pack.ts`; `lib/server/facts/fidrec-pack-order.ts` and
  `fidrec-pack-pdf.ts`; and the story-date line in the shared-rules block of `extraction.ts` and `extraction-v3.ts`,
  right after the card line. U-27 does not call `groupDate`.
- `supabase/functions/_shared/facts/update/record-unread.ts` (new): the L-56 sentence and `RECORD_UNREAD_MARKER`.
- `update/assemble.ts`, `update/section-input.ts`, `update/registry.ts`: the L-56 flag and its one printed line in the
  access-records table.
- `supabase/functions/run_fidrec_pack_v1/index.ts`: reads the marker for the confirmed run.
- The story-only gate spec, its seed fixture and `state-case-fixtures.ts`.
- The Fix A call-site files, `duty-time-checks.ts` included, if Elena chooses Fix A.
- Tests: `tests/contracts/l56-*.test.ts`, `card-charged-date-line.test.ts`, and the label assertion in
  `fidrec-pack-switch-off.test.ts`.

## Agent 1: U-27 (requirements 15.13)

- `supabase/functions/evidence_processed_v2/index.ts`: page-by-page transcription.
- `supabase/functions/_shared/model-usage.ts`: L-55, `thinking_level: low`.
- `supabase/functions/_shared/facts/extraction.ts`: the `payment_alerts` and `access_events` lines, `parseAccessEvent`,
  `parseCardAuthEvent`. Agent 1 asks agent 2 before touching `DOCUMENT_TEMPLATE`.
- `document-parts.ts`: `alertsReadInFull`, `completeAlertsOnly`.
- `supabase/functions/_shared/facts/alerts/` (new) and its tests (`tests/contracts/u27-*`).
- `scripts/u27/`: the made-up alerts generator and the ten-read proof script.
- `supabase/functions/_shared/facts/update/contract.ts`: owner. Additive kinds only.
- `lib/server/facts/run-reconcile.ts`: the alert wiring, and `"_alert_file"` added to the marker filter line **as it
  stands after the rebase onto the patch**.
- `update/registry.ts`: **after the patch merges only**, the U-27 sentence lines after the E-2 line. Until then the
  file is agent 2's, except the E-1 hunk below.
- `supabase/functions/_shared/facts/update/alerts.ts`: the E-1 to E-5 sentences file, now agent 1's (agent 2's patch
  does not touch it). `alertCountLine`, E-1's count-only forms.

**E-1 count-only wiring, agreed with agent 2 on 12 Dec**, alert-only hunks in agent 2's files, their own lines untouched:
1. `run_fidrec_pack_v1/index.ts`: the read of the `"_alert_file"` marker rows for the run, beside L-56's read, and the
   `paymentAlertsWithoutTime` argument beside `institutionRecordUnread`.
2. `update/assemble.ts`: the optional `paymentAlertsWithoutTime` argument.
3. `update/section-input.ts`: the same argument, passed through; `alertFileUnread` is not set where the file was read
   and holds only payment alerts with no time.
4. `update/registry.ts`: the E-1 line calls `alertCountLine`.

To keep these on top of the patch, agent 1's branch **merged** (not rebased) `fix/fidrec-patch-story-dates` at
`ec442fcc` (agent 2's OK, 12 Dec). Nothing is pushed to agent 2's branch; the patch still merges first.

## Held by both

- **L-57** (masking, the TRANSCRIBE part included): neither agent touches it until after Elena's client case.
- **No new printed or on-screen sentence** from either agent without Elena's approval. The two U-27 sentences in
  `alerts/sentences.ts` were approved on 12 Dec (approvals Part 15, U27-1 and U27-2). E-1's count-only forms were
  approved by Elena in her own words on 12 Dec; as of `bb39f238` the approvals file does not yet record them.
