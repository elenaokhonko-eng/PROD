// Elena, 1 Dec 2026: a case filed with FIDReC is never told to file or that time is running out; the question is asked
// once (the journey question); every checklist on screen says "you", the Bank dispute pack's included. B-2a for a
// filed case with no date. Synthetic values only.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { assembleBankPack, bankPackFallback } from '../../supabase/functions/_shared/facts/bank-pack.ts'
import { fidrecRouteText } from '../../supabase/functions/_shared/facts/fidrec-pack.ts'
import { CREDIT_BUREAU_REPORT_SUGGESTION } from '../../supabase/functions/_shared/facts/free-sections.ts'
import { assessSrf, srfAssessmentText, srfFactsFromSnapshot } from '../../supabase/functions/_shared/facts/rules/srf.ts'
import { buildBankPackUpdate } from '../../supabase/functions/_shared/facts/update/bank-pack-update.ts'
import { createFakeClauseProvider } from '../../supabase/functions/_shared/facts/update/contract.ts'
import type { SnapshotFacts } from '../../supabase/functions/_shared/facts/validate-output.ts'
import { recommend, type RecommendFacts } from '../../lib/facts'
import { fidrecTimelineResponses } from '../../lib/journey/fidrec-timeline.ts'
import { syntheticCorpus } from '../fixtures/fidrec-update/index.ts'

const yes = (date: string | null = null) => ({ value: 'yes' as const, date, reference: null, channel: null })
const reply = (date: string) => ({ status: 'final_reply' as const, date, outcome: 'rejected' as const, qualifies: 'yes' as const, reference: null })
const base: RecommendFacts = {
  reportedToBank: yes('2026-01-01'), writtenComplaint: yes('2026-01-02'), bankReply: null, fidrecFiled: yes('2026-05-01'),
  totalLoss: { amount: 2400, currency: 'SGD', amountSgd: 2400 }, recovered: null, institutions: [{ name: 'Synthetic Bank', type: 'bank' }],
}
const TO_FILE = /File with FIDReC|Six months from that date ended|six-month window|within six months|within 6 months|filing earlier|days left|go to FIDReC/i
const said = (r: ReturnType<typeof recommend>) => [...r.reasons, ...r.guidance, ...r.notes].join(' ')

test('filed: no filing deadline, no "ended" note and no early-filing note, whatever the date of the reply', () => {
  for (const date of ['2026-11-01', '2025-01-01']) {
    const r = recommend({ ...base, bankReply: reply(date) }, { today: '2026-12-01', bankPackEnabled: true })
    assert.equal(r.filed, true, date)
    assert.equal(r.deadline, null, date)
    assert.doesNotMatch(said(r), TO_FILE, date)
    assert.ok(!r.products.some((p) => p.product === 'fidrec_pack' && p.state !== 'available'), date)
  }
  const early = recommend({ ...base, writtenComplaint: yes('2026-11-20') }, { today: '2026-12-01', bankPackEnabled: true })
  assert.doesNotMatch(said(early), TO_FILE)
})

test('filed and offered a full refund: still nothing about filing', () => {
  const r = recommend({ ...base, bankReply: { ...reply('2025-01-01'), outcome: 'full_offer' } }, { today: '2026-12-01', bankPackEnabled: true })
  assert.doesNotMatch(said(r), TO_FILE)
})

test('not filed: the deadline and the ended note are as before', () => {
  const live = recommend({ ...base, fidrecFiled: null, bankReply: reply('2026-11-01') }, { today: '2026-12-01', bankPackEnabled: true })
  assert.equal(live.filed, false)
  assert.ok(live.deadline)
  const ended = recommend({ ...base, fidrecFiled: null, bankReply: reply('2025-01-01') }, { today: '2026-12-01', bankPackEnabled: true })
  assert.match(said(ended), /Six months from that date ended/)
})

test('the next steps screen does not print the standard FIDReC timing to a filed case', () => {
  assert.match(readFileSync('components/state-machine/facts/next-steps.tsx', 'utf8'), /rec\?\.filed/)
})

test('"How the rules may apply" does not send a filed case to FIDReC', () => {
  const facts = (filed: boolean) => ({
    scam_type: { value: ['phishing'], label: 'confirmed' },
    transactions: { value: [{ date: '2026-08-14', amount: { amount: 100, currency: 'SGD', amountSgd: 100 }, instrument: 'sg_card', payee: 'SAMPLE' }], label: 'confirmed' },
    ...(filed ? { fidrec_filed: { value: yes('2026-09-01'), label: 'confirmed' } } : {}),
  }) as never
  const text = (filed: boolean) => srfAssessmentText(assessSrf(srfFactsFromSnapshot(facts(filed), '2026-12-01')), 'you')
  assert.match(text(false), /go to FIDReC/)
  assert.doesNotMatch(text(true), /go to FIDReC/)
})

test('B-2a: filed with no date', () => {
  const text = fidrecRouteText({ available: true, route: 'answered', deadline: null } as never, { date: '2025-01-01', letterEvidenceId: null }, '2026-12-01', { ...yes(null) })
  assert.ok(text.includes('The Complainant states the complaint has been filed with FIDReC.'), text)
  assert.doesNotMatch(text, /must receive|ended on/)
})

test('filing is asked once: by the journey question, not by the timeline questionnaire', () => {
  const rows = fidrecTimelineResponses({ complained: false, complaintDate: null, answered: null, replyDate: null, final: null })
  assert.ok(!rows.some((r) => r.question_key.startsWith('journey_fidrec_')))
  const timelineForm = readFileSync('components/state-machine/facts/fidrec-timeline.tsx', 'utf8')
  assert.doesNotMatch(timelineForm, /filed/i)
  const journey = readFileSync('components/state-machine/facts/journey-questions.tsx', 'utf8')
  assert.match(journey, /Have you already filed with FIDReC\?/)
  assert.match(journey, /journey-fidrec-date/)
  assert.match(journey, /journey-fidrec-ref/)
})

test('the Bank dispute pack on screen says "you"; the printed one "the Complainant"', async () => {
  const facts = {
    transactions: { value: [{ date: '2026-08-14', amount: { amount: 100, currency: 'SGD', amountSgd: 100 }, instrument: 'sg_card', payee: 'SAMPLE' }], label: 'confirmed' },
    account_types: { value: ['credit_card'], label: 'confirmed' },
  } as unknown as SnapshotFacts
  const base = { prose: bankPackFallback(facts), source: 'fallback' as const, facts, findings: [] }
  const update = await buildBankPackUpdate({ facts, documentTypes: [], provider: createFakeClauseProvider(syntheticCorpus), generatedOn: '2026-12-01' })
  for (const pack of [assembleBankPack({ ...base, update }), assembleBankPack({ ...base, update: null })]) {
    const screen = pack.screen_checklist.map((i) => i.label).join('\n')
    assert.doesNotMatch(screen, /Complainant/)
    assert.match(screen, /\byour?\b/i)
    assert.match(pack.evidence_checklist.map((i) => i.label).join('\n'), /Complainant/)
  }
  assert.ok(assembleBankPack({ ...base, update }).screen_checklist.some((i) => i.label === CREDIT_BUREAU_REPORT_SUGGESTION && i.optional))
  assert.match(readFileSync('components/state-machine/layer2/report-view.tsx', 'utf8'), /screen_checklist/)
})
