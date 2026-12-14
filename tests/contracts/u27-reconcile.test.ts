// U-27 (requirements 15.13): the facts run reads an alerts file from its page-by-page copy, by code, with the year from
// the case's statements. The model is not asked about the alerts. Made-up values only; the model is a stand-in.

import assert from 'node:assert/strict'
import test from 'node:test'
import { ensureReconciled } from '../../lib/server/facts/run-reconcile'
import { MADE_UP_DBS_FILE } from './u27-fixtures/dbs-alerts'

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

const STATEMENT = ['KALLANG BANK STATEMENT OF ACCOUNT (synthetic)', 'Statement date 31 Oct 2026', 'Account ending 4821'].join('\n')
const ROWS = [
  { date: '2026-10-02', amount: 2400, description: 'PAYNOW TRANSFER KALLANG TRADING' },
  { date: '2026-10-02', amount: 2400, description: 'PAYNOW TRANSFER KALLANG TRADING' },
  { date: '2026-10-02', amount: 1600, description: 'PAYNOW TRANSFER KALLANG TRADING' },
]
const ALERT_TEXT = 'Synthetic alerts file, as the upload check transcribed it'

const tables = (opts: { statement?: boolean; transcription?: unknown } = {}): Record<string, Row[]> => ({
  case_documents: [
    { id: 'd1', case_id: 'case-1', original_filename: 'alerts.pdf', processing_status: 'ready', content_latest_id: 'c1', complainant_item: null, verified_document_type: 'PAYMENT_ALERT_SCREENSHOTS' },
    ...(opts.statement === false ? [] : [{ id: 'd2', case_id: 'case-1', original_filename: 'statement.pdf', processing_status: 'ready', content_latest_id: 'c2', complainant_item: null, verified_document_type: 'BANK_STATEMENT' }]),
  ],
  case_documents_content: [
    { id: 'c1', text_content: ALERT_TEXT, content_json: { alert_transcription: 'transcription' in opts ? opts.transcription : JSON.parse(JSON.stringify(MADE_UP_DBS_FILE)) } },
    { id: 'c2', text_content: STATEMENT, content_json: { statement_rows: ROWS } },
  ],
})

const model = (asked: string[]) => async (prompt: string) => {
  asked.push(prompt)
  return { document_type: prompt.includes('STATEMENT OF ACCOUNT') ? 'bank_statement' : 'payment_alerts' }
}
const rows = (db: Record<string, Row[]>, key: string) => (db.case_fact_candidates ?? []).filter((c) => c.fact_key === key)

test('the alerts file gives its timed messages as events, read by code; the model is never sent the alerts', async () => {
  const db = tables()
  const asked: string[] = []
  await ensureReconciled(database(db), 'case-1', model(asked))
  assert.ok(asked.every((p) => !p.includes(ALERT_TEXT)))
  const events = rows(db, 'access_events').flatMap((c) => c.value as Array<Record<string, unknown>>)
  assert.equal(events.length, 11)
  assert.ok(events.every((e) => e.fromAlerts === true))
  assert.equal(events[0].timestamp, '2026-09-28T21:10:00+08:00')
  const [marker] = rows(db, '_alert_file')
  assert.equal(marker.value.used, true)
  assert.deepEqual(marker.value.statement_check, { alerts: 3, payments: 3, agree: true })
})

test('with no statement in the case, the file is not used and the marker says why', async () => {
  const db = tables({ statement: false })
  await ensureReconciled(database(db), 'case-1', model([]))
  assert.equal(rows(db, 'access_events').length, 0)
  assert.equal(rows(db, '_alert_file')[0].value.reason, 'no_year')
})

test('the marker never counts as a fact', async () => {
  const db = tables()
  await ensureReconciled(database(db), 'case-1', model([]))
  assert.ok(!(db.case_fact_findings ?? []).some((f) => f.fact_key === '_alert_file'))
})

test('a file uploaded before U-27, with no page-by-page copy, is read as before', async () => {
  const db = tables({ transcription: undefined })
  const asked: string[] = []
  await ensureReconciled(database(db), 'case-1', model(asked))
  assert.ok(asked.some((p) => p.includes(ALERT_TEXT)))
  assert.equal(rows(db, '_alert_file').length, 0)
})

test('a file that is not from DBS is read as before (DBS first; OCBC and UOB follow)', async () => {
  const other = JSON.parse(JSON.stringify(MADE_UP_DBS_FILE).replace(/DBS/gi, 'KLB').replace(/POSB/g, 'KLBS').replace(/digibank/g, 'klbank'))
  const db = tables({ transcription: other })
  const asked: string[] = []
  await ensureReconciled(database(db), 'case-1', model(asked))
  assert.ok(asked.some((p) => p.includes(ALERT_TEXT)))
  assert.equal(rows(db, '_alert_file').length, 0)
})
