// L-56 (Elena, 11 Dec, option (a)): the reading of an institution's record of logins, devices and alerts, as the runner
// does it. A record not read in full keeps none of its entries and leaves a marker for the pack. Made-up report only;
// the model is a stand-in.

import assert from 'node:assert/strict'
import test from 'node:test'
import { ensureReconciled } from '../../lib/server/facts/run-reconcile'

process.env.FIDREC_UPDATE_SECTIONS_ENABLED = 'true'

type Row = Record<string, any>
function database(tables: Record<string, Row[]>) {
  let nextId = 0
  const from = (name: string) => {
    const rows = (tables[name] ??= [])
    const filters: Array<(row: Row) => boolean> = []
    let write: { kind: 'insert' | 'update'; value: any } | null = null
    const run = () => {
      if (write?.kind === 'insert') {
        const added = [write.value].flat().map((r) => ({ id: `id-${name}-${++nextId}`, created_at: new Date().toISOString(), status: 'running', invalidated_at: null, ...r }))
        rows.push(...added)
        return added
      }
      const found = rows.filter((r) => filters.every((keep) => keep(r)))
      if (write?.kind === 'update') found.forEach((r) => Object.assign(r, write!.value))
      return found
    }
    const query: any = {
      select: () => query, order: () => query, limit: () => query, gte: () => query,
      eq: (c: string, v: unknown) => (filters.push((r) => r[c] === v), query),
      is: (c: string, v: unknown) => (filters.push((r) => r[c] === v), query),
      in: (c: string, v: unknown[]) => (filters.push((r) => v.includes(r[c])), query),
      insert: (v: unknown) => ((write = { kind: 'insert', value: v }), query),
      update: (v: unknown) => ((write = { kind: 'update', value: v }), query),
      single: async () => ({ data: run()[0] ?? null, error: null }),
      maybeSingle: async () => ({ data: run().at(-1) ?? null, error: null }),
      then: (resolve: (r: unknown) => unknown) => {
        const data = run()
        return resolve({ data, count: data.length, error: null })
      },
    }
    return query
  }
  return { from } as any
}

const LINES = [
  '1  02/10/2026 21:14:05  SMS  Kallang Bank: OTP 000000 for login. Do not share it.',
  '2  02/10/2026 21:16:40  SMS  Kallang Bank: a new payee was added to your account.',
  '3  02/10/2026 21:18:02  SMS  Kallang Bank: FAST transfer of SGD 2,400.00 made.',
]
const text = ['Kallang Bank - record of SMS sent to the customer (synthetic)', 'No.  Date and time  Channel  Message', ...LINES].join('\n')
const tables = (): Record<string, Row[]> => ({
  case_documents: [{ id: 'd1', case_id: 'case-1', original_filename: 'synthetic-report.pdf', processing_status: 'ready', content_latest_id: 'c1', complainant_item: null, verified_document_type: null }],
  case_documents_content: [{ id: 'c1', text_content: text }],
})
const model = (lines: string[]) => async () => ({
  document_type: 'bank_access_record',
  access_events: lines.map((quote) => ({ timestamp: `2026-10-02T${quote.slice(14, 22)}`, kind: 'alert_sent', sent_to: null, quote, confidence: 0.9 })),
})
const rows = (db: Record<string, Row[]>, key: string) => (db.case_fact_candidates ?? []).filter((c) => c.fact_key === key)

test('L-56: a record read in part keeps none of its entries and is marked for the pack', async () => {
  const db = tables()
  await ensureReconciled(database(db), 'case-1', model(LINES.slice(0, 2)))
  assert.equal(rows(db, 'access_events').length, 0)
  const marker = rows(db, '_record_unread')
  assert.equal(marker.length, 1)
  assert.equal(marker[0].source_ref.documentId, 'd1')
  assert.equal(marker[0].source_ref.documentType, 'bank_access_record')
})

test('L-56: a record read in full keeps every entry and leaves no marker', async () => {
  const db = tables()
  await ensureReconciled(database(db), 'case-1', model(LINES))
  assert.equal(rows(db, 'access_events').flatMap((c) => c.value as unknown[]).length, 3)
  assert.equal(rows(db, '_record_unread').length, 0)
})
