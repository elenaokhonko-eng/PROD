import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { parseFactExtraction } from '../../lib/facts'

// Browser check of 29 Nov 2026, put into Build 2. "Debit card" was pre-ticked from a savings statement that says no
// such thing, and a partly refused upload also said every file had uploaded. Synthetic values only.

const text = ['SYNTHETIC savings account statement', '03 Oct 2026 TRANSFER TO SAMPLE PAYEE 100.00', 'I paid with my Debit Card at Sample Shop.', 'My debit/ATM card was in my bag.'].join('\n')
const accounts = (value: string, quote: string) =>
  (parseFactExtraction({ document_type: 'other', account_types: [{ value, quote }] }, text, { sourceType: 'story', sourceRef: { sourceKey: 'story:1' } })
    .find((c) => c.factKey === 'account_types')?.value as string[] | undefined) ?? []

test('a debit card is taken only from words that name one', () => {
  assert.deepEqual(accounts('debit_card', '03 Oct 2026 TRANSFER TO SAMPLE PAYEE 100.00'), [])
  assert.deepEqual(accounts('debit_card', 'I paid with my Debit Card at Sample Shop.'), ['debit_card'])
  assert.deepEqual(accounts('debit_card', 'My debit/ATM card was in my bag.'), ['debit_card'])
})

test('other accounts are read as before', () => {
  assert.deepEqual(accounts('savings_or_current', 'SYNTHETIC savings account statement'), ['savings_or_current'])
})

test('the success box is not shown beside a refused file', () => {
  const panel = readFileSync('components/state-machine/layer1/evidence-upload-panel.tsx', 'utf8')
  assert.match(panel, /\) : allListedProcessedSuccess && !errorMessage \? \(/)
})
