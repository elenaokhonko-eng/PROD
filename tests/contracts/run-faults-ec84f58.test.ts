import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { buildBankPackInput, buildFidrecPackInput, documentedWithStatements, moneyTakenFrom, plainWords } from '../../lib/facts'

// Faults of the staging run of 30 Nov 2026 on ec84f58, and Elena's two account names of the same day. Synthetic values.

const money = (amount: number) => ({ amount, currency: 'SGD', amountSgd: amount })
const paid = { date: '2026-10-03', amount: money(1200), channel: null, payee: 'Sample Shop', last4: null, instrument: 'account_transfer' }
const statement = { sourceType: 'document', sourceRef: { documentId: 'd1', documentType: 'bank_statement' } }
const facts = (total: number) => ({ total_loss: { value: money(total), label: 'confirmed' }, transactions: { value: [paid], label: 'confirmed' } }) as any
const findings = [
  { fact_key: 'transactions', finding_type: 'agreed', values: [{ value: [paid], sources: [statement] }], resolution: null },
  { fact_key: 'total_loss', finding_type: 'missing', values: [], resolution: { kind: 'value', value: money(1200) } },
]

test('a total the statements add up to is not told to the model as having no document', () => {
  for (const input of [
    buildBankPackInput({ facts: facts(1200), findings, storyText: null }),
    buildFidrecPackInput({ facts: facts(1200), findings, storyText: null, finalReplyText: null, evidenceIndex: [] }),
  ] as any[]) {
    assert.equal(input.confirmed_facts.total_loss.status, 'confirmed')
    assert.ok(!input.facts_without_document.some((line: string) => line.startsWith('total_loss:')))
  }
  const other = buildBankPackInput({ facts: facts(5000), findings, storyText: null }) as any
  assert.equal(other.confirmed_facts.total_loss.status, 'claimant_only', 'a different total still has no document')
})

test('the output check knows the same', () => {
  assert.ok(documentedWithStatements(facts(1200), findings).includes('total_loss'))
  assert.ok(!documentedWithStatements(facts(5000), findings).includes('total_loss'))
  for (const name of ['bright-function', 'run_bank_pack_v1', 'run_fidrec_pack_v1']) {
    assert.match(readFileSync(`supabase/functions/${name}/index.ts`, 'utf8'), /documentedWithStatements\(facts, findings/, name)
  }
})

test('"confirmed payment records" is not left in a pack', () => {
  assert.equal(plainWords('The confirmed payment records show 146 payments.', 'me'), 'The confirmed facts show 146 payments.')
})

test('investment and other accounts have their words', () => {
  const accounts = (types: string[]) => ({ account_types: { value: types, label: 'confirmed' } })
  assert.equal(moneyTakenFrom(accounts(['investment']), 'me'), 'The money was taken from my investment account.')
  assert.equal(moneyTakenFrom(accounts(['savings_or_current', 'other']), 'me'), 'The money was taken from my bank account and another account of mine.')
  assert.equal(moneyTakenFrom(accounts(['investment']), 'complainant'), "The money was taken from the Complainant's investment account.")
  // The FIDReC form of "another account of mine" has not been given: no sentence rather than words nobody approved.
  assert.equal(moneyTakenFrom(accounts(['other']), 'complainant'), null)
})
