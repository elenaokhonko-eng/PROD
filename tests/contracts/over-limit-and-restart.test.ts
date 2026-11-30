import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { factsPollInterval } from '../../hooks/state-machine/facts/use-case-facts'
import { ensureReconciled, FactsRestartLimitError, FactsTooManyPaymentsError, overPaymentLimit } from '../../lib/server/facts/run-reconcile'

// Requirements 12.13 (Elena's Test 2, 29 Nov 2026): a case over the payment limit was read 25 times, 379 AI calls,
// and never told. Synthetic values only.

type Row = Record<string, any>

/** Just enough of the database client for a reconcile run, held in memory. */
function database(tables: Record<string, Row[]>) {
  let nextId = 0
  const from = (name: string) => {
    const rows = (tables[name] ??= [])
    const filters: Array<(row: Row) => boolean> = []
    let write: { kind: 'insert' | 'update'; value: any } | null = null
    const run = () => {
      if (write?.kind === 'insert') {
        const added = [write.value].flat().map((row) => ({ id: `id-${++nextId}`, created_at: new Date().toISOString(), status: 'running', invalidated_at: null, ...row }))
        rows.push(...added)
        return added
      }
      const found = rows.filter((row) => filters.every((keep) => keep(row)))
      if (write?.kind === 'update') found.forEach((row) => Object.assign(row, write!.value))
      return found
    }
    const query: any = {
      select: () => query,
      order: () => query,
      limit: () => query,
      gte: () => query,
      eq: (column: string, value: unknown) => (filters.push((row) => row[column] === value), query),
      is: (column: string, value: unknown) => (filters.push((row) => row[column] === value), query),
      in: (column: string, values: unknown[]) => (filters.push((row) => values.includes(row[column])), query),
      insert: (value: unknown) => ((write = { kind: 'insert', value }), query),
      update: (value: unknown) => ((write = { kind: 'update', value }), query),
      single: async () => ({ data: run()[0] ?? null, error: null }),
      maybeSingle: async () => ({ data: run().at(-1) ?? null, error: null }),
      then: (resolve: (result: unknown) => unknown) => resolve({ data: run(), error: null }),
    }
    return query
  }
  return { from } as any
}

const line = (i: number) => `2026-10-01  Test payment ${i} to Sample Shop  10.25`
const lines = (count: number, from = 1) => Array.from({ length: count }, (_, i) => line(from + i)).join('\n')

function caseWith(...texts: string[]) {
  return {
    case_documents: texts.map((_, i) => ({ id: `doc-${i}`, case_id: 'case-1', original_filename: `synthetic-${i}.pdf`, processing_status: 'ready', content_latest_id: `content-${i}`, complainant_item: null })),
    case_documents_content: texts.map((text, i) => ({ id: `content-${i}`, text_content: text })),
  } as Record<string, Row[]>
}

test('more than 180 payment lines across the files: no AI call and no reading is started', async () => {
  const tables = caseWith(lines(130), lines(51, 131))
  let calls = 0
  await assert.rejects(ensureReconciled(database(tables), 'case-1', async () => (calls++, {})), FactsTooManyPaymentsError)
  assert.equal(calls, 0)
  assert.equal((tables.case_fact_reconcile_runs ?? []).length, 0)
})

test('180 payment lines are still read', async () => {
  let calls = 0
  const extract = async (prompt: string) => {
    calls++
    const sent = prompt.split('\n').filter((text) => /^2026-10-01 /.test(text))
    return { document_type: 'bank_statement', transactions: sent.map((quote) => ({ date: '2026-10-01', amount: 10.25, quote, confidence: 0.9 })) }
  }
  await ensureReconciled(database(caseWith(lines(130), lines(50, 131))), 'case-1', extract)
  assert.ok(calls > 0)
})

test('the person is shown the approved over-the-limit sentence, with no Try again', () => {
  const route = readFileSync('app/api/cases/[caseId]/facts/route.ts', 'utf8')
  assert.match(route, /FactsTooManyPaymentsError[\s\S]*reason: "too_many_payments"[\s\S]*status: 422/)
  const panel = readFileSync('components/state-machine/facts/confirm-facts-panel.tsx', 'utf8')
  assert.match(panel, /APPROVED\.tooManyPayments/)
  assert.match(panel, /!tooMany &&/)
})

