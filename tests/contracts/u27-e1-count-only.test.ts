// U-27.7 (requirements 15.13, "Messages with no time of their own"): E-1 where some or all payment alerts carry no time,
// such as card alerts. Count-only forms approved by Elena on 12 Dec 2026, word for word. E-1 for timed alerts only stays
// as approved (approvals Part 9). Made-up values only.

import assert from 'node:assert/strict'
import test from 'node:test'
import { alertCountLine, alertCountSentence } from '../../supabase/functions/_shared/facts/update/alerts.ts'

const at = (t: string) => `<${t}>`
const timed = { count: 3, first: '2026-10-02T10:02:00+08:00', last: '2026-10-02T10:05:00+08:00' }

test('every payment alert carries a time: E-1 as approved, unchanged', () => {
  assert.equal(alertCountLine(timed, 0, at), alertCountSentence(timed, at))
  assert.equal(alertCountLine(timed, 0, at), 'The screenshots of payment alerts hold 3 payment alerts, the first at <2026-10-02T10:02:00+08:00> and the last at <2026-10-02T10:05:00+08:00>.')
})

test('some timed, some not: the total, then how many carry a time and the first and last of those', () => {
  assert.equal(alertCountLine(timed, 1, at),
    'The screenshots of payment alerts hold 4 payment alert(s). 3 of them carry a time: the first at <2026-10-02T10:02:00+08:00> and the last at <2026-10-02T10:05:00+08:00>.')
})

test('none carries a time: the count only, one form for every count', () => {
  assert.equal(alertCountLine(null, 2, at),
    'The screenshots of payment alerts hold 2 payment alert(s). They carry no time of their own, so no first or last time is shown.')
  assert.equal(alertCountLine(null, 1, at),
    'The screenshots of payment alerts hold 1 payment alert(s). They carry no time of their own, so no first or last time is shown.')
})

test('no payment alert at all: no line', () => {
  assert.equal(alertCountLine(null, 0, at), null)
})
