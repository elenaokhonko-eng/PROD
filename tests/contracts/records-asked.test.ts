// U-4, B-9 to B-12 (approved by Elena, 1 Dec 2026): what the institution answered when asked for its records. On screen
// "the bank"; in the FIDReC pack "the institution"; the bank letter says "you". The opening question is B-9a (1 Dec,
// 01:14), asked with the update's switch on. Synthetic values only.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { answerCandidates, JOURNEY_KEYS } from '../../supabase/functions/_shared/facts/answers.ts'
import { assembleBankPack, bankPackFallback } from '../../supabase/functions/_shared/facts/bank-pack.ts'
import { validateFactValue } from '../../supabase/functions/_shared/facts/display.ts'
import { buildBankPackUpdate } from '../../supabase/functions/_shared/facts/update/bank-pack-update.ts'
import { createFakeClauseProvider } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { buildAccessRecords } from '../../supabase/functions/_shared/facts/update/registry.ts'
import { printedText, renderUpdateSections } from '../../supabase/functions/_shared/facts/update/render.ts'
import type { SnapshotFacts } from '../../supabase/functions/_shared/facts/validate-output.ts'
import { RECORDS_ANSWER_CHOICES, RECORDS_ANSWER_QUESTION, RECORDS_ASKED_CHOICES, RECORDS_ASKED_DATE, RECORDS_ASKED_QUESTION } from '../../lib/journey/records-question.ts'
import { accountSrfCase, syntheticCorpus } from '../fixtures/fidrec-update/index.ts'

const asked = (answer: string | undefined, date: string | null = '2026-08-20') => ({ value: 'yes', date, reference: null, channel: null, ...(answer ? { answer } : {}) })
const FIDREC = (what: string) => `The Complainant asked the institution for its records on 20 August 2026. The Complainant states that the institution ${what}.`
const CASES = [
  ['provided', 'provided them', 'I have received them.'],
  ['some', 'provided some of them', 'I have received only some of them.'],
  ['declined', 'declined to provide them', 'You declined to provide them.'],
  ['none', 'has not answered', 'I have not had an answer.'],
] as const

const section = async (value: unknown) => {
  const data = structuredClone(accountSrfCase.data)
  data.facts.access_record_requested = { value, label: 'confirmed' } as never
  data.facts.access_events = { value: [], label: 'confirmed' } as never
  const r = await buildAccessRecords({ ...data, provider: createFakeClauseProvider(syntheticCorpus) })
  return printedText(renderUpdateSections([r])).join('\n')
}

test('B-11: the FIDReC pack states the answer, with no access record needed', async () => {
  for (const [answer, fidrec] of CASES) assert.ok((await section(asked(answer))).includes(FIDREC(fidrec)), answer)
})

test('B-11: nothing without an answer or a date, and nothing where they did not ask', async () => {
  for (const value of [asked(undefined), asked('provided', null), { ...asked('provided'), value: 'no' }]) {
    assert.doesNotMatch(await section(value), /states that the institution/)
  }
})

const letter = async (value: unknown) => {
  const facts = { transactions: { value: [{ date: '2026-08-14', amount: { amount: 100, currency: 'SGD', amountSgd: 100 }, instrument: 'account_transfer', payee: 'SAMPLE' }], label: 'confirmed' }, access_record_requested: { value, label: 'confirmed' } } as unknown as SnapshotFacts
  const update = await buildBankPackUpdate({ facts, documentTypes: [], provider: createFakeClauseProvider(syntheticCorpus), generatedOn: '2026-12-01' })
  return assembleBankPack({ prose: bankPackFallback(facts), source: 'fallback', facts, findings: [], update })
}

test('B-12: the bank letter says what has come of asking', async () => {
  for (const [answer, , bank] of CASES) {
    assert.equal((await letter(asked(answer))).update_records_asked, `I asked for these records on 20 August 2026. ${bank}`, answer)
  }
  assert.equal((await letter(asked(undefined))).update_records_asked, null)
})

test('the answer is kept with the fact, from a confirmation and from the journey answers', () => {
  assert.deepEqual(validateFactValue('access_record_requested', asked('declined')), asked('declined'))
  assert.equal((validateFactValue('access_record_requested', asked('something else')) as { answer?: string }).answer, undefined)
  const rows = [[JOURNEY_KEYS.recordsAsked, 'yes'], [JOURNEY_KEYS.recordsAskedDate, '2026-08-20'], [JOURNEY_KEYS.recordsAnswer, 'some']]
    .map(([questionKey, value]) => ({ questionKey, value, revisionId: 'r' }))
  const found = answerCandidates(rows).candidates.find((c) => c.factKey === 'access_record_requested')
  assert.deepEqual(found?.value, asked('some'))
})

test('B-9a, then B-9 and B-10, on screen, keeping "the bank"', () => {
  assert.equal(RECORDS_ASKED_QUESTION, 'Have you asked your bank for its records?')
  assert.deepEqual(RECORDS_ASKED_CHOICES.map((c) => [c.value, c.label]), [['yes', 'Yes'], ['no', 'Not yet']])
  assert.equal(RECORDS_ASKED_DATE, 'When did you ask?')
  assert.equal(RECORDS_ANSWER_QUESTION, 'What did the bank answer?')
  assert.deepEqual(RECORDS_ANSWER_CHOICES.map((c) => [c.value, c.label]), [
    ['provided', 'It gave the records'], ['some', 'It gave some of them'], ['declined', 'It refused'], ['none', 'No answer yet'],
  ])
})

test('asked only with the update’s switch on', () => {
  assert.match(readFileSync('components/state-machine/facts/journey-questions.tsx', 'utf8'), /\{askRecords \? \(/)
  assert.match(readFileSync('app/api/cases/[caseId]/capabilities/route.ts', 'utf8'), /updateSections: fidrecUpdateSectionsEnabled\(/)
  const dashboard = readFileSync('app/(case)/app/case/[id]/dashboard/_components/dashboard-client.tsx', 'utf8')
  assert.match(dashboard, /<JourneyQuestions [^>]*askRecords=\{capabilityBilling\?\.updateSections === true\}/)
})
