// U-21, wording approvals W-10a (Elena, 30 Nov 2026, 14:43): where the institution's own record marks a payment's
// authentication as attempted, the pack prints the term with its meaning, for card payments and for payments or
// transfers from a bank account. The result comes only from the record's line. Synthetic values only.

import assert from 'node:assert/strict'
import test from 'node:test'

import { parseAccessEvent, parseCardAuthEvent } from '../../supabase/functions/_shared/facts/extraction.ts'
import { buildCardDisputeComparison } from '../../supabase/functions/_shared/facts/rules/card-dispute-checks.ts'
import { buildAccountAccessSequence } from '../../supabase/functions/_shared/facts/rules/account-access-sequence.ts'
import { createCustomerConductBuilder } from '../../supabase/functions/_shared/facts/rules/customer-conduct.ts'
import { type CardAuthEvent, createFakeClauseProvider, type SectionBuilder } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { buildAccessRecords, buildCardAuthenticationRecords } from '../../supabase/functions/_shared/facts/update/registry.ts'
import { printedText, renderUpdateSections } from '../../supabase/functions/_shared/facts/update/render.ts'
import { cardOnlyCase, syntheticCorpus } from '../fixtures/fidrec-update/index.ts'

const MEANING = 'attempted (the authentication was requested and not completed)'
const provider = createFakeClauseProvider(syntheticCorpus)

const card = (line: string, result: string) =>
  parseCardAuthEvent({ timestamp: '2025-09-12T20:00', quote: line, merchant: 'Example Store', authentication: 'three_ds_otp', authentication_result: result }, line)!
const access = (line: string, result: string | null) =>
  parseAccessEvent({ timestamp: '2025-09-12T20:00', kind: 'payment_authenticated', quote: line, authentication_result: result }, line)!

test('card: "attempted" only where the record’s own line says so', () => {
  assert.equal(card('12 Sep 20:00 | Example Store | 3-D Secure | Attempted', 'attempted').authenticationResult, 'attempted')
  assert.equal(card('12 Sep 20:00 | Example Store | 3-D Secure | ECI 06', 'attempted').authenticationResult, 'not_known')
  assert.equal(card('12 Sep 20:00 | Example Store | 3-D Secure | not attempted', 'attempted').authenticationResult, 'not_known')
})

test('account: the same, for a payment or transfer', () => {
  assert.equal(access('12 Sep 20:00 | Transfer authentication attempted', 'attempted').authenticationResult, 'attempted')
  assert.equal(access('12 Sep 20:00 | Transfer authentication', 'attempted').authenticationResult, undefined)
  assert.equal(access('12 Sep 20:00 | Transfer authentication attempted', null).authenticationResult, undefined, 'never assigned by the pack')
})

const withResult = () => {
  const data = structuredClone(cardOnlyCase.data)
  const events = data.facts.card_auth_events!.value as CardAuthEvent[]
  for (const e of events) Object.assign(e, { authentication: 'three_ds_otp', authenticationResult: 'attempted' })
  return { ...data, provider }
}
const text = async (builder: SectionBuilder, data: ReturnType<typeof withResult>) => printedText(renderUpdateSections([await builder(data)]))

test('every place the card record’s result prints carries the meaning', async () => {
  for (const [name, builder] of [
    ['card record', buildCardAuthenticationRecords],
    ['card scheme rules', buildCardDisputeComparison],
    ['sequence', buildAccountAccessSequence],
    ['conduct', createCustomerConductBuilder({})],
  ] as const) {
    const lines = await text(builder, withResult())
    const said = lines.filter((l) => /attempted/i.test(l) && !/Placeholder|Applicable Standard|invalid disputes/i.test(l))
    assert.ok(said.length > 0, `${name}: ${lines.join('\n')}`)
    for (const line of said) assert.ok(line.includes(MEANING), `${name}: ${line}`)
  }
})

test('the account record prints it under "Authentication result"', async () => {
  const data = withResult()
  data.facts.access_events = { value: [access('12 Sep 20:00 | Transfer authentication attempted', 'attempted')], label: 'confirmed' } as never
  const lines = await text(buildAccessRecords, data)
  assert.ok(lines.some((l) => l.includes(`Authentication result: ${MEANING}`)), lines.join('\n'))
})

test('a card row with no known result prints no result at all', async () => {
  const data = withResult()
  for (const e of data.facts.card_auth_events!.value as CardAuthEvent[]) e.authenticationResult = 'not_known'
  const rows = (await text(buildCardDisputeComparison, data)).filter((l) => l.includes('Card scheme:'))
  assert.ok(rows.every((l) => !l.includes('not_known')), rows.join('\n'))
})

// W-10b, the single form (Elena, 30 Nov 2026, 15:37): for an attempted payment only, no sentence says "authenticated by".
const SPAN = 'between 20:48 on 12 September 2025 and 00:15 on 13 September 2025'
const MARKS = `It marks the one-time code authentication as ${MEANING}`

