import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { APPROVED, buildSnapshot, differenceNote, type CurrentFinding, type FactKey } from '../../lib/facts'
import { limitLines } from '../../lib/server/facts/document-parts'

// Elena's decisions of 29 Nov 2026. Synthetic values only.
const read = (file: string) => readFileSync(file, 'utf8')

test('the over-limit message and the line shown before upload are the approved ones', () => {
  assert.equal(APPROVED.tooManyPayments, 'Your documents show more than 150 payment lines. Please upload statements for the period of the scam only, or email info@guidebuoyai.sg.')
  const panel = read('components/state-machine/layer1/evidence-upload-panel.tsx')
  assert.ok(panel.includes('Upload statements for the period of the scam only.'))
})

test('lines labelled as a balance are left out of the 150 count, and payments are not', () => {
  const balances = [
    '01 Oct 2026 BALANCE B/F 10,000.00',
    '31 Oct 2026 Closing balance S$8,800.00',
    '2026-10-01 Opening Balance 10,000.00',
    '31/10/2026 BALANCE CARRIED FORWARD 8,800.00',
    '31 Oct 2026 Balance 8,800.00',
  ]
  const payments = [
    '01 Oct 2026 FAST transfer Sample 1,200.00 8,800.00',
    '02 Oct 2026 BALANCE TRANSFER to Sample Card 50.00',
    '03 Oct 2026 Sample Balance Studio 10.00',
  ]
  assert.equal(limitLines([...balances, ...payments].join('\n')), payments.length)
})

const money = (amount: number) => ({ amount, currency: 'SGD', amountSgd: amount, account: null })
const paid = [{ date: '2026-10-01', amount: money(1200), channel: null, payee: 'Sample', last4: null, instrument: 'other' }]
const finding = (factKey: FactKey, value: unknown, kind: 'acknowledged' | 'not_sure'): CurrentFinding => ({
  id: factKey, factKey, findingType: 'unsupported', values: [{ value, sources: [] }],
  status: kind === 'not_sure' ? 'not_sure' : 'acknowledged', resolution: { kind },
})

test('a figure marked "I\'m not sure" is stated with both figures, naming the one marked', () => {
  const note = (total: 'acknowledged' | 'not_sure', payments: 'acknowledged' | 'not_sure') => {
    const snapshot = buildSnapshot([finding('total_loss', money(12900), total), finding('transactions', paid, payments)], 'free')
    assert.deepEqual(snapshot.blocks, [])
    return differenceNote(snapshot.facts, 'claimant')
  }
  const figures = 'The amount stated as lost is S$12,900. The payments listed total S$1,200.'
  assert.equal(note('not_sure', 'acknowledged'), `${figures} The claimant is not sure of the amount lost.`)
  assert.equal(note('acknowledged', 'not_sure'), `${figures} The claimant is not sure of the payments listed.`)
  assert.equal(note('not_sure', 'not_sure'), `${figures} The claimant is not sure of the amount lost. The claimant is not sure of the payments listed.`)
  // Equal figures need no sentence; the free evaluation's own wording is not yet approved.
  const equal = buildSnapshot([finding('total_loss', money(1200), 'not_sure'), finding('transactions', paid, 'acknowledged')], 'free')
  assert.equal(differenceNote(equal.facts, 'claimant'), null)
  const unsure = buildSnapshot([finding('total_loss', money(12900), 'not_sure'), finding('transactions', paid, 'acknowledged')], 'free')
  assert.equal(differenceNote(unsure.facts, 'you'), null)
  assert.match(read('supabase/functions/_shared/facts/tier0.ts'), /UNSURE_DIFFERENCE/)
})

test('both figures of a difference have a card to jump to, even when their sources agreed', () => {
  const panel = read('components/state-machine/facts/confirm-facts-panel.tsx')
  assert.match(panel, /const toCorrect = view\.findings\.filter\(\(f\) => view\.difference && f\.findingType === 'agreed'/)
  assert.match(panel, /!clashes\.has\(f\.factKey\) && !toCorrect\.includes\(f\)/)
  assert.match(panel, /toCorrect\.map\(\(finding\) => \(\s*<FindingCard/)
})
