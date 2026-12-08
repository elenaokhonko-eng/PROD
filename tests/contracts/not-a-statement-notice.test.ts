import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { APPROVED, moneyTakenFrom } from '../../lib/facts'
import { loadFactsView } from '../../lib/server/facts/facts-service'

// Elena, 30 Nov 2026: a file with payment lines that is not treated as a statement must not be passed over silently.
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

const lines = ['03 Aug 2026 Transfer to SAMPLE MARKER TRADING S$410.00', '04 Aug 2026 Transfer to SAMPLE MARKER TRADING S$220.50']
const view = async (text: string, answer: Record<string, unknown>) =>
  loadFactsView(
    database({
      case_documents: [{ id: 'd1', case_id: 'case-1', original_filename: 'synthetic-letter.pdf', processing_status: 'ready', content_latest_id: 'c1', complainant_item: null }],
      case_documents_content: [{ id: 'c1', text_content: text }],
    }),
    'case-1', 'free', async () => answer,
  )
const letter = ['SAMPLE HARBOUR BANK', 'Dear Customer,', ...lines].join('\n')
const payments = lines.map((quote, i) => ({ date: `2026-08-0${i + 3}`, amount: [410, 220.5][i], currency: 'SGD', payee: 'SAMPLE MARKER TRADING', quote, confidence: 0.9 }))

for (const [name, answer] of [
  ['a bank letter', { document_type: 'bank_correspondence', transactions: payments }],
  ['a police report', { document_type: 'police_report', transactions: payments }],
  ['a file of no named kind that gave no facts', { document_type: 'other' }],
] as const) {
  test(`${name} with payment lines is named to the person, and is not shown as a statement`, async () => {
    const got = await view(letter, answer)
    assert.deepEqual(got.notReadAsStatements, ['synthetic-letter.pdf'])
    assert.deepEqual(got.statements, [])
  })
}

test('a statement is not named, and neither is a letter with a single dated amount', async () => {
  const statement = await view(['SYNTHETIC account statement', ...lines].join('\n'), { document_type: 'bank_statement', transactions: payments })
  assert.deepEqual(statement.notReadAsStatements, [])
  const one = await view(['SAMPLE HARBOUR BANK', lines[0]].join('\n'), { document_type: 'bank_correspondence' })
  assert.deepEqual(one.notReadAsStatements, [])
})

test('the confirm screen shows the approved notice', () => {
  assert.equal(
    APPROVED.paymentLinesNotTaken('synthetic-letter.pdf'),
    'synthetic-letter.pdf has lines that look like payments. We did not read them as payments because it does not look like a bank or card statement. If it is one, please upload the statement as downloaded from your bank.',
  )
  assert.match(readFileSync('components/state-machine/facts/confirm-facts-panel.tsx', 'utf8'), /view\.notReadAsStatements\.map\([\s\S]{0,200}APPROVED\.paymentLinesNotTaken\(name\)/)
})

test('the FIDReC form of another account, approved by Elena', () => {
  assert.equal(
    moneyTakenFrom({ account_types: { value: ['savings_or_current', 'other'], label: 'confirmed' } }, 'complainant'),
    "The money was taken from the Complainant's bank account and another account of the Complainant's.",
  )
})
