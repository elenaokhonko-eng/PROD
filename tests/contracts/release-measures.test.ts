// U-19 (requirements 15.6) and the June 2022 release, paragraph 2(i), as Elena set them out on 30 November 2026: one
// comparison for each release, its introducing paragraph once above it, the logins counted in one record line, and an
// announcement's own "condition" ending. Her two sentences, word for word. Every line is off until she says otherwise.
// Synthetic records and placeholder clause text only.

import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'

import {
  buildIndustryPracticeChecks,
  createIndustryPracticeChecks,
  JUNE_2022_LINE_ON,
  RELEASE_MEASURE_LINES_ON,
} from '../../supabase/functions/_shared/facts/rules/industry-practice-checks.ts'
import { type AccessEvent, CLAUSE_KEYS, createFakeClauseProvider, type FakeCorpus } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { ENDINGS, printedText, renderUpdateSections } from '../../supabase/functions/_shared/facts/update/render.ts'
import { accountSrfCase, syntheticCorpus } from '../fixtures/fidrec-update/index.ts'

const OTP = 'mas.media_2024_07_otp_login/2'
const FACE = 'mas.media_2024_09_singpass_face_verification/2'
const JUNE = 'mas.media_2022_06_digital_banking/2(i)'
const INTRO = ['mas.media_2024_07_otp_login/1', 'mas.media_2024_09_singpass_face_verification/1', 'mas.media_2022_06_digital_banking/2']
const sha = (s: string) => createHash('sha256').update(s).digest('hex')

const corpus: FakeCorpus = structuredClone(syntheticCorpus)
for (const [intro, key, title, date] of [
  [INTRO[0], OTP, 'Synthetic release on logins', '2024-07-09'],
  [INTRO[1], FACE, 'Synthetic release on token setup', '2024-09-18'],
  [INTRO[2], JUNE, 'Synthetic release on account changes', '2022-06-02'],
]) {
  const documentKey = key.split('/')[0]
  const clause = (k: string) => ({ clause_id: `c-${k}`, clause_key: k, clause_ref: k.split('/')[1], text_content: `Placeholder text of ${k}.`, text_sha256: sha(k) })
  corpus.versions.push({
    ...corpus.versions[0], version_id: `v-${documentKey}`, document_key: documentKey, title, version_label: date,
    effective_from: date, effective_to: null, status: 'verified', as_of_rule: undefined, source_url: null, clauses: [clause(intro), clause(key)],
  })
}
const provider = createFakeClauseProvider(corpus)

const event = (at: string, kind: AccessEvent['kind'], authorisedBy: string | null = null, deviceRef: string | null = null): AccessEvent => ({
  timestamp: at ? `${at}:00+08:00` : null, kind, deviceLabel: null, deviceRef, ip: null, channel: null, authorisedBy, sentTo: null, tokenRef: null, relatedTransactionIndex: null,
})
const data = (events: AccessEvent[], options: { type?: string; mine?: string[] } = {}) => {
  const d = structuredClone(accountSrfCase.data)
  d.facts.access_events = { value: events, label: 'confirmed' } as never
  d.facts.device_recognition = { value: (options.mine ?? []).map((deviceRef) => ({ deviceRef, deviceLabel: null, answer: 'mine' })), label: 'confirmed' } as never
  d.institution = { ...d.institution!, type: (options.type ?? 'bank') as never }
  return { ...d, provider }
}
const on = createIndustryPracticeChecks({ releaseMeasureLines: true })
const found = async (events: AccessEvent[], key: string, options: { type?: string; mine?: string[] } = {}) => {
  const r = await on(data(events, options))
  return r.lines.flatMap((l) => (l.kind === 'comparison' && l.comparison.clauseKey === key ? [[l.comparison.record, l.comparison.outcome]] : []))
}
const login = (by: string | null, at = '2025-07-03T10:00') => event(at, 'login', by)
const activation = (by: string | null, at = '2025-07-03T11:00', ref: string | null = null) => event(at, 'token_activated', by, ref)

test('every release line is off', async () => {
  assert.deepEqual([RELEASE_MEASURE_LINES_ON, JUNE_2022_LINE_ON], [false, false])
  const r = await buildIndustryPracticeChecks(data([login('digital token'), activation('face verification'), event('2025-07-03T12:00', 'payee_added')]))
  assert.ok(!r.lines.some((l) => (l.kind === 'comparison' && [OTP, FACE, JUNE].includes(l.comparison.clauseKey)) || (l.kind === 'quotation' && INTRO.some((k) => k.startsWith(l.quotation.documentKey)))))
})

test('the clauses are in the list the corpus check reads', () => {
  for (const key of [OTP, FACE, JUNE, ...INTRO]) assert.ok((CLAUSE_KEYS.industry_practice_comparison as readonly string[]).includes(key), key)
})

test('one comparison for the release, with the logins counted in one line', async () => {
  const lines = await found([login('digital token', '2025-07-03T10:00'), login('SMS one-time code', '2025-07-03T10:30'), login('digital token', '2025-07-04T09:00'), login(null, '2025-07-04T11:00')], OTP)
  assert.deepEqual(lines, [[
    'The record shows 4 logins between 10:00 on 3 July 2025 and 11:00 on 4 July 2025. It states how 3 of them were authenticated: digital token, 2; SMS one-time code, 1.',
    'not_applicable',
  ]])
})

test('where no login states how it was authenticated', async () => {
  assert.deepEqual(await found([login(null, '2025-07-03T10:00'), login(null, '2025-07-03T10:30')], OTP), [[
    'The record shows 2 logins between 10:00 on 3 July 2025 and 10:30 on 3 July 2025. It does not state how they were authenticated.',
    'not_shown',
  ]])
})

