// U-1 (requirements 15), with B-1 and B-2 approved by Elena, 1 Dec 2026: a case already filed with FIDReC states the
// filing date and reference beside the final reply, and is told neither that the six months have ended nor that FIDReC
// must still receive it. The question on screen is built and kept off until its wording is confirmed. Synthetic values.

import assert from 'node:assert/strict'
import test from 'node:test'

import { assembleFidrecPack, fidrecPackFallback, fidrecRouteFromFacts, fidrecRouteText } from '../../supabase/functions/_shared/facts/fidrec-pack.ts'
import type { SnapshotFacts } from '../../supabase/functions/_shared/facts/validate-output.ts'
import { FIDREC_FILED_QUESTION_ON, fidrecTimelineResponses, readFidrecTimeline, type FidrecTimeline } from '../../lib/journey/fidrec-timeline.ts'
import { accountSrfCase } from '../fixtures/fidrec-update/index.ts'

const route = { available: true, route: 'final_reply', deadline: '2027-02-01' } as never
const finalReply = { date: '2026-08-01', letterEvidenceId: 'E3' }
const DATED = "The institution's letter dated 1 Aug 2026 says it is its final reply (E3)."
const FEE = /If the case goes to adjudication, FIDReC charges individuals a S\$\d+ case fee\./
const filed = { value: 'yes', date: '2026-10-05', reference: 'FDR/EX/0001', channel: null } as const
const B1 = 'The Complainant states the complaint was filed with FIDReC on 5 Oct 2026, reference FDR/EX/0001.'
const B2 = 'The Complainant states the complaint was filed with FIDReC on 5 Oct 2026.'

const text = (today: string, answer: unknown, reply: typeof finalReply | null = finalReply) =>
  fidrecRouteText(route, reply, today, answer as never)

test('B-1 and B-2: the filing date and reference beside the final reply, within the six months and after them', () => {
  for (const today of ['2026-11-01', '2027-06-01']) {
    const withReference = text(today, filed)
    assert.ok(withReference.startsWith(`${DATED} ${B1} `), `${today}: ${withReference}`)
    assert.match(withReference, FEE)
    assert.doesNotMatch(withReference, /must receive|ended on|Six months/)
    const without = text(today, { ...filed, reference: null })
    assert.ok(without.startsWith(`${DATED} ${B2} `), without)
  }
})

test('a filed case with no filing date states no date, and is still not told to file', () => {
  const said = text('2027-06-01', { ...filed, date: null })
  assert.ok(said.startsWith(`${DATED} `), said)
  assert.doesNotMatch(said, /filed with FIDReC on|must receive|ended on/)
})

test('with no dated final reply, the filing sentence follows and "must receive" goes', () => {
  const said = text('2026-11-01', filed, null)
  assert.ok(said.startsWith(`The institution gave its final reply. ${B1} `), said)
  assert.doesNotMatch(said, /must receive/)
})

test('not filed: as before', () => {
  assert.equal(text('2026-11-01', null), fidrecRouteText(route, finalReply, '2026-11-01'))
  assert.equal(text('2026-11-01', { ...filed, value: 'no' }), fidrecRouteText(route, finalReply, '2026-11-01'))
  assert.match(text('2026-11-01', null), /must receive the complaint by/)
})

test('in the pack: with the switch on only', () => {
  const facts = { ...(accountSrfCase.data.facts as object), fidrec_filed: { value: filed, label: 'confirmed' } } as unknown as SnapshotFacts
  const base = { prose: fidrecPackFallback(facts), source: 'fallback' as const, facts, findings: [], evidenceIndex: [], route: fidrecRouteFromFacts(facts, '2026-12-01'), finalReplyUsed: false, today: '2026-12-01' }
  const on = assembleFidrecPack({ ...base, update: { sections: [], citations: [], statements: [], flags: [], generatedOn: '2026-12-01' } })
  assert.ok(on.route.includes(B1), on.route)
  assert.ok(!assembleFidrecPack(base).route.includes('filed with FIDReC on'))
})

const timeline: FidrecTimeline = { complained: false, complaintDate: null, answered: null, replyDate: null, final: null }
const rows = (t: FidrecTimeline) => Object.fromEntries(fidrecTimelineResponses(t).map((r) => [r.question_key, r.response_value]))

test('the question on screen is off until its wording is confirmed', () => {
  assert.equal(FIDREC_FILED_QUESTION_ON, false)
})

test('while it is off, saving the timeline leaves an earlier answer about filing alone', () => {
  assert.ok(!Object.keys(rows(timeline)).some((key) => key.startsWith('journey_fidrec_')))
})

test('asked, the answer is saved as the journey answer and read back', () => {
  const answered = { ...timeline, filed: true, filedDate: '2026-10-05', filedReference: 'FDR/EX/0001' }
  const saved = rows(answered)
  assert.equal(saved.journey_fidrec_filed, 'yes')
  assert.equal(saved.journey_fidrec_date, '2026-10-05')
  assert.equal(saved.journey_fidrec_reference, 'FDR/EX/0001')
  const no = rows({ ...timeline, filed: false })
  assert.deepEqual([no.journey_fidrec_filed, no.journey_fidrec_date, no.journey_fidrec_reference], ['no', '', ''])
  const back = readFidrecTimeline(fidrecTimelineResponses(answered), true)
  assert.deepEqual(back, answered)
})
