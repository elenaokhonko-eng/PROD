import assert from 'node:assert/strict'
import test from 'node:test'
import { loadFactsView } from '../../lib/server/facts/facts-service'
import { METHOD_ANSWER_KEY } from '../../lib/server/facts/statement-payments'

// Staging, 30 Nov 2026: the statement's own table kept "Not known" after "How were the payments in this statement
// paid?" was answered. Synthetic values only.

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

const lines = ['01 Oct 2026 Sample Payee 100.00', '02 Oct 2026 Sample Grocer 20.00']
const text = ['SYNTHETIC Bank statement of account', ...lines].join('\n')
const answer = {
  document_type: 'bank_statement',
  transactions: lines.map((quote, i) => ({ date: `2026-10-0${i + 1}`, amount: [100, 20][i], currency: 'SGD', payee: ['Sample Payee', 'Sample Grocer'][i], quote, confidence: 0.9 })),
}

test('the statement table shows the method once the question is answered, a single row’s own answer included', async () => {
  const tables: Record<string, Row[]> = {
    case_documents: [{ id: 'd1', case_id: 'case-1', original_filename: 'synthetic.pdf', processing_status: 'ready', content_latest_id: 'c1', complainant_item: null }],
    case_documents_content: [{ id: 'c1', text_content: text }],
  }
  const service = database(tables)
  const extract = async () => answer
  const before = await loadFactsView(service, 'case-1', 'free', extract)
  assert.deepEqual(before.statements[0].payments.map((p) => p.instrument), [null, null])

  const second = before.methodQuestions[0].rows[1].id
  tables.case_response_revisions = [{ id: 'r1', case_id: 'case-1', question_key: METHOD_ANSWER_KEY, response_value: JSON.stringify({ d1: { all: 'bank', rows: { [second]: 'card' } } }) }]
  const after = await loadFactsView(service, 'case-1', 'free', extract)
  assert.deepEqual(after.statements[0].payments.map((p) => p.instrument), ['account_transfer', 'sg_card'])
})
