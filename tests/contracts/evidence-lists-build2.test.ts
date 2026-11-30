import assert from 'node:assert/strict'
import test from 'node:test'
import { evidenceLists } from '../../lib/facts'

// Requirements 12.17 O-3 and O-8, and 12.5; wording approved by Elena 29 Nov 2026. Synthetic values only.

const money = (amount: number) => ({ amount, currency: 'SGD', amountSgd: amount })
const paid = (date: string, amount: number) => ({ date, amount: money(amount), channel: null, payee: 'Sample Shop', last4: null, instrument: 'account_transfer' })
const confirmed = (value: unknown) => ({ value, label: 'confirmed' as const })
const statement = { sourceType: 'document', sourceRef: { documentId: 'doc-1', documentType: 'bank_statement' } }
const shownByStatement = [paid('2026-10-03', 1200), paid('2026-10-04', 188)]
const findings = [{ factKey: 'transactions', values: [{ value: shownByStatement, sources: [statement] }], resolution: null }] as any
const pack = { voice: 'complainant' as const, evidenceId: () => 'E2' }

test('O-3: a pack names each payment a document shows that is not disputed, as a difference', () => {
  const facts = { transactions: confirmed([paid('2026-10-03', 1200)]) }
  const lists = evidenceLists(facts, findings, pack)
  const line = 'The bank statement (E2) shows a payment of S$188 on 4 Oct 2026 that is not among the payments the Complainant disputes.'
  assert.ok(lists.shown.includes(line), lists.shown.join(' | '))
  assert.ok(lists.differs.includes(line))
})

test('O-3: the free evaluation keeps its own sentence', () => {
  const { shown } = evidenceLists({ transactions: confirmed([paid('2026-10-03', 1200)]) }, findings)
  assert.ok(shown.includes('Your bank statement (uploaded) shows 1 payment that is not in your confirmed facts.'), shown.join(' | '))
})

const facts = {
  total_loss: confirmed(money(1388)),
  transactions: confirmed(shownByStatement),
  account_types: confirmed(['savings_or_current']),
}

test('O-8: an amount lost equal to the payments a statement shows is shown by that statement', () => {
  const { shown, missing } = evidenceLists(facts, findings)
  assert.ok(shown.some((s) => /^[^:]*lost[^:]*: S\$1,388\. Shown by your bank statement \(uploaded\)\.$/i.test(s)), shown.join(' | '))
  assert.ok(!missing.some((m) => /lost/i.test(m)), missing.join(' | '))
})

test('O-8: a bank account is not asked to be proved by a statement already read', () => {
  const { shown, missing } = evidenceLists(facts, findings)
  assert.ok(shown.some((s) => /Bank account\. Shown by your bank statement \(uploaded\)\./.test(s)), shown.join(' | '))
  assert.ok(!missing.some((m) => /statement from each account/.test(m)), missing.join(' | '))
})

test('O-8: a card the statement does not cover is still asked for, and so is a different total', () => {
  const lists = evidenceLists({ ...facts, total_loss: confirmed(money(5000)), account_types: confirmed(['savings_or_current', 'credit_card']) }, findings)
  assert.ok(lists.missing.some((m) => /lost/i.test(m)))
  assert.ok(lists.missing.some((m) => /statement from each account/.test(m)))
})

test('12.5: a statement whose payments were read is listed', () => {
  const { shown } = evidenceLists({ transactions: confirmed(shownByStatement) }, findings)
  assert.ok(shown.some((s) => /Shown by your bank statement \(uploaded\)/.test(s)))
})
