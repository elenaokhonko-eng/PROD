import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { confirmStepStatus } from '../../components/state-machine/facts/confirm-step-status'

// Elena, 1 Dec 2026 (gate run 46474529377): with only a date or amount tick outstanding the confirm step said
// "Everything is confirmed." beside a greyed-out button that gave no reason.

const done = { openCount: 0, paymentsUnanswered: false, differenceOutstanding: false, dates: [] as Array<{ confirmable: boolean; ticked: boolean }> }

test('nothing outstanding: nothing left to check and no line', () => {
  assert.deepEqual(confirmStepStatus(done), { left: 0, line: null })
  assert.deepEqual(confirmStepStatus({ ...done, dates: [{ confirmable: true, ticked: true }] }), { left: 0, line: null })
})

// Wording approved by Elena, 1 Dec 2026.
const ONE = 'Tick the box above to continue.'
const MANY = 'Tick the boxes above to continue.'
const CORRECT = 'Correct the date above to continue.'
const box = { confirmable: true, ticked: false }
const wrong = { confirmable: false, ticked: false }

test('one unticked box: one fact left, tick the box', () => {
  assert.deepEqual(confirmStepStatus({ ...done, dates: [box] }), { left: 1, line: ONE })
  assert.deepEqual(confirmStepStatus({ ...done, differenceOutstanding: true }), { left: 1, line: ONE })
})

test('more than one unticked box: tick the boxes', () => {
  assert.deepEqual(confirmStepStatus({ ...done, differenceOutstanding: true, dates: [box] }), { left: 2, line: MANY })
  assert.deepEqual(confirmStepStatus({ ...done, dates: [box, box] }), { left: 2, line: MANY })
  assert.deepEqual(confirmStepStatus({ ...done, dates: [box, { confirmable: true, ticked: true }] }), { left: 1, line: ONE })
})

test('a date that has to be corrected has its own line, also while a box is unticked', () => {
  assert.deepEqual(confirmStepStatus({ ...done, dates: [wrong] }), { left: 1, line: CORRECT })
  assert.deepEqual(confirmStepStatus({ ...done, differenceOutstanding: true, dates: [wrong, box] }), { left: 3, line: CORRECT })
})

test('open cards and payments still to choose are counted as before', () => {
  assert.deepEqual(confirmStepStatus({ ...done, openCount: 3, paymentsUnanswered: true }), { left: 4, line: null })
})

test('the confirm step shows that line beside the button, after the cards and the payments', () => {
  const panel = readFileSync('components/state-machine/facts/confirm-facts-panel.tsx', 'utf8')
  assert.match(panel, /const \{ left, line \} = confirmStepStatus\(/)
  assert.match(panel, /\) : line \? \(\s*<p className="text-sm text-muted-foreground">\{line\}<\/p>/)
  assert.ok(panel.indexOf('every fact above is answered') < panel.indexOf(') : line ? ('))
  assert.ok(panel.indexOf('APPROVED.noPaymentTicked') < panel.indexOf(') : line ? ('))
})