test('the page stops asking by itself once a request has failed', () => {
  assert.equal(factsPollInterval({ status: 'success', data: { inProgress: true } }), 5_000)
  // The library keeps the last good answer after a failure; that must not keep the timer going.
  assert.equal(factsPollInterval({ status: 'error', data: { inProgress: true } }), false)
  assert.equal(factsPollInterval({ status: 'success', data: { findings: [] } }), false)
  assert.equal(factsPollInterval({ status: 'pending', data: undefined }), false)
})

// Elena, 29 Nov: "a failed reading restarts by itself at most twice".
const failing = () => {
  const tables = caseWith(lines(5))
  let calls = 0
  const read = (automatic: boolean) => ensureReconciled(database(tables), 'case-1', async () => {
    calls++
    throw new Error('synthetic fault')
  }, { automatic })
  return { tables, read, calls: () => calls }
}

test('a failed reading is started by itself at most twice more, then only when the person asks', async () => {
  const { tables, read, calls } = failing()
  for (let i = 0; i < 3; i++) await assert.rejects(read(true), (error) => !(error instanceof FactsRestartLimitError))
  assert.equal(tables.case_fact_reconcile_runs.length, 3)
  const before = calls()
  await assert.rejects(read(true), FactsRestartLimitError)
  assert.equal(calls(), before, 'no AI call once the limit is reached')
  assert.equal(tables.case_fact_reconcile_runs.length, 3)
  await assert.rejects(read(false), (error) => !(error instanceof FactsRestartLimitError))
  assert.equal(tables.case_fact_reconcile_runs.length, 4)
})

test('a changed file starts afresh, and only the page marks a request as the person asking', async () => {
  const { tables, read } = failing()
  for (let i = 0; i < 3; i++) await assert.rejects(read(true))
  tables.case_documents_content[0].text_content = lines(6)
  tables.case_documents[0].content_latest_id = 'content-new'
  tables.case_documents_content.push({ id: 'content-new', text_content: lines(6) })
  await assert.rejects(read(true), (error) => !(error instanceof FactsRestartLimitError))
  const route = readFileSync('app/api/cases/[caseId]/facts/route.ts', 'utf8')
  assert.match(route, /automatic: !new URL\(request\.url\)\.searchParams\.has\("retry"\)/)
  const panel = readFileSync('components/state-machine/facts/confirm-facts-panel.tsx', 'utf8')
  assert.match(panel, /facts\.tryAgain\(\)/)
})

// Requirements 12.13 item 2: the person is told on the upload screen.
test('the upload screen is told when the files are over the limit, without any AI call', async () => {
  assert.equal(await overPaymentLimit(database(caseWith(lines(130), lines(51, 131))), 'case-1'), true)
  assert.equal(await overPaymentLimit(database(caseWith(lines(180))), 'case-1'), false)
  const panel = readFileSync('components/state-machine/layer1/evidence-upload-panel.tsx', 'utf8')
  assert.match(panel, /usePaymentLimit\(/)
  assert.match(panel, /APPROVED\.tooManyPayments/)
})

// Elena, 30 Nov 2026 (F2): files that arrive first may be read; no reading starts once the total passes the limit.
test('no reading starts after the total passes the limit', async () => {
  const tables = caseWith(lines(60))
  const service = database(tables)
  let calls = 0
  const extract = async () => (calls++, {})
  await ensureReconciled(service, 'case-1', extract).catch(() => {})
  const before = calls
  assert.ok(before > 0, 'a case under the limit is read')
  Object.assign(tables, caseWith(lines(60), lines(121, 61)))
  const runs = (tables.case_fact_reconcile_runs ?? []).length
  await assert.rejects(ensureReconciled(service, 'case-1', extract), FactsTooManyPaymentsError)
  assert.equal(calls, before)
  assert.equal((tables.case_fact_reconcile_runs ?? []).length, runs)
})