test('one login keeps the sentences already used for one: "1 logins" is not printed', async () => {
  assert.deepEqual(await found([login(null)], OTP), [['The record shows a login at 10:00 on 3 July 2025. The record does not show how the login was authenticated.', 'not_shown']])
  assert.deepEqual(await found([login('digital token')], OTP), [['The record shows a login at 10:00 on 3 July 2025, authorised by digital token.', 'matches']])
})

test('July: "differs" only where the Complainant’s token was active before the login', async () => {
  const other = login('SMS one-time code', '2025-07-03T12:00')
  const own = activation(null, '2025-07-01T09:00', 'dev-own')
  const outcome = async (events: AccessEvent[]) => (await found(events, OTP, { mine: ['dev-own'] }))[0][1]
  assert.equal(await outcome([own, other]), 'differs')
  assert.equal(await outcome([other]), 'not_applicable', 'no activation in the record')
  assert.equal(await outcome([activation(null, '2025-07-01T09:00', 'dev-other'), other]), 'not_applicable', 'not stated to be the Complainant’s')
  assert.equal(await outcome([activation(null, '2025-07-03T13:00', 'dev-own'), other]), 'not_applicable', 'activated after the login')
  assert.equal(await outcome([own, activation(null, '2025-07-02T09:00', 'dev-other'), other]), 'not_applicable', 'a later activation not stated to be theirs')
})

test('September: one comparison, and never "differs"', async () => {
  const outcome = async (...by: Array<string | null>) => {
    const lines = await found(by.map((b, i) => activation(b, `2025-07-0${i + 1}T11:00`)), FACE)
    assert.equal(lines.length, 1)
    return lines[0][1]
  }
  assert.equal(await outcome('Singpass Face Verification', 'SFV'), 'matches')
  assert.equal(await outcome('SMS one-time code', null), 'not_applicable')
  assert.equal(await outcome('face verification not carried out'), 'not_applicable')
  assert.equal(await outcome(null), 'not_shown')
  assert.equal(await outcome('Singpass Face Verification', null), 'not_shown')
})

test('only for events after the three months', async () => {
  assert.equal((await found([login(null, '2024-10-09T10:00')], OTP)).length, 0)
  assert.equal((await found([login(null, '2024-10-10T10:00')], OTP)).length, 1)
  assert.equal((await found([activation(null, '2024-12-18T10:00')], FACE)).length, 0)
  assert.equal((await found([activation(null, '2024-12-19T10:00')], FACE)).length, 1)
  assert.match((await found([login(null, '2024-10-09T10:00'), login(null, '2024-10-10T10:00'), login(null, '2024-10-11T10:00')], OTP))[0][0], /^The record shows 2 logins /)
})

test('a login with no time: nothing is counted, so a part is never shown as the whole', async () => {
  assert.equal((await found([login(null), login(null, '')], OTP)).length, 0)
})

test('June 2022, 2(i): beside the changes the record shows, never "matches" or "differs"', async () => {
  const changes = [event('2025-07-03T10:00', 'payee_added', 'SMS one-time code'), event('2025-07-03T10:05', 'limit_changed'), event('2025-07-03T10:10', 'contact_details_changed')]
  assert.deepEqual(await found(changes, JUNE), [[
    'The record shows a payee added at 10:00 on 3 July 2025, authorised by SMS one-time code. The record shows a transaction limit changed at 10:05 on 3 July 2025. The record shows contact details changed at 10:10 on 3 July 2025.',
    'not_applicable',
  ]])
  assert.equal((await found([event('2025-07-03T10:05', 'limit_changed')], JUNE))[0][1], 'not_shown')
  assert.equal((await found([event('2022-10-31T10:00', 'payee_added')], JUNE)).length, 0, 'in full effect by 31 October 2022')
})

test('banks only', async () => {
  for (const key of [OTP, FACE, JUNE]) {
    assert.equal((await found([login(null), activation(null), event('2025-07-03T12:00', 'payee_added')], key, { type: 'payment_service_provider' })).length, 0)
  }
})

test('printed: paragraph 1 once above the comparison', async () => {
  const text = printedText(renderUpdateSections([await on(data([login(null), login(null, '2025-07-04T10:00')]))]))
  const above = text.findIndex((t) => t === 'Synthetic release on logins, dated 9 July 2024:')
  assert.ok(above > 0, text.join('\n'))
  assert.match(text[above + 1], /^"Placeholder text of mas\.media_2024_07_otp_login\/1\." \(paragraph 1, R\d+\)$/)
  assert.equal(text.filter((t) => t.includes('otp_login/1')).length, 1)
  const at = text.findIndex((t) => t.startsWith('Applicable Standard: Synthetic release on logins'))
  assert.ok(at > above + 1)
  assert.match(text[at], /^Applicable Standard: Synthetic release on logins, dated 9 July 2024: "Placeholder text of mas\.media_2024_07_otp_login\/2\." \(paragraph 2, R\d+\)$/)
})

test('an announcement’s "condition" ending says "this measure"; a duty keeps its own', async () => {
  const text = printedText(renderUpdateSections([await on(data([login('SMS one-time code')]))]))
  const side = text.find((t) => t.startsWith('Side by side:'))!
  assert.match(side, /^Side by side: The condition for this measure is in paragraph 2 of the Synthetic release on logins \(R\d+\)\. The record shows a login at 10:00 on 3 July 2025, authorised by SMS one-time code\.$/)
  assert.doesNotMatch(side, /duty/)
  assert.equal(ENDINGS.not_applicable('paragraph 1', 'Record.'), "The standard's condition for this duty is in paragraph 1. Record.")
})
