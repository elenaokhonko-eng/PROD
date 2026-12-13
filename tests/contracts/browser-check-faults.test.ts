import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildEvidenceIndex,
  documentedPayments,
  type FactCandidate,
  type FactKey,
  matchTransactions,
  paymentsByDocument,
  reconcile,
  transactionRows,
  type Transaction,
} from '../../lib/facts'
import { otherPayments, rowCandidate, withTickedPayments } from '../../lib/server/facts/statement-payments'

// The faults found in the staging browser check of 29 Nov 2026 (requirements 12.38). Synthetic values only.
const txn = (date: string, amount: number, payee: string | null = null): Transaction => ({
  date, amount: { amount, currency: 'SGD', amountSgd: amount }, channel: null, payee, last4: null, instrument: 'account_transfer',
})
const doc = (documentId: string, documentType: string) => ({ sourceType: 'document' as const, sourceRef: { documentId, documentType } })
const story = { sourceType: 'story' as const, sourceRef: { storyRevision: 1 } }
const candidate = (factKey: FactKey, value: unknown, source: object) => ({ factKey, value, ...source }) as FactCandidate
const findingFor = async (key: FactKey, candidates: FactCandidate[]) => (await reconcile(candidates)).find((f) => f.factKey === key)!
const event = (date: string | null) => ({ value: 'yes', date, reference: null, channel: null })

// Fault 1: payments the statements themselves list were marked "Not shown in a document".
test('a payment pairs with the same amount before a close one', () => {
  const match = matchTransactions([txn('2026-10-05', 100)], [txn('2026-10-05', 100.5), txn('2026-10-05', 100)])
  assert.deepEqual(match.pairs, [[0, 1]])
})

test('the same payments in another order are all shown, however close their amounts and dates', () => {
  let seed = 7
  const next = (n: number) => (seed = (seed * 48271) % 2147483647) % n
  const list = Array.from({ length: 146 }, (_, i) => txn(`2026-10-${String(3 + next(5)).padStart(2, '0')}`, (6000 + next(20000)) / 100, `PAYEE ${i}`))
  const reordered = [...list].reverse().sort((a, b) => a.amount.amount % 7 - b.amount.amount % 7)
  const match = matchTransactions(list, reordered)
  assert.equal(match.unmatchedA.length, 0)
  assert.equal(match.unmatchedB.length, 0)
  assert.equal(documentedPayments([reordered]).length, 146)
  assert.ok(!Object.keys(transactionRows(list, [reordered])[0]).includes('Not shown in a document'))
})

// Fault 3: a date one day away is another answer.
test('event dates one day apart are different answers', async () => {
  for (const key of ['reported_to_bank', 'reported_to_police', 'written_complaint_sent'] as const) {
    const finding = await findingFor(key, [candidate(key, event('2026-10-15'), story), candidate(key, event('2026-10-14'), doc('police', 'police_report'))])
    assert.equal(finding.findingType, 'conflict', key)
    assert.deepEqual(finding.values.map((v) => (v.value as { date: string }).date).sort(), ['2026-10-14', '2026-10-15'])
  }
  const reply = (date: string) => ({ status: 'final_reply', date, outcome: 'rejected', qualifies: 'yes', reference: null })
  assert.equal((await findingFor('bank_reply', [candidate('bank_reply', reply('2026-10-20'), story), candidate('bank_reply', reply('2026-10-21'), doc('letter', 'bank_correspondence'))])).findingType, 'conflict')
})

// Fault 5: two statements are two parts of one list, not two answers.
const savings = [txn('2026-10-03', 120, 'PAYEE A'), txn('2026-10-04', 80, 'PAYEE B')]
const card = [txn('2026-10-03', 45, 'SHOP C')]

test('payments from two statements add together, and each statement keeps its own', async () => {
  const finding = await findingFor('transactions', [
    candidate('transactions', savings, doc('savings', 'bank_statement')),
    candidate('transactions', card, doc('card', 'card_statement')),
  ])
  assert.equal(finding.findingType, 'agreed')
  assert.equal(finding.values.length, 1)
  assert.deepEqual((finding.values[0].value as Transaction[]).map((t) => t.payee), ['PAYEE A', 'PAYEE B', 'SHOP C'])
  assert.deepEqual(paymentsByDocument([finding]).map((d) => [d.documentId, d.payments.length]), [['savings', 2], ['card', 1]])
})

test('a row two statements both carry counts once; a row one statement carries twice stays twice', async () => {
  const twice = txn('2026-10-05', 10, 'PAYEE D')
  const finding = await findingFor('transactions', [
    candidate('transactions', [...savings, twice, twice], doc('september', 'bank_statement')),
    candidate('transactions', [savings[0], twice], doc('october', 'bank_statement')),
  ])
  assert.equal(finding.findingType, 'agreed')
  assert.equal((finding.values[0].value as Transaction[]).length, 4)
})

test('a story that differs from the two statements together is still put to the person', async () => {
  const finding = await findingFor('transactions', [
    candidate('transactions', [txn('2026-10-03', 120)], story),
    candidate('transactions', savings, doc('savings', 'bank_statement')),
    candidate('transactions', card, doc('card', 'card_statement')),
  ])
  assert.equal(finding.findingType, 'conflict')
  assert.deepEqual(finding.values.map((v) => (v.value as Transaction[]).length), [1, 3])
})

// "your bank" in the FIDReC evidence list.
test('the FIDReC evidence list does not say "your"', () => {
  const types = ['BANK_EMAILS_OR_COMMUNICATIONS_ADDITIONAL', 'CREDIT_CARD_STATEMENT_SHOWING_TRANSACTIONS', 'POLICE_REPORT_OF_FRAUD_SCAM', 'SMS_LOG_ALL_TRANSACTION_NOTIFICATIONS']
  const finding = { fact_key: 'transactions', finding_type: 'agreed', resolution: { kind: 'agreed' }, values: [{ value: savings, sources: [doc('savings', 'bank_statement')] }] }
  const labels = buildEvidenceIndex([finding], types.map((evidenceType, i) => ({ id: `d${i}`, evidenceType, text: null }))).map((e) => e.label)
  assert.deepEqual(labels, [
    'the bank statement (uploaded)',
    'a letter or email from the institution (uploaded)',
    'the card statement (uploaded)',
    'the police report (uploaded)',
    'the SMS alerts (uploaded)',
  ])
})

// The route on staging: ordinary code reads each statement's rows, and the person ticks them.
test('rows ticked in two statements make one disputed list', async () => {
  const rows = (documentId: string, kind: string, amounts: number[]) => rowCandidate(
    { sourceType: 'document', sourceRef: { documentId, sourceKey: documentId, documentName: `${documentId}.pdf` }, text: 'Synthetic statement' },
    kind,
    amounts.map((amount, i) => ({ date: `2026-10-0${i + 3}`, amount, description: `SYNTHETIC ROW ${documentId} ${i}` })),
  )
  const candidates = [rows('savings', 'bank_statement', [120, 80]), rows('card', 'card_statement', [45])]
  const ids = otherPayments(candidates.map((c) => ({ fact_key: c.factKey, value: c.value, source_ref: c.sourceRef })), []).map((p) => p.id)
  const finding = await findingFor('transactions', withTickedPayments(candidates, ids))
  assert.equal(finding.findingType, 'agreed')
  assert.equal((finding.values[0].value as Transaction[]).length, 3)
  assert.deepEqual(paymentsByDocument([finding]).map((d) => d.payments.length), [2, 1])
})
