// U-22, wording approvals W-13b (Elena, 30 Nov 2026, 15:25; period 15:19), and the "not_known" fix: no code ever
// prints. Synthetic values only.

import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'

import { buildCardDisputeComparison } from '../../supabase/functions/_shared/facts/rules/card-dispute-checks.ts'
import { eventWords } from '../../supabase/functions/_shared/facts/rules/duty-time-checks.ts'
import { buildBankPackUpdate, RECORD_REQUEST_COVERS, RECORD_REQUEST_GAPS, RECORD_REQUESTS, recordsPeriod } from '../../supabase/functions/_shared/facts/update/bank-pack-update.ts'
import { ACCESS_EVENT_KINDS, type AccessEvent, type CardAuthEvent, createFakeClauseProvider } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { printedText, renderUpdateSections } from '../../supabase/functions/_shared/facts/update/render.ts'
import { cardOnlyCase, syntheticCorpus } from '../fixtures/fidrec-update/index.ts'

const provider = createFakeClauseProvider(syntheticCorpus)
const payment = (date: string, time?: string) => ({ date, ...(time ? { time } : {}), amount: { amount: 10, currency: 'SGD', amountSgd: 10 }, instrument: 'account_transfer', payee: 'SAMPLE PAYEE' })
const fact = (value: unknown) => ({ value, label: 'confirmed' })
const facts = (extra: Record<string, unknown> = {}) => ({
  transactions: fact([payment('2025-07-03', '22:00'), payment('2025-07-04')]),
  reported_to_bank: fact({ value: 'yes', date: '2025-07-06' }),
  ...extra,
}) as never
const blocked: AccessEvent = { timestamp: '2025-07-05T09:00:00+08:00', kind: 'account_blocked', deviceLabel: null, deviceRef: null, ip: null, channel: null, authorisedBy: null, sentTo: null, tokenRef: null, relatedTransactionIndex: null }
const build = (f: never) => buildBankPackUpdate({ facts: f, documentTypes: [], provider, generatedOn: '2026-11-30' })

test('W-13b: the eleven requests, word for word at the start and the end', () => {
  assert.equal(RECORD_REQUESTS.length, 11)
  assert.equal(RECORD_REQUESTS[0], 'Logins: for each login, the date and time, the device ID, the IP address, whether it was through your app or a browser, and how it was authenticated (digital token, one-time password or another way).')
  assert.equal(RECORD_REQUESTS[9], 'The balance of my account immediately before the first disputed payment.')
  assert.equal(RECORD_REQUESTS[10], 'The meaning of each column and code in the records you provide, and whether the records are complete for the dates above.')
  assert.ok(RECORD_REQUESTS.every((r) => !/the bank/i.test(r)))
})

test('the period: from 24 hours before the first disputed payment to the day access was blocked', () => {
  assert.deepEqual(recordsPeriod(facts({ access_events: fact([blocked]) })), { from: '2025-07-02', to: '2025-07-05' })
})

test('the period: with no block known, to the day of the report', () => {
  assert.deepEqual(recordsPeriod(facts()), { from: '2025-07-02', to: '2025-07-06' })
})

test('the opening line carries the two dates; without them it is left out, the requests still printing', async () => {
  const update = await build(facts())
  assert.equal(update.requestsOpening, 'Please give me your records for my account and card from 2 July 2025 to 6 July 2025, covering each point below. Where you hold no record for a point, or will not provide it, please say so for that point.')
  // U-26, 15.10(d): account transfers, so the card request is not listed; the rest in order, as approved.
  assert.deepEqual(update.requests, RECORD_REQUESTS.filter((r) => !r.startsWith('Card payments')), 'the letter numbers them as it prints')
  const undated = await build(facts({ reported_to_bank: fact({ value: 'no' }) }))
  assert.equal(undated.requestsOpening, null)
  assert.equal(undated.requests.length, 10)
})

test('W-13: the heading, and the letter prints it with the opening line', async () => {
  const pdf = readFileSync('lib/server/facts/bank-pack-pdf.ts', 'utf8')
  assert.match(pdf, /requests: "Records I ask you to provide"/)
  assert.match(pdf, /update_requests_opening/)
})

/**
 * Every point a FIDReC pack line can say the record does not show, as the code states them. A new "does not show" line
 * adds a sentence to the code; this test then fails until the point is listed here with the request that covers it.
 */
const SAYS_MISSING = /(?:records? (?:provided )?(?:do|does) not (?:show|include|state)|records provided include no record)/i
const missingLines = () => {
  const roots = ['supabase/functions/_shared/facts/rules', 'supabase/functions/_shared/facts/update']
  const found = new Set<string>()
  for (const root of roots) {
    for (const file of readdirSync(root).filter((f) => f.endsWith('.ts') && f !== 'contract.ts')) {
      const code = readFileSync(`${root}/${file}`, 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*\*)/.test(l)).join('\n')
      for (const literal of code.match(/"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g) ?? []) {
        if (SAYS_MISSING.test(literal)) found.add(literal.slice(1, -1))
      }
    }
  }
  return [...found]
}

test('U-22: every point the FIDReC pack reads is covered by a request, or listed as one the requests leave out', () => {
  const uncovered = missingLines().filter((line) => ![...RECORD_REQUEST_COVERS, ...RECORD_REQUEST_GAPS].some((c) => c.says.test(line)))
  assert.deepEqual(uncovered, [], 'each of these needs a request that asks for it')
  for (const c of [...RECORD_REQUEST_COVERS, ...RECORD_REQUEST_GAPS]) assert.ok(missingLines().some((line) => c.says.test(line)), 'no line left: ' + c.says)
  for (const c of RECORD_REQUEST_COVERS) {
    assert.ok(c.requests.length > 0 && c.requests.every((n) => n >= 1 && n <= RECORD_REQUESTS.length), String(c.says))
  }
  const used = new Set(RECORD_REQUEST_COVERS.flatMap((c) => c.requests))
  assert.ok([1, 3, 4, 5, 6, 7, 8, 9, 10].every((n) => used.has(n)), [...used].join(','))
})

test('no code ever prints: an unknown card result reads "not stated in the record"', async () => {
  const data = structuredClone(cardOnlyCase.data)
  for (const e of data.facts.card_auth_events!.value as CardAuthEvent[]) Object.assign(e, { authentication: 'three_ds_in_app', authenticationResult: 'not_known', entryMode: 'ecommerce' })
  const text = printedText(renderUpdateSections([await buildCardDisputeComparison({ ...data, provider })]))
  assert.doesNotMatch(text.join('\n'), /not_known|result '(?:null|undefined)'/)
  for (const line of text.filter((l) => /, result '/.test(l))) assert.match(line, /result '(?:not stated in the record|authenticated|failed)/)
})

test('no code ever prints: every kind of entry is named in the approved words', () => {
  for (const kind of ACCESS_EVENT_KINDS) {
    const words = eventWords({ ...blocked, kind })
    assert.doesNotMatch(words, /[a-z]_[a-z]/, `${kind}: ${words}`)
  }
  assert.equal(eventWords({ ...blocked, kind: 'otp_sent', timestamp: null }), "an event of type 'One-time code sent'")
})
