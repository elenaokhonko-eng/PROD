import assert from 'node:assert/strict'
import test from 'node:test'
import { type FactCandidate, parseFactExtraction, reconcile, type Transaction } from '../../lib/facts'
import { rowCandidate } from '../../lib/server/facts/statement-payments'

// Elena, 30 Nov 2026: rows are compared across documents on the whole description with its references, not on its
// first 120 characters (requirements 13.6 C-13). Synthetic values only.

const start = `FAST PAYMENT TO SYNTHETIC SAMPLE TRADING ${'AND MORE MADE UP WORDS '.repeat(4)}`
assert.ok(start.length > 120)
const first = `${start} REF SAMPLE-0001`
const second = `${start} REF SAMPLE-0002`

const source = (document: string) => ({ sourceType: 'document' as const, sourceRef: { sourceKey: `document:content:${document}`, documentId: document }, text: 'SYNTHETIC account statement' })
// The rows as code read them, ticked: they are in dispute.
const read = (document: string, description: string): FactCandidate => {
  const candidate = rowCandidate(source(document), 'bank_statement', [{ date: '2026-10-03', amount: 100, description }])
  return { ...candidate, sourceRef: { ...candidate.sourceRef, context: false } }
}
const counted = async (candidates: FactCandidate[]) => {
  const finding = (await reconcile(candidates)).find((f) => f.factKey === 'transactions')!
  return finding.values.flatMap((v) => v.value as Transaction[]).length
}

test('two statements whose rows differ only after 120 characters are two payments', async () => {
  assert.equal(await counted([read('d1', first), read('d2', second)]), 2)
})

test('the same whole row in two documents is still one payment', async () => {
  assert.equal(await counted([read('d1', first), read('d2', first)]), 1)
})

test('the payee shown stays as short as before, and a short row carries nothing extra', () => {
  const long = (read('d1', first).value as Transaction[])[0]
  assert.equal(long.payee, first.slice(0, 120))
  const short = (read('d1', 'FAST PAYMENT TO SAMPLE SHOP').value as Transaction[])[0]
  assert.deepEqual(Object.keys(short).sort(), ['amount', 'channel', 'date', 'instrument', 'last4', 'payee'])
})

test('rows the AI read are compared on the whole payee it gave', async () => {
  const text = ['SYNTHETIC account statement', `03 Oct 2026 ${first} 100.00`, `03 Oct 2026 ${second} 100.00`].join('\n')
  const parsed = (document: string, payee: string) => {
    const [candidate] = parseFactExtraction(
      { document_type: 'bank_statement', transactions: [{ date: '2026-10-03', amount: 100, currency: 'SGD', payee, quote: `03 Oct 2026 ${payee} 100.00`, confidence: 0.9 }] },
      text, source(document),
    ).filter((c) => c.factKey === 'transactions')
    return { ...candidate, sourceRef: { ...candidate.sourceRef, context: false } }
  }
  assert.equal(await counted([parsed('d1', first), parsed('d2', second)]), 2)
})
