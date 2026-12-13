// The heading above a bank's own clause (wording approved by Elena, 1 Dec 2026): the word "clause" is never repeated,
// and the bank's name is not added where the document's title already starts with it. Synthetic bank and wording only.

import assert from 'node:assert/strict'
import test from 'node:test'
import { printFaultDefinition, type ResolvedTermRequest } from '../../supabase/functions/_shared/facts/rules/institution-terms.ts'
import { createFakeClauseProvider, type ClauseAsOf } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { SectionWriter } from '../../supabase/functions/_shared/facts/update/section-writer.ts'

function heading(institutionName: string, title: string, clauseRef: string | null, quoteMode: 'quote' | 'reference_only' = 'quote'): string {
  const clause = {
    clause_id: 'c1', clause_key: 'testbank.terms/3', clause_ref: clauseRef, title, text_content: 'A synthetic clause.',
    text_sha256: '0'.repeat(64), document_key: 'testbank.terms', institution: 'testbank', version_id: 'v1', version_label: 'v1',
    source_url: 'https://example.test/terms',
  } as unknown as ClauseAsOf
  const resolved = {
    status: 'held', onDate: '2025-09-12', clauses: [clause],
    request: { institution: 'testbank', product: 'credit_card', purpose: 'fault_definition', quote_mode: quoteMode, term_outcome: null, term: null },
  } as unknown as ResolvedTermRequest
  const out = new SectionWriter('customer_fault_definitions', { provider: createFakeClauseProvider({ versions: [], statements: [] }), evidenceIds: {} })
  printFaultDefinition(out, resolved, institutionName)
  const first = out.lines[0]
  assert.ok(first && first.kind === 'text')
  return first.text
}

const ON = 'version in force on 12 September 2025'

test('a title that starts with the bank\'s name, and a reference that already says "clause"', () => {
  assert.equal(heading('Testbank', 'Testbank Credit Card Agreement', 'clause 3'), `Testbank Credit Card Agreement, ${ON}, clause 3:`)
})

test('a title that does not, and a reference to a clause within a section', () => {
  assert.equal(
    heading('Testbank', 'Terms and Conditions Governing Accounts (Applicable to individuals)', 'Section B, clause 15'),
    `Testbank's Terms and Conditions Governing Accounts (Applicable to individuals), ${ON}, Section B, clause 15:`,
  )
})

test('a bare number is called a clause; a heading is printed as it is', () => {
  assert.equal(heading('Testbank', 'Testbank Cardmembers Agreement', '12.1'), `Testbank Cardmembers Agreement, ${ON}, clause 12.1:`)
  assert.equal(heading('Testbank', 'Testbank Debit Card Declaration', 'Declaration'), `Testbank Debit Card Declaration, ${ON}, Declaration:`)
  assert.equal(heading('Testbank', 'Testbank Debit Card Declaration', null), `Testbank Debit Card Declaration, ${ON}:`)
})

test('the name counts only as a whole word at the start of the title', () => {
  assert.equal(heading('Test', 'Testbank Agreement', 'clause 3'), `Test's Testbank Agreement, ${ON}, clause 3:`)
  assert.equal(heading('TESTBANK', 'Testbank / Savings Card Declaration', 'clause 3'), `Testbank / Savings Card Declaration, ${ON}, clause 3:`)
})

test('the same heading where the clause is referred to and not quoted', () => {
  assert.equal(
    heading('Testbank', 'Testbank Credit Card Agreement', 'clause 3', 'reference_only'),
    `Testbank Credit Card Agreement, ${ON}, clause 3: https://example.test/terms`,
  )
})
