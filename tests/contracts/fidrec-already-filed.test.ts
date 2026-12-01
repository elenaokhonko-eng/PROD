// U-1 (requirements section 15, Elena, 30 Nov 2026): where the complaint has already been filed with FIDReC, "Filing
// with FIDReC" does not print that the six months have ended. With the update's switch on only. Synthetic values.
// The filing sentence (B-1, B-2) is checked in fidrec-filed-wording.test.ts.

import assert from 'node:assert/strict'
import test from 'node:test'

import { assembleFidrecPack, fidrecPackFallback, fidrecRouteFromFacts, type SnapshotFacts } from '../../lib/facts'

const TODAY = '2026-11-30'
const update = { sections: [], citations: [], statements: [], flags: [], generatedOn: TODAY }
const event = (value: string, date: string) => ({ value: { value, date, reference: 'SYN-1', channel: null }, label: 'claimant_only' })

function route(options: { replyDate: string; filed: 'yes' | 'no' | null; switchOn: boolean }) {
  const facts = {
    bank_reply: { value: { status: 'final_reply', date: options.replyDate }, label: 'claimant_only' },
    written_complaint_sent: event('yes', '2025-01-10'),
    ...(options.filed ? { fidrec_filed: event(options.filed, '2025-04-01') } : {}),
  } as unknown as SnapshotFacts
  return assembleFidrecPack({
    prose: fidrecPackFallback(facts), source: 'fallback', facts, findings: [], evidenceIndex: [],
    route: fidrecRouteFromFacts(facts, TODAY), finalReplyUsed: false, today: TODAY,
    update: options.switchOn ? update : null,
  }).route
}
const OLD = '2025-02-01' // six months ended 1 Aug 2025
const RECENT = '2026-11-01'

test('filed already: the final reply date is stated, and nothing says the six months have ended', () => {
  const text = route({ replyDate: OLD, filed: 'yes', switchOn: true })
  assert.match(text, /The Complainant states the final reply is dated 1 Feb 2025\./)
  assert.doesNotMatch(text, /Six months from that date ended|within six months|must receive/)
  assert.match(text, /case fee/)
})

test('not filed, or not answered: unchanged, the ended date is printed', () => {
  for (const filed of ['no', null] as const) assert.match(route({ replyDate: OLD, filed, switchOn: true }), /Six months from that date ended on 1 Aug 2025/)
})

// Changed with Elena's approval of 1 Dec 2026: it has been received, so the pack no longer says when it must be.
test('filed already, within the six months: not told that FIDReC must still receive it', () => {
  assert.doesNotMatch(route({ replyDate: RECENT, filed: 'yes', switchOn: true }), /must receive/)
  assert.match(route({ replyDate: RECENT, filed: 'no', switchOn: true }), /must receive the complaint by/)
})

test('switch off: unchanged whatever was answered', () => {
  assert.equal(route({ replyDate: OLD, filed: 'yes', switchOn: false }), route({ replyDate: OLD, filed: null, switchOn: false }))
})
