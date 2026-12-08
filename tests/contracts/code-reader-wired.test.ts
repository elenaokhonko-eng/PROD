import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { loadFactsView } from '../../lib/server/facts/facts-service'
import { overPaymentLimit } from '../../lib/server/facts/run-reconcile'
import { DISPUTED_PAYMENTS_KEY, METHOD_ANSWER_KEY } from '../../lib/server/facts/statement-payments'

// Requirements 12.2 item 2, 12.16 and 12.17 O-7, Elena 29 Nov 2026: rows the code reads are not sent to the AI and do
// not count towards the limit; the person ticks the disputed ones and says how a statement's payments were paid.
// Synthetic values only.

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

const count = 200
const payments = Array.from({ length: count }, (_, i) => ({ date: '2026-10-01', amount: 10 + i, description: i === 0 ? 'PayNow Sample Payee' : `Sample Shop ${i}` }))
const text = ['SYNTHETIC Bank statement of account', ...payments.map((p) => `01 Oct 2026 ${p.description} ${p.amount.toFixed(2)}`)].join('\n')
const caseTables = (): Record<string, Row[]> => ({
  case_documents: [{ id: 'd1', case_id: 'case-1', original_filename: 'synthetic.pdf', processing_status: 'ready', content_latest_id: 'c1', complainant_item: null }],
  case_documents_content: [{ id: 'c1', text_content: text, content_json: { statement_rows: payments } }],
})

test('rows the code read are not sent to the AI, do not count towards the limit, and are listed to tick', async () => {
  const tables = caseTables()
  const sent: string[] = []
  const extract = async (prompt: string) => (sent.push(prompt), { document_type: 'bank_statement' })
  assert.equal(await overPaymentLimit(database(tables), 'case-1'), false)
  const view = await loadFactsView(database(tables), 'case-1', 'free', extract)
  assert.equal(sent.length, 1)
  assert.ok(sent[0].split('\n').filter((line) => /^01 Oct 2026/.test(line)).length <= 5, 'only a few rows, to name the kind of document')
  assert.equal(view.otherPayments.length, count)
  assert.equal(view.otherPayments[0].payee, 'PayNow Sample Payee')
  assert.equal(view.statements[0].payments.length, count)
})

test('one answer says how a statement’s payments were paid; one row can be changed', async () => {
  const tables = caseTables()
  const service = database(tables)
  const extract = async () => ({ document_type: 'bank_statement' })
  const first = await loadFactsView(service, 'case-1', 'free', extract)
  assert.equal(first.methodQuestions.length, 1)
  assert.equal(first.methodQuestions[0].rows.length, count - 1, 'the PayNow row is already clear')
  const [a, b] = first.methodQuestions[0].rows
  tables.case_response_revisions = [
    { id: 'r1', case_id: 'case-1', question_key: METHOD_ANSWER_KEY, response_value: JSON.stringify({ [first.methodQuestions[0].key]: { all: 'card', rows: { [b.id]: 'unsure' } } }) },
    { id: 'r2', case_id: 'case-1', question_key: DISPUTED_PAYMENTS_KEY, response_value: JSON.stringify(first.otherPayments.slice(0, 3).map((p) => p.id)) },
  ]
  const after = await loadFactsView(service, 'case-1', 'free', extract)
  assert.equal(after.methodQuestions[0].answer, 'card')
  const disputed = tables.case_fact_findings.filter((f) => f.fact_key === 'transactions' && !f.invalidated_at).at(-1)!.values[0].value
  assert.deepEqual(disputed.map((t: any) => [t.payee, t.instrument, t.channel]), [
    ['PayNow Sample Payee', 'account_transfer', null], [a.payee, 'sg_card', null], [b.payee, null, 'Not sure'],
  ])
})

test('the processing step keeps the rows, and the screen asks with the approved words', () => {
  const edge = readFileSync('supabase/functions/evidence_processed_v2/index.ts', 'utf8')
  assert.match(edge, /readStatementRows\(/)
  assert.match(edge, /statement_rows/)
  const component = readFileSync('components/state-machine/facts/statement-method.tsx', 'utf8')
  for (const words of ['How were the payments in this statement paid?', 'Change for one payment', 'Bank transfer', "'Card'",
    'An e-wallet or payment app (money was taken from it)', 'Something else', "I'm not sure"]) assert.ok(component.includes(words), words)
  assert.match(readFileSync('components/state-machine/facts/confirm-facts-panel.tsx', 'utf8'), /<StatementMethods /)
})