const eventsAs = (patch: Partial<CardAuthEvent>, which: (e: CardAuthEvent) => boolean = () => true) => {
  const data = structuredClone(cardOnlyCase.data)
  for (const e of data.facts.card_auth_events!.value as CardAuthEvent[]) {
    if (e.transactionIndex !== null) Object.assign(e, { authentication: 'three_ds_otp', authenticationResult: 'authenticated' }, which(e) ? patch : {})
  }
  return { ...data, provider }
}
const paymentLines = async (builder: SectionBuilder, data: ReturnType<typeof withResult>) =>
  (await text(builder, data)).filter((l) => /record shows \d+ card payment/.test(l)).join('\n')

test('W-10b, the sequence: the single form', async () => {
  const said = await paymentLines(buildAccountAccessSequence, eventsAs({ authenticationResult: 'attempted' }))
  assert.ok(said.includes(`The record shows 3 card payments totalling S$7,550 ${SPAN}. ${MARKS}.`), said)
  assert.doesNotMatch(said, /authenticated by/)
})

test('W-10b, the sequence: the device follows as it did', async () => {
  const said = await paymentLines(buildAccountAccessSequence, eventsAs({ authentication: 'wallet_device', authenticationResult: 'attempted' }))
  assert.ok(said.includes(`It marks the mobile wallet authentication as ${MEANING} on the device labelled 'Phone model EX-300'.`), said)
})

test('W-10b, the conduct: the single form, then the device and where the code was sent', async () => {
  const said = await paymentLines(createCustomerConductBuilder({}), eventsAs({ authenticationResult: 'attempted', sentTo: 'a number ending 0000' }))
  assert.ok(said.includes(`The record shows 3 card payments ${SPAN}. ${MARKS} on the device labelled 'Phone model EX-300', sent to a number ending 0000.`), said)
  assert.doesNotMatch(said, /authenticated by/)
})

test('W-10b: other payments keep their sentence, and are never counted with an attempted one', async () => {
  const mixed = eventsAs({ authenticationResult: 'attempted' }, (e) => e.transactionIndex === 2)
  const conduct = await paymentLines(createCustomerConductBuilder({}), mixed)
  assert.ok(conduct.includes("The record shows 2 card payments authenticated by 3-D Secure with a one-time code on the device labelled 'Phone model EX-300'."), conduct)
  assert.ok(conduct.includes(`The record shows 1 card payment at 00:15 on 13 September 2025. ${MARKS} on the device labelled 'Phone model EX-300'.`), conduct)
  const sequence = await paymentLines(buildAccountAccessSequence, mixed)
  assert.ok(sequence.includes('authenticated by 3-D Secure with a one-time code.'), sequence)
  assert.ok(sequence.includes(`The record shows 1 card payment of S$3,120 at 00:15 on 13 September 2025. ${MARKS}.`), sequence)
})

// Elena, 30 Nov 2026: attempted payments are never counted as authenticated. The count of payments authenticated with
// the digital token takes authenticated ones only; attempted ones are stated in the W-10b sentence.
const counted = async (results: CardAuthEvent['authenticationResult'][]) => {
  const data = structuredClone(cardOnlyCase.data)
  const paid = (data.facts.card_auth_events!.value as CardAuthEvent[]).filter((e) => e.transactionIndex !== null)
  paid.forEach((e, i) => Object.assign(e, { authenticationResult: results[i] }))
  return (await text(buildAccountAccessSequence, { ...data, provider })).filter((l) => /^8\. /.test(l)).join('\n')
}
const NONE_COUNTED = 'The records provided do not show which device or token authenticated these payments.'

test('the token count takes authenticated payments only', async () => {
  const mixed = await counted(['authenticated', 'authenticated', 'attempted'])
  assert.ok(mixed.includes("On the records provided, 2 of these payments were approved with the digital token activated at 20:10 on 12 September 2025 on the device labelled 'Phone model EX-300'."), mixed)
  const one = await counted(['authenticated', 'failed', 'not_known'])
  assert.ok(one.includes('On the records provided, 1 of these payments was approved with the digital token'), one)
})

test('where none is authenticated, nothing is counted', async () => {
  const none = await counted(['attempted', 'attempted', 'attempted'])
  assert.ok(none.includes(NONE_COUNTED), none)
  assert.doesNotMatch(none, /of these payments/)
})

test('W-10b: the method is named with the W-10 words', async () => {
  for (const [authentication, word] of [
    ['three_ds_otp', 'one-time code'],
    ['three_ds_in_app', 'in-app approval'],
    ['three_ds_digital_token', 'digital token'],
    ['wallet_device', 'mobile wallet'],
    ['pin', 'PIN'],
  ] as const) {
    const said = await paymentLines(buildAccountAccessSequence, eventsAs({ authentication, authenticationResult: 'attempted' }))
    assert.ok(said.includes(`It marks the ${word} authentication as ${MEANING}`), `${authentication}: ${said}`)
    assert.doesNotMatch(said, /3-D Secure/)
  }
})
