import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { ensureReconciled } from '../../lib/server/facts/run-reconcile'

// Requirements 12.2 and 12.7 (29 Nov 2026). The 150-payment file was read once in eight attempts: a later part kept
// coming back with no payments, and every attempt started again from nothing. Synthetic values only.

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

const row = (i: number) => `2026-10-01  Test payment ${String(i).padStart(4, '0')} to Sample Shop  10.25`
const statement = ['SYNTHETIC TEST STATEMENT', ...Array.from({ length: 150 }, (_, i) => row(i + 1))].join('\n')

function caseTables() {
  return {
    case_documents: [{ id: 'doc-1', case_id: 'case-1', original_filename: 'synthetic.pdf', processing_status: 'ready', content_latest_id: 'content-1', complainant_item: null }],
    case_documents_content: [{ id: 'content-1', text_content: statement }],
  } as Record<string, Row[]>
}

/** A stand-in reader: lists every payment line it is sent, except where `empty` says to answer with none. */
function reader(empty: (part: number, ask: number) => boolean) {
  const asked: Array<{ part: number; prompt: string }> = []
  const extract = async (prompt: string) => {
    const source = prompt.slice(prompt.indexOf('\nSOURCE:\n'))
    const part = Number(/This is part (\d) of 3/.exec(source)?.[1] ?? 1)
    asked.push({ part, prompt: source })
    const lines = source.split('\n').filter((line) => /^2026-10-01 /.test(line))
    const none = empty(part, asked.filter((a) => a.part === part).length)
    return {
      document_type: 'bank_statement',
      transactions: none ? [] : lines.map((line) => ({ date: '2026-10-01', amount: 10.25, currency: 'SGD', payee: 'Sample Shop', instrument: 'other', quote: line, confidence: 0.9 })),
    }
  }
  return { asked, extract }
}

const payments = (tables: Record<string, Row[]>) =>
  tables.case_fact_candidates.filter((c) => c.fact_key === 'transactions').flatMap((c) => c.value).length

test('a part that comes back without its payments is read again on its own, with the reason', async () => {
  const tables = caseTables()
  const { asked, extract } = reader((part, ask) => part === 3 && ask === 1)
  await ensureReconciled(database(tables), 'case-1', extract)
  assert.deepEqual(asked.map((a) => a.part).sort(), [1, 2, 3, 3], 'only the failed part is read twice')
  const again = asked.filter((a) => a.part === 3)[1].prompt
  assert.match(again, /listed 0 payments, but this part has 30 lines with a date and an amount/)
  assert.equal(payments(tables), 150)
  assert.equal(tables.case_fact_reconcile_runs.at(-1)!.status, 'completed')
})

test('a run that still fails keeps what it read, and the next attempt asks only for the failed part', async () => {
  const tables = caseTables()
  const first = reader((part) => part === 3)
  await assert.rejects(ensureReconciled(database(tables), 'case-1', first.extract))
  assert.deepEqual(first.asked.map((a) => a.part).sort(), [1, 2, 3, 3], 'read again once, no more')
  assert.equal(tables.case_fact_reconcile_runs.at(-1)!.status, 'failed')
  assert.equal(payments(tables), 0, 'a failed run states no facts')

  const second = reader(() => false)
  await ensureReconciled(database(tables), 'case-1', second.extract)
  assert.deepEqual(second.asked.map((a) => a.part), [3])
  assert.equal(payments(tables), 150)
})

test('one call that errors does not lose the parts that were still being read', async () => {
  const tables = caseTables()
  const good = reader(() => false)
  await assert.rejects(ensureReconciled(database(tables), 'case-1', async (prompt) => {
    if (/This is part 1 of 3/.test(prompt)) throw new Error('synthetic fault')
    await new Promise((resolve) => setTimeout(resolve, 10))
    return good.extract(prompt)
  }))
  const second = reader(() => false)
  await ensureReconciled(database(tables), 'case-1', second.extract)
  assert.deepEqual(second.asked.map((a) => a.part), [1])
  assert.equal(payments(tables), 150)
})

test('the upload box states the file limit, and states the limits once', () => {
  const panel = readFileSync('components/state-machine/layer1/evidence-upload-panel.tsx', 'utf8').replace(/\s+/g, ' ')
  assert.ok(panel.includes('Up to {MAX_DOCUMENTS} files. PDF, PNG or JPEG, up to 15 MB and {MAX_PDF_PAGES} pages each.'))
  assert.equal(panel.match(/PNG or JPEG/g)?.length, 1)
  assert.match(readFileSync('lib/upload-limits.ts', 'utf8'), /MAX_DOCUMENTS = 10\b/)
})
