import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createSnapshot, loadCurrentSnapshot, loadFactsView } from '../../lib/server/facts/facts-service'
import { differenceNote, differenceOnScreen, differenceTick } from '../../supabase/functions/_shared/facts/difference'
import { buildTier0Input } from '../../supabase/functions/_shared/facts/tier0'

// Requirements 12.11, wording approved by Elena 29 Nov 2026: a difference between the amount lost and the payments
// disputed is shown, and the person corrects a figure or ticks to confirm it. Synthetic values only.

type Row = Record<string, any>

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

const story = 'I lost S$12,900. I paid S$1,200 to Sample Shop on 1 October 2026.'
const extract = async () => ({
  total_loss: [{ amount: 12900, currency: 'SGD', quote: 'I lost S$12,900' }],
  transactions: [{ date: '2026-10-01', amount: 1200, payee: 'Sample Shop', quote: 'I paid S$1,200 to Sample Shop' }],
})

/** A case whose story gives both figures, with every finding answered so that only the figures remain. */
async function answeredCase() {
  const tables: Record<string, Row[]> = { case_story_revisions: [{ id: 'story-1', case_id: 'case-1', revision: 1, story_text: story }] }
  const service = database(tables)
  await loadFactsView(service, 'case-1', 'free', extract)
  for (const finding of tables.case_fact_findings) {
    if (finding.values.length) Object.assign(finding, { status: 'acknowledged', resolution: { kind: 'acknowledged' } })
    else Object.assign(finding, { status: 'resolved', resolution: { kind: 'not_known' } })
  }
  return { tables, service }
}

const figures = { total: 12900, sum: 1200 }

test('a difference stops Continue until it is ticked, and the tick is saved with both figures', async () => {
  const { tables, service } = await answeredCase()
  const view = await loadFactsView(service, 'case-1', 'free', extract)
  assert.deepEqual(view.difference, { total: 12900, sum: 1200, difference: 11700, currency: 'SGD', confirmed: false })
  assert.deepEqual(view.consistencyIssues, [], 'the approved sentence takes the place of the old message')

  const refused = await createSnapshot(service, 'case-1', 'free', 'profile-1', extract)
  assert.equal(refused.ok, false)
  const wrong = await createSnapshot(service, 'case-1', 'free', 'profile-1', extract, { total: 12900, sum: 999 })
  assert.equal(wrong.ok, false, 'a tick for other figures does not count')

  const confirmed = await createSnapshot(service, 'case-1', 'free', 'profile-1', extract, figures)
  assert.equal(confirmed.ok, true)
  const saved = tables.case_fact_snapshots.at(-1)!
  assert.deepEqual(saved.facts.confirmed_difference.value, { total: 12900, sum: 1200, difference: 11700, currency: 'SGD' })
  assert.ok(saved.created_at)

  // Generation goes ahead, and "nothing changed" needs no second tick.
  assert.ok(await loadCurrentSnapshot(service, 'case-1', 'free', saved.id, extract))
  const again = await createSnapshot(service, 'case-1', 'free', 'profile-1', extract)
  assert.equal(again.ok && again.unchanged, true)
})

test('changing a figure clears the tick', async () => {
  const { tables, service } = await answeredCase()
  await createSnapshot(service, 'case-1', 'free', 'profile-1', extract, figures)
  const saved = tables.case_fact_snapshots.at(-1)!
  const loss = tables.case_fact_findings.find((f) => f.fact_key === 'total_loss')!
  loss.resolution = { kind: 'value', value: { amount: 5000, currency: 'SGD', amountSgd: 5000 } }
  loss.status = 'resolved'
  assert.equal(await loadCurrentSnapshot(service, 'case-1', 'free', saved.id, extract), null)
  assert.equal((await createSnapshot(service, 'case-1', 'free', 'profile-1', extract)).ok, false)
})

test('the approved sentences, each in its place', () => {
  const facts = { confirmed_difference: { label: 'confirmed', value: { total: 12900, sum: 1200, difference: 11700, currency: 'SGD' } } } as any
  assert.equal(differenceOnScreen(facts.confirmed_difference.value), 'The amount you lost (S$12,900) and the payments you dispute (S$1,200) differ by S$11,700. Please check both.')
  assert.equal(differenceTick(facts.confirmed_difference.value), 'Both figures are correct. I confirm the difference of S$11,700.')
  assert.equal(differenceNote(facts, 'claimant'), 'The Complainant states a total loss of S$12,900. The payments disputed add up to S$1,200. The Complainant has confirmed both figures.')
  assert.equal(differenceNote(facts, 'you'), 'You state a total loss of S$12,900. The payments you dispute add up to S$1,200. You have confirmed both figures.')
  assert.equal(differenceNote({}, 'claimant'), null)
  // The stored tick is not a fact for the AI to write about.
  const input = buildTier0Input({ facts, findings: [], storyText: null, fidrecCheck: null } as any)
  assert.ok(!JSON.stringify(input).includes('confirmed_difference'))
})

test('the screen shows the sentence and an empty tick box, and the outputs carry the sentence', () => {
  const read = (file: string) => readFileSync(file, 'utf8')
  const panel = read('components/state-machine/facts/confirm-facts-panel.tsx')
  assert.match(panel, /differenceOnScreen\(view\.difference\)/)
  assert.match(panel, /differenceTick\(view\.difference\)/)
  assert.match(panel, /disabled=\{!canContinue \|\| !differenceSettled/)
  assert.match(read('app/api/cases/[caseId]/facts/snapshot/route.ts'), /confirmedDifference/)
  for (const pack of ['bank-pack', 'fidrec-pack']) assert.match(read(`supabase/functions/_shared/facts/${pack}.ts`), /differenceNote\(facts, "claimant"\)/, pack)
  assert.match(read('supabase/functions/bright-function/index.ts'), /differenceNote\(facts, "you"\)/)
})
