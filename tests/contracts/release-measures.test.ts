// U-19 (requirements 15.6, Elena, 30 Nov 2026): the releases of 9 July 2024 and 18 September 2024, paragraph 2, set
// beside a login and a token activation in the bank's record. No new wording. Elena approved the three-month rule on
// 30 November 2026, 13:47. Synthetic records and placeholder clause text only.

import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'

import {
  buildIndustryPracticeChecks,
  createIndustryPracticeChecks,
  RELEASE_MEASURE_LINES_ON,
} from '../../supabase/functions/_shared/facts/rules/industry-practice-checks.ts'
import { type AccessEvent, CLAUSE_KEYS, createFakeClauseProvider, type FakeCorpus } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { printedText, renderUpdateSections } from '../../supabase/functions/_shared/facts/update/render.ts'
import { accountSrfCase, syntheticCorpus } from '../fixtures/fidrec-update/index.ts'

const OTP = 'mas.media_2024_07_otp_login/2'
const FACE = 'mas.media_2024_09_singpass_face_verification/2'
const sha = (s: string) => createHash('sha256').update(s).digest('hex')

const corpus: FakeCorpus = structuredClone(syntheticCorpus)
for (const [key, title, date] of [[OTP, 'Synthetic release on logins', '2024-07-09'], [FACE, 'Synthetic release on token setup', '2024-09-18']]) {
  const documentKey = key.split('/')[0]
  corpus.versions.push({
    ...corpus.versions[0], version_id: `v-${documentKey}`, document_key: documentKey, title, version_label: date,
    effective_from: date, effective_to: null, status: 'verified', as_of_rule: undefined, binding_level: corpus.versions[0].binding_level,
    document_instrument_scope: corpus.versions[0].document_instrument_scope, source_url: null,
    clauses: [{ clause_id: `c-${documentKey}`, clause_key: key, clause_ref: '2', text_content: `Placeholder text of ${key}.`, text_sha256: sha(key) }],
  })
}
const provider = createFakeClauseProvider(corpus)

const event = (timestamp: string, kind: AccessEvent['kind'], authorisedBy: string | null = null): AccessEvent => ({
  timestamp, kind, deviceLabel: null, deviceRef: null, ip: null, channel: null, authorisedBy, sentTo: null, tokenRef: null, relatedTransactionIndex: null,
})
const data = (events: AccessEvent[], type = 'bank') => {
  const d = structuredClone(accountSrfCase.data)
  d.facts.access_events = { value: events, label: 'confirmed' } as never
  d.institution = { ...d.institution!, type: type as never }
  return { ...d, provider }
}
const on = createIndustryPracticeChecks({ releaseMeasureLines: true })
const found = async (events: AccessEvent[], key: string, type = 'bank') => {
  const r = await on(data(events, type))
  return r.lines.flatMap((l) => (l.kind === 'comparison' && l.comparison.clauseKey === key ? [l.comparison] : []))
}
const login = (by: string | null, date = '2025-07-03') => event(`${date}T10:00:00+08:00`, 'login', by)
const activation = (by: string | null, date = '2025-07-03') => event(`${date}T11:00:00+08:00`, 'token_activated', by)

test('the lines print in the section as the pack builds it, the three-month rule being approved', async () => {
  assert.equal(RELEASE_MEASURE_LINES_ON, true)
  const r = await buildIndustryPracticeChecks(data([login('digital token'), activation('face verification')]))
  assert.deepEqual(r.lines.flatMap((l) => (l.kind === 'comparison' && [OTP, FACE].includes(l.comparison.clauseKey) ? [l.comparison.clauseKey] : [])), [OTP, FACE])
})

test('the two clauses are in the list the corpus check reads', () => {
  for (const key of [OTP, FACE]) assert.ok((CLAUSE_KEYS.industry_practice_comparison as readonly string[]).includes(key), key)
})

test('9 July 2024: one line for each login, with how the record says it was authenticated', async () => {
  const lines = await found([login('digital token'), login('SMS one-time code'), login(null)], OTP)
  assert.deepEqual(lines.map((l) => [l.record, l.outcome]), [
    ['The record shows a login at 10:00 on 3 July 2025, authorised by digital token.', 'matches'],
    ['The record shows a login at 10:00 on 3 July 2025, authorised by SMS one-time code.', 'not_applicable'],
    ['The record shows a login at 10:00 on 3 July 2025. The record does not show how the login was authenticated.', 'not_shown'],
  ])
})

test('18 September 2024: one line for each token activation, with how the record says it was verified', async () => {
  const lines = await found([activation('Singpass Face Verification'), activation('SMS one-time code'), activation('face verification not carried out'), activation(null)], FACE)
  assert.deepEqual(lines.map((l) => [l.record, l.outcome]), [
    ['The record shows a digital token activated at 11:00 on 3 July 2025, authorised by Singpass Face Verification.', 'matches'],
    ['The record shows a digital token activated at 11:00 on 3 July 2025, authorised by SMS one-time code.', 'not_applicable'],
    ['The record shows a digital token activated at 11:00 on 3 July 2025, authorised by face verification not carried out.', 'not_applicable'],
    ['The record shows a digital token activated at 11:00 on 3 July 2025.', 'not_shown'],
  ])
})

test('only for events after the three months: after 9 October 2024 and after 18 December 2024', async () => {
  assert.equal((await found([login(null, '2024-10-09')], OTP)).length, 0)
  assert.equal((await found([login(null, '2024-10-10')], OTP)).length, 1)
  assert.equal((await found([activation(null, '2024-12-18')], FACE)).length, 0)
  assert.equal((await found([activation(null, '2024-12-19')], FACE)).length, 1)
})

test('nothing without the event in the record, and nothing for an institution that is not a bank', async () => {
  const none = [event('2025-07-03T09:00:00+08:00', 'payee_added')]
  assert.equal((await found(none, OTP)).length + (await found(none, FACE)).length, 0)
  assert.equal((await found([login(null)], OTP, 'payment_service_provider')).length, 0)
})

test('printed: the paragraph introduced by its title and date, and a W-3 ending', async () => {
  const text = printedText(renderUpdateSections([await on(data([login(null)]))]))
  const at = text.findIndex((t) => t.startsWith('Applicable Standard: Synthetic release on logins'))
  assert.ok(at > 0, text.join('\n'))
  assert.match(text[at - 1], /^Factual Record: The record shows a login at 10:00 on 3 July 2025\./)
  assert.match(text[at], /^Applicable Standard: Synthetic release on logins, dated 9 July 2024: "Placeholder text of mas\.media_2024_07_otp_login\/2\." \(paragraph 2, R\d+\)$/)
  assert.match(text[at + 1], /^Side by side: The records provided do not show whether what paragraph 2 of the Synthetic release on logins \(R\d+\) sets out took place\.$/)
  assert.doesNotMatch(text.join('\n'), /higher.risk/i)
})
