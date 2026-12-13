// U-12: the reading of a file of alert screenshots as the runner does it. Every alert line holds a date and an amount and
// none is a payment, so the check for payments lost from a statement must not apply to it. Synthetic values only; the
// model is a stand-in.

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

const alert = (i: number) => `14 Aug 2026 ${String(8 + Math.floor(i / 60)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')} Synthetic Bank alert: you paid S$${(10 + i).toFixed(2)} to SAMPLE PAYEE ${i}`
const text = ['Synthetic Bank statement alerts', ...Array.from({ length: 143 }, (_, i) => alert(i))].join('\n')
const tables = (): Record<string, Row[]> => ({
  case_documents: [{ id: 'd1', case_id: 'case-1', original_filename: 'synthetic.pdf', processing_status: 'ready', content_latest_id: 'c1', complainant_item: null, verified_document_type: 'PAYMENT_ALERT_SCREENSHOTS' }],
  case_documents_content: [{ id: 'c1', text_content: text }],
})

// The parts are read at the same time, so the order in which they reach the model is not fixed: nothing here may rest on it.
const FIRST_PART = 'This is part 1 of '

/** Answers each part with one entry per alert line it was sent, and, as the model may, names a later part a statement. */
const model = (asked: string[], entries: (lines: string[]) => string[] = (all) => all) => async (prompt: string) => {
  asked.push(prompt)
  const lines = [...new Set(prompt.split('\n').filter((l) => /Synthetic Bank alert: you paid/.test(l)))]
  return {
    document_type: prompt.includes(FIRST_PART) ? 'payment_alerts' : 'bank_statement',
    access_events: entries(lines).map((quote) => ({ timestamp: `2026-08-14T${quote.slice(12, 17)}`, kind: 'alert_sent', payment_alert: true, quote, confidence: 0.9 })),
  }
}
const stored = (db: Record<string, Row[]>, key: string) =>
  (db.case_fact_candidates ?? []).filter((c) => c.fact_key === key).flatMap((c) => c.value as unknown[])

test('143 alerts are read as events, with no payment and nothing read again as lost', async () => {
  const db = tables()
  const asked: string[] = []
  await ensureReconciled(database(db), 'case-1', model(asked))
  assert.equal(stored(db, 'access_events').length, 143)
  assert.equal(stored(db, 'transactions').length, 0)
  // 143 lines go in three parts of at most 60: three calls means no part was read again as having lost payments.
  assert.equal(asked.length, 3)
  const later = asked.filter((p) => !p.includes(FIRST_PART))
  assert.equal(later.length, 2)
  assert.ok(later.every((p) => p.includes('of a list of alert messages, not a statement.')))
})

test('a reading that misses some alerts keeps none of them', async () => {
  const db = tables()
  await ensureReconciled(database(db), 'case-1', model([], (lines) => lines.slice(1)))
  assert.equal(stored(db, 'access_events').length, 0)
})
