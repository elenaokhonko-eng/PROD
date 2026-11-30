import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as packCase from '../../lib/journey/pack-case'

// Elena, 30 Nov 2026: a case has a story or a payment. A record with neither is a shell (a checkout that was left):
// it is not shown in "My cases", it does not send a pack button there, and the next checkout uses it again.
// It is never deleted here, because its Stripe page can still be paid for 24 hours. Synthetic ids.

const storied = { id: 'a', primary_narrative: 'Synthetic story.', pack_first_at: null }
const empty = { id: 'w', primary_narrative: null, pack_first_at: '2026-11-30T00:00:00Z' }
const older = { id: 'o', primary_narrative: null, pack_first_at: null }
const ids = (rows: ReadonlyArray<{ id: string }>) => rows.map((row) => row.id)

test('an empty case that was never paid for is not a case', () => {
  assert.deepEqual(ids(packCase.realCases([storied, empty], [])), ['a'])
  assert.deepEqual(ids(packCase.realCases([empty], [{ case_id: 'w', payment_status: 'pending' }])), [])
  assert.deepEqual(ids(packCase.realCases([empty], [{ case_id: 'w', payment_status: 'cancelled' }])), [])
  assert.deepEqual(ids(packCase.realCases([empty], [{ case_id: 'a', payment_status: 'paid' }])), [], 'another case’s payment')
})

test('a payment makes a case without a story a case, also after a refund or a dispute', () => {
  for (const payment_status of ['paid', 'partially_refunded', 'refunded', 'disputed']) {
    assert.deepEqual(ids(packCase.realCases([empty], [{ case_id: 'w', payment_status }])), ['w'], payment_status)
  }
})

test('only a record opened for a pack can be a shell, so an older case is never hidden', () => {
  assert.deepEqual(ids(packCase.realCases([older], [])), ['o'])
})

test('with only a shell, a pack button goes to its payment step, not to My cases', () => {
  assert.equal(packCase.packDestinationForCases(packCase.realCases([empty], []), 'fidrec'), null)
  assert.equal(packCase.packDestinationForCases(packCase.realCases([empty, storied], []), 'fidrec'), '/app?pack=fidrec')
})

test('the pack step and My cases both leave shells out, and a failed read stops', () => {
  const pack = readFileSync('app/(case)/app/pack/[pack]/page.tsx', 'utf8')
  assert.match(pack, /packDestinationForCases\(realCases\(cases \?\? \[\], purchases\.data \?\? \[\], stripeShown\), pack\)/)
  assert.match(pack, /if \(purchases\.error\) throw/)
  const list = readFileSync('app/(case)/app/page.tsx', 'utf8')
  assert.match(list, /const shown = realCases\(cases \?\? \[\], purchases\.data \?\? \[\], stripeShown\)/)
  assert.match(list, /shown\.map\(/)
  assert.doesNotMatch(list, /cases\.map\(/)
})

test('the payment notice still knows about a shell, and nothing deletes one', () => {
  const list = readFileSync('app/(case)/app/page.tsx', 'utf8')
  assert.match(list, /awaitingStory: waiting\.length > 0/)
  assert.match(list, /const waiting = \(cases \?\? \[\]\)\.filter\(isAwaitingStory\)/)
  for (const path of ['app/(case)/app/page.tsx', 'app/(case)/app/pack/[pack]/page.tsx', 'app/api/cases/pack-first/route.ts']) {
    assert.doesNotMatch(readFileSync(path, 'utf8'), /\.delete\(/, path)
  }
})
