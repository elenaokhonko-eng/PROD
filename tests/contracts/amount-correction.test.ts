import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { validateFactValue } from '../../lib/facts'
import { combineForEdit } from '../../lib/journey/combine-edit'

// Elena, 30 Nov 2026: for "Amount lost" a correction replaces the earlier figure; it does not add to it. On staging
// S$12,900 left ticked and S$12,000 typed gave S$24,900. Synthetic values only.

const earlier = { amount: 12900, currency: 'SGD', amountSgd: 12900, account: null }

test('a corrected amount replaces the earlier one', () => {
  const sent = combineForEdit('total_loss', [earlier], { amount: '12000', account: null })
  assert.equal((validateFactValue('total_loss', sent) as { amount: number }).amount, 12000)
})

test('banks and other lists still keep what was ticked and add the one typed', () => {
  assert.deepEqual(combineForEdit('institution_names', [[{ name: 'Sample Bank' }]], 'Other Sample Bank'), ['Sample Bank', 'Other Sample Bank'])
})

test('choosing "Something else" for the amount unticks the earlier figure, so the screen shows what will be saved', () => {
  const panel = readFileSync('components/state-machine/facts/confirm-facts-panel.tsx', 'utf8')
  assert.match(panel, /const replaces = finding\.factKey === 'total_loss'/)
  assert.match(panel, /if \(replaces\) setPicked\(\[\]\)/)
  assert.match(panel, /if \(replaces\) setOther\(false\)/)
})
