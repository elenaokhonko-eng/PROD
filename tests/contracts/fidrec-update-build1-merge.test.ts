// Where Build 1 and the FIDReC update meet: behaviour neither side's tests could cover on its own.
// Synthetic values only.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { allDocumentsRead, type CaseDocument, modelDocumentExcerpts, modelEvidenceIndex } from '../../supabase/functions/_shared/facts/fidrec-pack.ts'
import { factExtraction } from '../../lib/server/facts/run-reconcile'
import { FIDREC_UPDATE_SECTIONS_ENV } from '../../lib/facts'

const index = [
  { id: 'E1', documentId: 'd1', label: 'the bank statement (uploaded)', facts: [] },
  { id: 'E2', documentId: 'd2', label: "the institution's record of logins, devices and alerts (uploaded)", facts: [] },
]
const documents: CaseDocument[] = [
  { id: 'd1', evidenceType: 'BANK_STATEMENT', complainantItem: null, text: 'Synthetic statement text.' },
  { id: 'd2', evidenceType: 'RAW_BANK_ACCOUNT_LOGIN_AND_IP_DATA', complainantItem: null, text: 'Synthetic record text.' },
]
const readInFull = (update: { redact: string[] } | null, docs = documents) =>
  allDocumentsRead(modelEvidenceIndex(index, docs, update), modelDocumentExcerpts(index, docs, update), docs)

test('update on: a technical record kept from the model does not count as a document left unread', () => {
  assert.equal(readInFull({ redact: [] }), true)
  assert.equal(readInFull(null), true)
})

test('update on: any other document that does not fit still stops the pack', () => {
  const long = [{ ...documents[0], text: 'x'.repeat(400_001) }, documents[1]]
  assert.equal(readInFull({ redact: [] }, long), false)
  assert.equal(readInFull(null, long), false)
})

test('the FIDReC pack function checks the same documents it sends to the model, before any model call', () => {
  const fn = readFileSync('supabase/functions/run_fidrec_pack_v1/index.ts', 'utf8')
  assert.match(fn, /allDocumentsRead\(modelEvidenceIndex\(evidenceIndex, caseDocuments, update\?\.prompt \?\? null\), excerpts, caseDocuments\)/)
  assert.ok(fn.indexOf('documents_too_long') < fn.indexOf('chatJson('))
})

test('switch off and switch on read a statement the same way: nothing pre-listed, a total is not a payment', () => {
  const text = 'Synthetic Bank statement\n2025-07-03 Payee One 1,234.56\n2025-07-03 two payments totalling 2,000.00'
  const answer = {
    document_type: 'bank_statement',
    transactions: [
      { date: '2025-07-03', amount: 1234.56, currency: 'SGD', payee: 'Payee One', quote: '2025-07-03 Payee One 1,234.56', confidence: 0.9 },
      { date: '2025-07-03', amount: 2000, currency: 'SGD', payee: null, quote: 'two payments totalling 2,000.00', confidence: 0.9 },
    ],
  }
  const source = { sourceType: 'document' as const, sourceRef: { sourceKey: 'document:d1', documentId: 'd1' } }
  const [off, on] = [{}, { [FIDREC_UPDATE_SECTIONS_ENV]: 'true' }].map((env) => factExtraction(env).parse(answer, text, source))
  for (const candidates of [off, on]) {
    const payments = candidates.find((c) => c.factKey === 'transactions')!
    assert.equal((payments.value as unknown[]).length, 1)
    assert.equal(payments.sourceRef.context, true)
  }
})
