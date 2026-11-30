// Elena, 30 Nov 2026: lines in a card authentication record or a credit bureau report are not payments, so they do not
// count towards the payment limit (the same kind of fault as sign-in lines with IP addresses). Synthetic values only.

import assert from 'node:assert/strict'
import test from 'node:test'
import { MAX_PAYMENTS } from '../../lib/facts'
import { overPaymentLimit } from '../../lib/server/facts/run-reconcile'

type Row = Record<string, unknown>
function database(tables: Record<string, Row[]>) {
  const from = (name: string) => {
    const filters: Array<(row: Row) => boolean> = []
    const run = () => (tables[name] ?? []).filter((r) => filters.every((keep) => keep(r)))
    const query: any = {
      select: () => query, order: () => query, limit: () => query,
      eq: (c: string, v: unknown) => (filters.push((r) => r[c] === v), query),
      in: (c: string, v: unknown[]) => (filters.push((r) => v.includes(r[c])), query),
      maybeSingle: async () => ({ data: run().at(-1) ?? null, error: null }),
      then: (resolve: (r: unknown) => unknown) => resolve({ data: run(), error: null }),
    }
    return query
  }
  return { from } as any
}

const lines = (count: number) =>
  Array.from({ length: count }, (_, i) => `14 Aug 2026 SYNTHETIC MERCHANT ${i} S$${(10 + i).toFixed(2)}`).join('\n')

/** A case whose documents are of the given types, each with that many dated money lines. */
function caseWith(...documents: Array<[string | null, number]>) {
  return database({
    case_documents: documents.map(([type], i) => ({
      id: `d${i}`, case_id: 'case-1', original_filename: `synthetic-${i}.pdf`, processing_status: 'ready',
      content_latest_id: `c${i}`, complainant_item: null, verified_document_type: type,
    })),
    case_documents_content: documents.map(([, count], i) => ({ id: `c${i}`, text_content: lines(count), content_json: null })),
  })
}
const over = (...documents: Array<[string | null, number]>) => overPaymentLimit(caseWith(...documents), 'case-1')
const STATEMENT = 'BANK_ACCOUNT_STATEMENT_SHOWING_TRANSACTIONS'

test('a card authentication record’s lines do not count towards the limit', async () => {
  assert.equal(await over([STATEMENT, MAX_PAYMENTS], ['CARD_AUTHENTICATION_RECORD', 20]), false)
})

test('a credit bureau report’s lines do not count towards the limit', async () => {
  assert.equal(await over([STATEMENT, MAX_PAYMENTS], ['CREDIT_BUREAU_REPORT', 20]), false)
})

test('a statement, and a document of unknown kind, still count', async () => {
  assert.equal(await over([STATEMENT, MAX_PAYMENTS], [STATEMENT, 1]), true)
  assert.equal(await over([STATEMENT, MAX_PAYMENTS], [null, 1]), true)
})
