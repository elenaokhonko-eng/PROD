import assert from 'node:assert/strict'
import test from 'node:test'
import { type FactCandidate, reconcile, type Transaction } from '../../lib/facts'
import { paymentsPreListed } from '../../lib/server/facts/statement-payments'

// Elena, 30 Nov 2026 (requirements 12.44): a payment is read only from a bank or card statement. Every other document
// still supplies its other facts. Synthetic values only.

const paid: Transaction = { date: '2026-10-03', amount: { amount: 1200, currency: 'SGD', amountSgd: 1200 }, channel: null, payee: 'Sample Shop', last4: null, instrument: null }
const from = (documentType: string, factKey: FactCandidate['factKey'], value: unknown) =>
  ({ factKey, value, sourceType: 'document', sourceRef: { sourceKey: `document:${documentType}`, documentId: documentType, documentType, confidence: 0.95 } }) as FactCandidate
const story = { factKey: 'transactions', value: [paid], sourceType: 'story', sourceRef: { sourceKey: 'story:1' } } as FactCandidate
const found = async (candidates: FactCandidate[], key: string) => (await reconcile(candidates)).find((f) => f.factKey === key)!
const documents = (finding: { values: Array<{ sources: Array<{ sourceType: string }> }> }) =>
  finding.values.flatMap((v) => v.sources).filter((s) => s.sourceType === 'document').length

for (const kind of ['police_report', 'bank_correspondence', 'scam_message', 'other']) {
  test(`a payment listed by a ${kind} is not a payment of the case, and the document shows none`, async () => {
    const alone = await found([from(kind, 'transactions', [paid])], 'transactions')
    assert.deepEqual([alone.findingType, alone.values.length], ['missing', 0])
    const told = await found([story, from(kind, 'transactions', [paid])], 'transactions')
    assert.deepEqual([told.findingType, documents(told)], ['unsupported', 0])
  })
}

test('a statement’s payment still counts', async () => {
  for (const kind of ['bank_statement', 'card_statement']) {
    const finding = await found([story, from(kind, 'transactions', [paid])], 'transactions')
    assert.deepEqual([finding.findingType, documents(finding)], ['agreed', 1], kind)
  }
})

test('the other facts of those documents are kept', async () => {
  const police = await found([from('police_report', 'police_report_number', 'SAMPLE-0001'), from('police_report', 'transactions', [paid])], 'police_report_number')
  assert.equal(police.values[0].value, 'SAMPLE-0001')
  const loss = await found([from('police_report', 'total_loss', { amount: 1200, currency: 'SGD', amountSgd: 1200 })], 'total_loss')
  assert.equal(documents(loss), 1)
  const reply = await found([from('bank_correspondence', 'bank_reply', { status: 'final_reply', date: '2026-10-20', outcome: null, qualifies: null, reference: null })], 'bank_reply')
  assert.equal(documents(reply), 1)
})

test('a payment in another document does not count as already listed', () => {
  const row = (documentType: string) => ({ fact_key: 'transactions', value: [paid], source_ref: { documentType }, source_type: 'document' })
  assert.equal(paymentsPreListed([row('police_report')]), false)
  assert.equal(paymentsPreListed([row('bank_statement')]), true)
})
