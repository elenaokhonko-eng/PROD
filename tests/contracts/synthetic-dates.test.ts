import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { dateChecks } from '../../supabase/functions/_shared/facts/dates'
import { FINAL_REPLY_TEN_DAYS_AGO, SYNTHETIC_PAYMENT_DATE, timelineDates } from '../e2e/helpers/synthetic-dates'

// Gate run 46474529377: the browser test dated the written complaint "60 days ago" while its story fixes the payment on
// 3 October 2026, so on 1 December the complaint came before the payment. Test dates follow the payment, not the calendar.

test('the story the browser tests tell is dated on the synthetic payment date', () => {
  assert.equal(SYNTHETIC_PAYMENT_DATE, '2026-10-03')
  assert.match(readFileSync('tests/e2e/helpers/fresh-account.ts', 'utf8'), /syntheticNarrative =\s*'On 3 October 2026 /)
})

test('the complaint and the final reply never need confirming, whatever day the run is on', () => {
  for (const today of ['2026-11-30', '2026-12-01', '2026-12-02', '2027-06-30', '2031-01-01']) {
    const { complaint, reply } = timelineDates(FINAL_REPLY_TEN_DAYS_AGO, new Date(`${today}T04:00:00Z`).getTime())
    const checks = dateChecks(
      {
        transactions: { label: 'confirmed', value: [{ date: SYNTHETIC_PAYMENT_DATE }] },
        reported_to_bank: { label: 'confirmed', value: { value: 'yes', date: SYNTHETIC_PAYMENT_DATE } },
        written_complaint_sent: { label: 'confirmed', value: { value: 'yes', date: complaint } },
        bank_reply: { label: 'confirmed', value: { status: 'rejected', date: reply } },
      },
      today,
    )
    assert.deepEqual(checks, [], today)
    assert.ok(complaint! > SYNTHETIC_PAYMENT_DATE && reply! >= complaint!, today)
  }
})

test('the upload test sends a picture with readable text, not a blank pixel', () => {
  const spec = readFileSync('tests/e2e/slice5.spec.ts', 'utf8')
  assert.doesNotMatch(spec, /tinyPng/)
  assert.match(spec, /buffer: await syntheticStatementImage\(page\)/)
  assert.match(readFileSync('tests/e2e/helpers/synthetic-image.ts', 'utf8'), /SYNTHETIC BANK STATEMENT/)
})
