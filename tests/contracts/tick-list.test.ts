import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { parseFactExtraction, type FactCandidate } from '../../lib/facts'
import { mergeDocumentParts } from '../../lib/server/facts/document-parts'
import { createSnapshot, loadFactsView } from '../../lib/server/facts/facts-service'
import { DISPUTED_PAYMENTS_KEY } from '../../lib/server/facts/statement-payments'

// Requirements 12.3 and the carried-forward ticks, approved by Elena 29 Nov 2026. A statement's payments are never set
// aside by one low score, and none is hidden: the person ticks the ones in dispute. Synthetic values only.

const lines = ['01 Oct 2026 Sample Scam Payee 100.00', '02 Oct 2026 Sample Grocer 20.00', '03 Oct 2026 Sample Cafe 5.00']
const text = ['SYNTHETIC Bank statement of account', ...lines].join('\n')
const row = (i: number, payee: string, confidence: number) => ({
  date: `2026-10-0${i + 1}`, amount: [100, 20, 5][i], currency: 'SGD', payee, instrument: 'account_transfer', quote: lines[i], confidence,
})
const answer = { document_type: 'bank_statement', transactions: [row(0, 'Sample Scam Payee', 0.9), row(1, 'Sample Grocer', 0.3), row(2, 'Sample Cafe', 0.2)] }
const source = { sourceType: 'document' as const, sourceRef: { sourceKey: 'document:content:c1', documentId: 'd1', documentName: 'synthetic.pdf' } }
const payments = (candidates: FactCandidate[]) =>
  candidates.filter((c) => c.factKey === 'transactions').map((c) => [(c.value as unknown[]).length, c.sourceRef.context])

// Elena, 30 Nov 2026: nothing from an AI-read statement is pre-listed, however sure the reading is.
test('no row of an AI-read statement is pre-listed; every row is kept for ticking', () => {
  const parsed = parseFactExtraction(answer, text, source)
  assert.deepEqual(payments(parsed), [[3, true]])
  assert.deepEqual(payments(mergeDocumentParts([parsed, parsed])), [[6, true]])
})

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

const documentCase = (): Record<string, Row[]> => ({
  case_documents: [{ id: 'd1', case_id: 'case-1', original_filename: 'synthetic.pdf', processing_status: 'ready', content_latest_id: 'c1', complainant_item: null }],
  case_documents_content: [{ id: 'c1', text_content: text }],
})

test('the other payments are listed for ticking; a ticked one becomes disputed and is shown by the statement', async () => {
  const tables = documentCase()
  const service = database(tables)
  let calls = 0
  const extract = async () => (calls++, answer)
  const before = await loadFactsView(service, 'case-1', 'free', extract)
  const disputed = () => tables.case_fact_findings.filter((f) => f.fact_key === 'transactions' && !f.invalidated_at).at(-1)!
  assert.equal(disputed().values.length, 0)
  assert.deepEqual(before.otherPayments.map((p) => [p.payee, p.amount, p.ticked]), [['Sample Scam Payee', 'S$100', false], ['Sample Grocer', 'S$20', false], ['Sample Cafe', 'S$5', false]])

  tables.case_response_revisions = [{ id: 'r1', case_id: 'case-1', question_key: DISPUTED_PAYMENTS_KEY, response_value: JSON.stringify([before.otherPayments[0].id, before.otherPayments[1].id]) }]
  const after = await loadFactsView(service, 'case-1', 'free', extract)
  assert.equal(calls, 1, 'ticking reads nothing again')
  assert.deepEqual(disputed().values[0].value.map((t: any) => t.payee), ['Sample Scam Payee', 'Sample Grocer'])
  assert.equal(disputed().values.length, 1)
  assert.equal(disputed().values[0].sources[0].sourceType, 'document')
  assert.deepEqual(after.otherPayments.map((p) => p.ticked), [true, true, false], 'a ticked row stays in the list, ticked')
})

// Elena, 30 Nov: which sentence heads the list depends on whether any payment was listed before ticking.
test('a tick does not count as a payment listed beforehand; one in the story does', async () => {
  const tables = documentCase()
  const service = database(tables)
  const before = await loadFactsView(service, 'case-1', 'free', async () => answer)
  assert.equal(before.paymentsPreListed, false)
  tables.case_response_revisions = [{ id: 'r1', case_id: 'case-1', question_key: DISPUTED_PAYMENTS_KEY, response_value: JSON.stringify([before.otherPayments[0].id]) }]
  assert.equal((await loadFactsView(service, 'case-1', 'free', async () => answer)).paymentsPreListed, false)

  const story = 'I paid S$1,200 to Sample Shop on 1 October 2026.'
  const both = { ...documentCase(), case_story_revisions: [{ id: 's1', case_id: 'case-1', revision: 1, story_text: story }] }
  const view = await loadFactsView(database(both), 'case-1', 'free', async (_p: string, schema: string) =>
    schema === 'facts_document' ? answer : { transactions: [{ date: '2026-10-01', amount: 1200, payee: 'Sample Shop', quote: story }] })
  assert.equal(view.paymentsPreListed, true)
})

test('with nothing the AI tied to the scam, every row is still offered', async () => {
  const none = { ...answer, transactions: answer.transactions.map((t) => ({ ...t, confidence: 0.3 })) }
  const view = await loadFactsView(database(documentCase()), 'case-1', 'free', async () => none)
  assert.equal(view.otherPayments.length, 3)
})

test('a tick given at one stage carries to the next while the figures are unchanged', async () => {
  const story = 'I lost S$12,900. I paid S$1,200 to Sample Shop on 1 October 2026.'
  const tables: Record<string, Row[]> = { case_story_revisions: [{ id: 's1', case_id: 'case-1', revision: 1, story_text: story }] }
  const service = database(tables)
  const extract = async () => ({
    total_loss: [{ amount: 12900, currency: 'SGD', quote: 'I lost S$12,900' }],
    transactions: [{ date: '2026-10-01', amount: 1200, payee: 'Sample Shop', quote: 'I paid S$1,200 to Sample Shop' }],
  })
  await loadFactsView(service, 'case-1', 'free', extract)
  for (const f of tables.case_fact_findings) {
    Object.assign(f, f.values.length ? { status: 'acknowledged', resolution: { kind: 'acknowledged' } } : { status: 'resolved', resolution: { kind: 'not_known' } })
  }
  assert.equal((await createSnapshot(service, 'case-1', 'free', 'p', extract, { total: 12900, sum: 1200 })).ok, true)
  // The bank stage has no confirmation of its own yet.
  tables.case_fact_snapshots.forEach((s) => (s.stage = 'free'))
  const bank = await loadFactsView(service, 'case-1', 'bank', extract)
  assert.equal(bank.difference?.confirmed, true)
})

test('the screen shows the approved sentence over the other payments', () => {
  const component = readFileSync('components/state-machine/facts/other-payments.tsx', 'utf8')
  assert.ok(component.includes('These payments are also in your statement. Tick any that are part of this dispute.'))
  assert.ok(component.includes('These payments are in your statement. Tick the ones that are part of this dispute.'))
  const panel = readFileSync('components/state-machine/facts/confirm-facts-panel.tsx', 'utf8')
  assert.match(panel, /<OtherPayments [^>]*preListed=\{view\.paymentsPreListed\}/)
  assert.match(readFileSync('app/api/cases/[caseId]/facts/payments/route.ts', 'utf8'), /!access\.isOwner/)
  assert.match(readFileSync('lib/server/facts/run-reconcile.ts', 'utf8'), /filter\(\(c\) => c\.factKey === "transactions"\)/)
})
