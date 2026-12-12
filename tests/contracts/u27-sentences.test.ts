// U-27 (requirements 15.13, "What prints"): the two sentences of the U-27 release, approved by Elena on 12 Dec 2026
// (approvals Part 15, U27-1 and U27-2), placeholder mark removed. Made-up values only.

import assert from 'node:assert/strict'
import test from 'node:test'
import { alertFileLines, U27_SENTENCES } from '../../supabase/functions/_shared/facts/alerts/sentences.ts'

const marker = (over: Record<string, unknown> = {}) => ({
  used: true, reason: null, cut_off: 0, no_time: 0, payment_alerts_no_time: 0, stitched: 0, by_kind: {}, statement_check: null, ...over,
})

test('both sentences are approved and carry no placeholder mark', () => {
  assert.equal(U27_SENTENCES.length, 2)
  for (const s of U27_SENTENCES) {
    assert.equal(s.approved, true)
    assert.doesNotMatch(s.render(3), /PLACEHOLDER|NOT APPROVED/)
  }
})

test('cut-off messages: the approved line prints with the count, one form for every count (approvals U27-1)', () => {
  assert.deepEqual(alertFileLines(marker({ cut_off: 2 })), ['2 message(s) are cut off at the edge of a screenshot and are not counted.'])
  assert.deepEqual(alertFileLines(marker({ cut_off: 1 })), ['1 message(s) are cut off at the edge of a screenshot and are not counted.'])
  assert.deepEqual(alertFileLines(marker()), [])
})

test('no statement gives the year: the approved line prints in place of E-2', () => {
  assert.deepEqual(alertFileLines(marker({ used: false, reason: 'no_year' })), [
    'The times in the screenshots of payment alerts are not shown: the messages carry no year, and no statement in the case gives one.',
  ])
})

test('any other reason a file is not used leaves the approved E-2 line to the existing code', () => {
  for (const reason of ['page_not_transcribed', 'time_unreadable', 'entry_refused']) {
    assert.deepEqual(alertFileLines(marker({ used: false, reason })), [], reason)
  }
})
