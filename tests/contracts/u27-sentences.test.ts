// U-27 (requirements 15.13, "What prints"): the two proposed sentences are not approved (Elena, 11 Dec). They are built
// as placeholders, marked so that none can reach a customer unnoticed. Made-up values only.

import assert from 'node:assert/strict'
import test from 'node:test'
import { alertFileLines, PLACEHOLDER_MARK, U27_PLACEHOLDER_SENTENCES } from '../../supabase/functions/_shared/facts/alerts/sentences.ts'

const marker = (over: Record<string, unknown> = {}) => ({
  used: true, reason: null, cut_off: 0, no_time: 0, stitched: 0, by_kind: {}, statement_check: null, ...over,
})

test('both proposed sentences are listed, each marked as a placeholder awaiting approval', () => {
  assert.equal(U27_PLACEHOLDER_SENTENCES.length, 2)
  for (const s of U27_PLACEHOLDER_SENTENCES) {
    assert.equal(s.approved, false)
    assert.ok(s.render(3).startsWith(PLACEHOLDER_MARK))
  }
  assert.match(PLACEHOLDER_MARK, /NOT APPROVED/)
})

test('cut-off messages: the placeholder line prints with the count when any message was cut off', () => {
  assert.deepEqual(alertFileLines(marker({ cut_off: 2 })), [`${PLACEHOLDER_MARK} 2 messages are cut off at the edge of a screenshot and are not counted.`])
  assert.deepEqual(alertFileLines(marker()), [])
})

test('no statement gives the year: the placeholder line prints in place of E-2', () => {
  assert.deepEqual(alertFileLines(marker({ used: false, reason: 'no_year' })), [
    `${PLACEHOLDER_MARK} The times in the screenshots of payment alerts are not shown: the messages carry no year, and no statement in the case gives one.`,
  ])
})

test('any other reason a file is not used leaves the approved E-2 line to the existing code', () => {
  for (const reason of ['page_not_transcribed', 'time_unreadable', 'entry_refused']) {
    assert.deepEqual(alertFileLines(marker({ used: false, reason })), [], reason)
  }
})
