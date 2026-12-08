import assert from 'node:assert/strict'
import test from 'node:test'
import { plainWords } from '../../lib/facts'
import { loadFactsView } from '../../lib/server/facts/facts-service'

// Faults from the staging run of 30 Nov 2026 on 06ff102. Synthetic values only.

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

// A long statement whose first pages hold no payment: the shape of the made-up "last page" file.
const filler = Array.from({ length: 600 }, (_, i) => `Note ${i}: this made-up paragraph only fills the page with words so that the file is read in parts.`)
const last = ['14 Oct 2026 FAST transfer to SAMPLE MARKER TRADING S$4,321.09', '15 Oct 2026 FAST transfer to SAMPLE MARKER TRADING S$1,234.56']
const text = ['SYNTHETIC BANK account statement', ...filler, ...last].join('\n')
const found = last.map((line, i) => ({ date: `2026-10-1${4 + i}`, amount: [4321.09, 1234.56][i], currency: 'SGD', payee: 'SAMPLE MARKER TRADING', quote: line, confidence: 0.95 }))
const tables = (): Record<string, Row[]> => ({
  case_documents: [{ id: 'd1', case_id: 'case-1', original_filename: 'synthetic.pdf', processing_status: 'ready', content_latest_id: 'c1', complainant_item: null }],
  case_documents_content: [{ id: 'c1', text_content: text }],
})
const reader = (kindOfLast: string) => async (prompt: string) =>
  prompt.includes(last[0]) ? { document_type: kindOfLast, transactions: found } : { document_type: 'other' }

for (const [said, name] of [['bank_statement', 'a later part names it a statement'], ['other', 'only its heading names it a statement']]) {
  test(`payments are not lost when the first part names no kind and ${name}`, async () => {
    const view = await loadFactsView(database(tables()), 'case-1', 'free', reader(said))
    assert.deepEqual(view.otherPayments.map((p) => [p.amount, p.ticked]), [['S$4,321.09', false], ['S$1,234.56', false]])
  })
}

test('"confirmed payment information" is not left in a pack', () => {
  assert.equal(plainWords('The confirmed payment information records 146 payments.', 'me'), 'The confirmed facts record 146 payments.')
  assert.equal(plainWords('The confirmed payment account is a savings account.'), 'The confirmed payment account is a savings account.')
})
