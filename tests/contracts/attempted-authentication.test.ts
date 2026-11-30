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
