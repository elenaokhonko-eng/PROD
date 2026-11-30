import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { packDestinationForCases, unfinishedEvaluation } from '../../lib/journey/pack-case'

// Requirements 12.6, decided by Elena 29 Nov 2026: a pack button with any case opens "My cases"; an unfinished free
// evaluation is finished before the pack's payment step. Synthetic ids.

const storied = { id: 'a', primary_narrative: 'Synthetic story.', pack_first_at: null }
const waiting = { id: 'w', primary_narrative: null, pack_first_at: '2026-11-27T00:00:00Z' }

test('with any case, a pack button opens My cases, never a case', () => {
  for (const pack of ['bank', 'fidrec'] as const) {
    for (const cases of [[storied], [waiting], [storied, waiting]]) {
      assert.equal(packDestinationForCases(cases, pack), `/app?pack=${pack}`)
    }
    assert.equal(packDestinationForCases([], pack), null, 'no case: the pack-first step, as before')
  }
})

test('an evaluation is unfinished when there is a story, no evaluation yet and no pack bought', () => {
  const none = { evaluated: false, bankOwned: false, fidrecOwned: false }
  assert.equal(unfinishedEvaluation(storied, none), true)
  assert.equal(unfinishedEvaluation(storied, { ...none, evaluated: true }), false)
  assert.equal(unfinishedEvaluation(storied, { ...none, bankOwned: true }), false)
  assert.equal(unfinishedEvaluation(waiting, none), false, 'an empty case bought for a pack has no evaluation to finish')
})

test('choosing an unfinished case returns to its step, before any payment', () => {
  const page = readFileSync('app/(case)/app/pack/[pack]/page.tsx', 'utf8')
  assert.match(page, /\.from\('case_narratives'\)[\s\S]*tier0_summary/)
  assert.match(page, /if \(unfinishedEvaluation\(chosen, \{ evaluated, \.\.\.owned \}\)\) redirect\(`\/app\/case\/\$\{chosen\.id\}\/dashboard\?pack=\$\{pack\}`\)/)
  assert.ok(page.indexOf('unfinishedEvaluation(chosen') < page.indexOf('<PackFirstClient'))
})

test('no pack card sits on an unfinished evaluation; it follows the finished one', () => {
  const dashboard = readFileSync('app/(case)/app/case/[id]/dashboard/_components/dashboard-client.tsx', 'utf8')
  assert.match(dashboard, /\{askedPack && reportCapability\?\.entitled === true && \[/)
})
