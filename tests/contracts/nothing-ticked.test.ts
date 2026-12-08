import { confirmStepStatus } from '../../components/state-machine/facts/confirm-step-status'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { APPROVED, buildSnapshot } from '../../lib/facts'
import { createSnapshot, loadFactsView } from '../../lib/server/facts/facts-service'
import { DISPUTED_PAYMENTS_KEY } from '../../lib/server/facts/statement-payments'

// Elena, 30 Nov 2026: with nothing ticked, Continue stays off until the person ticks a payment or chooses
// "I'm not sure". On staging the screen said "Everything is confirmed." and let them go on. Synthetic values only.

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
const setUp = async () => {
  const tables: Record<string, Row[]> = {
    case_documents: [{ id: 'd1', case_id: 'case-1', original_filename: 'synthetic.pdf', processing_status: 'ready', content_latest_id: 'c1', complainant_item: null }],
    case_documents_content: [{ id: 'c1', text_content: text }],
  }
  const service = database(tables)
  const extract = async () => answer
  const view = () => loadFactsView(service, 'case-1', 'free', extract)
  const confirm = () => createSnapshot(service, 'case-1', 'free', 'profile-1', extract)
  const choose = (ids: string[]) => (tables.case_response_revisions = [{ id: `r-${ids.join()}`, case_id: 'case-1', question_key: DISPUTED_PAYMENTS_KEY, response_value: JSON.stringify(ids) }])
  const asks = async () => {
    const outcome = await confirm()
    return 'blocks' in outcome && outcome.blocks.some((b) => b.reason === 'payments_not_chosen')
  }
  return { view, confirm, choose, asks }
}

test('with nothing ticked the screen waits and the server refuses to confirm', async () => {
  const { view, asks } = await setUp()
  assert.equal((await view()).paymentsUnanswered, true)
  assert.equal(await asks(), true)
})

test('ticking a payment, or choosing "I’m not sure", is an answer', async () => {
  const { view, choose, asks } = await setUp()
  const first = await view()
  choose([first.otherPayments[0].id])
  const ticked = await view()
  assert.deepEqual([ticked.paymentsUnanswered, ticked.paymentsUnsure], [false, false])
  assert.equal(await asks(), false)
  choose(['unsure'])
  const unsure = await view()
  assert.deepEqual([unsure.paymentsUnanswered, unsure.paymentsUnsure, unsure.otherPayments.some((p) => p.ticked)], [false, true, false])
  assert.equal(await asks(), false)
})

test('"I’m not sure" is recorded as the payments not being sure', () => {
  const snapshot = buildSnapshot([], 'free', null, { payments: 'unsure' })
  assert.deepEqual(snapshot.facts.transactions, { value: null, label: 'not_sure' })
})

test('the screen shows the approved sentence and the "I’m not sure" choice', () => {
  assert.equal(APPROVED.noPaymentTicked, "You have not ticked any payment. Tick the payments that are part of this dispute, or choose 'I'm not sure'.")
  const panel = readFileSync('components/state-machine/facts/confirm-facts-panel.tsx', 'utf8')
  assert.match(panel, /refreshing \|\| view\.paymentsUnanswered\}/)
  assert.match(panel, /view\.paymentsUnanswered \? \(\s*<p[^>]*>\{APPROVED\.noPaymentTicked\}/)
  // The payments still to choose count as one fact left to check (the count moved to confirm-step-status, 1 Dec 2026).
  assert.equal(confirmStepStatus({ openCount: 0, paymentsUnanswered: true, differenceOutstanding: false, dates: [] }).left, 1)
  assert.match(readFileSync('components/state-machine/facts/other-payments.tsx', 'utf8'), /I’m not sure/)
})
