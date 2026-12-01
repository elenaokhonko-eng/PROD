import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { confirmStepStatus } from '../../components/state-machine/facts/confirm-step-status'

// Elena, 1 Dec 2026 (gate run 46474529377): with only a date or amount tick outstanding the confirm step said
// "Everything is confirmed." beside a greyed-out button that gave no reason.

const done = { openCount: 0, paymentsUnanswered: false, differenceOutstanding: false, dates: [] as Array<{ confirmable: boolean; ticked: boolean }> }

test('nothing outstanding: nothing left to check', () => {
  assert.deepEqual(confirmStepStatus(done), { left: 0, tickAbove: false })
  assert.deepEqual(confirmStepStatus({ ...done, dates: [{ confirmable: true, ticked: true }] }), { left: 0, tickAbove: false })
})

test('an unticked date or amount box counts as a fact left to check and says to tick it', () => {
  assert.deepEqual(confirmStepStatus({ ...done, dates: [{ confirmable: true, ticked: false }] }), { left: 1, tickAbove: true })
  assert.deepEqual(confirmStepStatus({ ...done, differenceOutstanding: true }), { left: 1, tickAbove: true })
  assert.deepEqual(confirmStepStatus({ ...done, differenceOutstanding: true, dates: [{ confirmable: true, ticked: false }] }), { left: 2, tickAbove: true })
})

test('a date that has to be corrected counts too, but there is no box to tick for it', () => {
  assert.deepEqual(confirmStepStatus({ ...done, dates: [{ confirmable: false, ticked: false }] }), { left: 1, tickAbove: false })
  // Ticking the other box would not be enough, so the person is not told it would be.
  assert.deepEqual(confirmStepStatus({ ...done, differenceOutstanding: true, dates: [{ confirmable: false, ticked: false }] }), { left: 2, tickAbove: false })
})

test('open cards and payments still to choose are counted as before', () => {
  assert.deepEqual(confirmStepStatus({ ...done, openCount: 3, paymentsUnanswered: true }), { left: 4, tickAbove: false })
})

test('the confirm step uses it, with the approved line beside the button', () => {
  const panel = readFileSync('components/state-machine/facts/confirm-facts-panel.tsx', 'utf8')
  assert.match(panel, /const \{ left, tickAbove \} = confirmStepStatus\(/)
  assert.match(panel, /\) : tickAbove \? \(\s*<p className="text-sm text-muted-foreground">Tick the box above to continue\.<\/p>/)
  // An open card is answered first: that line keeps its place.
  assert.ok(panel.indexOf('every fact above is answered') < panel.indexOf('Tick the box above to continue.'))
})
