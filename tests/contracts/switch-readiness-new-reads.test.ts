import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { PAID_STAGE_ONLY_FACT_KEYS } from '../../lib/facts'
import { documentKeys, sameDocuments } from '../../lib/server/facts/documents-behind'
import { parseFactExtraction } from '../../supabase/functions/_shared/facts/extraction.ts'

// The reviewer's open point on #154 (Elena, 8 Dec 2026): with the switch on, a technical record or alert file that gave
// no fact under v3 can give facts under v4. Does the set of document keys grow, so the confirm step reopens, the free
// evaluation included? Synthetic data only.

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')
const KEY = 'document:content:record-1'
const ref = { sourceKey: KEY }

test('a file that gave no fact is still in the key set: its "read, nothing found" marker is stored with its key', () => {
  const source = read('lib/server/facts/run-reconcile.ts')
  // The marker carries the document's source key and is stored with the run's candidates.
  assert.match(source, /factKey: SCANNED_MARKER, value: \{\}, sourceType: source\.sourceType, sourceRef: \{ \.\.\.source\.sourceRef/)
  assert.match(source, /const stored = \[\.\.\.answerFacts, \.\.\.extracted\.flat\(\)\]/)
  assert.match(source, /from\("case_fact_candidates"\)\.insert\(\s*stored\.map/)

  const underV3 = [{ source_type: 'document', source_ref: { ...ref, documentType: 'other' } }] // the marker only
  const underV4 = [
    { source_type: 'document', source_ref: { ...ref, documentType: 'card_authentication_record' } },
    { source_type: 'document', source_ref: { ...ref, documentType: 'card_authentication_record' } },
  ]
  assert.deepEqual(documentKeys(underV3), [KEY])
  assert.equal(sameDocuments(documentKeys(underV3), documentKeys(underV4)), true)
})

const RECORD_TEXT = [
  'DBS Bank card authentication record',
  'Card: Credit card ending 0001',
  '2026-10-03 10:00:00 Purchase EXAMPLE MERCHANT SGD 2,400.00 3DS OTP authenticated',
  '2026-10-03 10:05:00 Purchase EXAMPLE MERCHANT SGD 1,200.00 3DS OTP authenticated',
].join('\n')

const compared = (candidates: ReturnType<typeof parseFactExtraction>) =>
  candidates.filter((c) => (c.sourceRef as { context?: boolean }).context !== true).map((c) => c.factKey)

test('an alert file under v4 gives the free evaluation nothing: only record events are compared, and they are paid stages only', () => {
  const candidates = parseFactExtraction(
    {
      document_type: 'payment_alerts',
      institutions: [{ name: 'DBS Bank', quote: 'DBS Bank', confidence: 0.95 }],
      account_types: [{ value: 'credit_card', quote: 'Credit card ending 0001', confidence: 0.95 }],
    },
    RECORD_TEXT,
    { sourceType: 'document', sourceRef: ref },
  )
  // The bank and the account type the model offered are kept as context: stored, never compared.
  assert.deepEqual(candidates.map((c) => c.factKey).sort(), ['account_types', 'institution_names'])
  assert.deepEqual(compared(candidates), [])
  for (const key of compared(candidates)) assert.ok(PAID_STAGE_ONLY_FACT_KEYS.has(key), `${key} reaches the free evaluation`)
})

test('a bank access record under v4 can change one free-evaluation fact: the bank', () => {
  const candidates = parseFactExtraction(
    {
      document_type: 'bank_access_record',
      institutions: [{ name: 'DBS Bank', quote: 'DBS Bank', confidence: 0.95 }],
      account_types: [{ value: 'credit_card', quote: 'Credit card ending 0001', confidence: 0.95 }],
    },
    RECORD_TEXT,
    { sourceType: 'document', sourceRef: ref },
  )
  assert.deepEqual(compared(candidates).filter((key) => !PAID_STAGE_ONLY_FACT_KEYS.has(key)), ['institution_names'])
})

test('a card authentication record under v4 can change free-evaluation facts: the bank and the account type are compared', () => {
  const candidates = parseFactExtraction(
    {
      document_type: 'card_authentication_record',
      institutions: [{ name: 'DBS Bank', quote: 'DBS Bank', confidence: 0.95 }],
      account_types: [{ value: 'credit_card', quote: 'Credit card ending 0001', confidence: 0.95 }],
    },
    RECORD_TEXT,
    { sourceType: 'document', sourceRef: ref },
  )
  const free = compared(candidates).filter((key) => !PAID_STAGE_ONLY_FACT_KEYS.has(key))
  assert.deepEqual([...new Set(free)].sort(), ['account_types', 'institution_names'])
})
