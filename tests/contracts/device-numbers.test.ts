// U-20 and approvals W-7, W-7a, E-7 (Elena, 30 Nov 2026, 14:11 and 14:14): a device the record does not describe is
// numbered, and the number stays with its reference throughout the pack. Synthetic values only.

import assert from 'node:assert/strict'
import test from 'node:test'

import { buildDutyTimeChecks } from '../../supabase/functions/_shared/facts/rules/duty-time-checks.ts'
import { buildCardDisputeComparison } from '../../supabase/functions/_shared/facts/rules/card-dispute-checks.ts'
import { type AccessEvent, type CardAuthEvent, createFakeClauseProvider, type SectionInput } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { deviceNaming } from '../../supabase/functions/_shared/facts/update/devices.ts'
import { buildAccessRecords, buildCardAuthenticationRecords } from '../../supabase/functions/_shared/facts/update/registry.ts'
import { printedText, RECORD_FIELD_LABELS, renderUpdateSections } from '../../supabase/functions/_shared/facts/update/render.ts'
import { accountSrfCase, cardOnlyCase, syntheticCorpus } from '../fixtures/fidrec-update/index.ts'

const provider = createFakeClauseProvider(syntheticCorpus)
const at = (time: string) => `2025-09-12T${time}:00+08:00`
const access = (time: string, kind: AccessEvent['kind'], deviceRef: string | null, deviceLabel: string | null = null, extra: Partial<AccessEvent> = {}): AccessEvent => ({
  timestamp: at(time), kind, deviceLabel, deviceRef, ip: null, channel: null, authorisedBy: null, sentTo: null, tokenRef: null, relatedTransactionIndex: null, ...extra,
})
const card = (cardOnlyCase.data.facts.card_auth_events!.value as CardAuthEvent[])[0]
const cardEvent = (time: string, deviceRef: string | null, deviceLabel: string | null = null): CardAuthEvent => ({ ...card, timestamp: at(time), deviceRef, deviceLabel, walletProvisionedAt: null })

const events = [
  access('10:30', 'token_activated', 'ref-b'),
  access('09:00', 'login', 'ref-a', 'Phone model EX-100'),
  access('10:00', 'login', 'ref-b'),
  access('11:00', 'login', null),
]
const input = (extra: Partial<SectionInput> = {}): SectionInput => ({
  ...cardOnlyCase.data,
  facts: {
    ...cardOnlyCase.data.facts,
    access_events: { value: events, label: 'confirmed' },
    card_auth_events: { value: [cardEvent('10:45', 'ref-c'), cardEvent('11:15', 'ref-b')], label: 'confirmed' },
  } as never,
  alertEvents: [access('12:00', 'alert_sent', null, null, { fromAlerts: true })],
  provider,
  ...extra,
})
const printed = async (builder: typeof buildAccessRecords, data = input()) =>
  (renderUpdateSections([await builder(data)]).sections[0]?.lines ?? []).map((l) => l.text)
const SECOND = 'Device 2, type not stated in the record'
const THIRD = 'Device 3, type not stated in the record'

test('numbered in the order each reference first appears, whatever order the record lists them in', () => {
  const name = deviceNaming(input())
  assert.equal(name('ref-b', null)?.words, SECOND)
  assert.equal(name('ref-c', null)?.words, THIRD)
  assert.equal(name(null, null), null, 'no reference, nothing to number')
})

test('where the record gives a type, the type prints and no number does', () => {
  const name = deviceNaming(input())
  assert.equal(name('ref-a', 'Phone model EX-100')?.words, 'Phone model EX-100')
  assert.equal(name('ref-a', null), null, 'the record gives a type for this device, on another line')
})

test('the logins table and the card table give the same device the same number', async () => {
  const logins = await printed(buildAccessRecords)
  assert.equal(logins.filter((l) => l.includes(`Device: ${SECOND}; Device reference: ref-b`)).length, 2)
  assert.ok(logins.some((l) => l.includes('Device: Phone model EX-100; Device reference: ref-a')))
  const cards = await printed(buildCardAuthenticationRecords)
  assert.ok(cards[0].includes(`Device: ${THIRD}; Device reference: ref-c`), cards[0])
  assert.ok(cards[1].includes(`Device: ${SECOND}; Device reference: ref-b`), cards[1])
})

test('and so do the card scheme rows', async () => {
  const data = input()
  data.facts.card_auth_events = { value: [{ ...cardEvent('10:45', 'ref-b'), transactionIndex: data.payments[0].index }], label: 'confirmed' } as never
  const rows = (await printed(buildCardDisputeComparison, data)).filter((l) => l.includes('Card scheme:'))
  assert.ok(rows.some((l) => l.includes('Device: Device 2, type not stated in the record')), rows.join('\n'))
})

test('"not disclosed by the institution" only where a document shows it declined, and the line cites it', async () => {
  const data = input({ deviceTypeDeclined: ['E9'] })
  const logins = await printed(buildAccessRecords, data)
  const line = logins.find((l) => l.includes('ref-b'))!
  assert.match(line, /Device: Device 2, type not disclosed by the institution;/)
  assert.match(line, /E9\)$/)
  assert.ok(logins.every((l) => !l.includes('not stated in the record')))
  assert.ok(!logins.find((l) => l.includes('ref-a'))!.includes('E9'), 'a device with a type cites nothing extra')
})

test('W-7: "Authentication result" in place of "Result"', async () => {
  assert.equal(RECORD_FIELD_LABELS.result, 'Authentication result')
  assert.equal(RECORD_FIELD_LABELS.authenticationResult, 'Authentication result')
  const cards = await printed(buildCardAuthenticationRecords)
  assert.ok(cards.every((l) => !/; Result: /.test(l)))
})

test('E-7: every line of the logins record says its source', async () => {
  const all = await printed(buildAccessRecords)
  // The record's own lines; the device sentences follow them.
  const lines = all.filter((l) => l.includes('Entry: '))
  assert.equal(lines.length, events.length + 1)
  assert.equal(lines.filter((l) => l.includes("; Source: Institution's record")).length, events.length)
  assert.equal(lines.filter((l) => l.includes("; Source: Complainant's screenshot")).length, 1)
})

test('the 12 hours after a token was activated name an undescribed device by the same number', async () => {
  const data = structuredClone(accountSrfCase.data)
  const day = (time: string, kind: AccessEvent['kind'], ref: string) => ({ ...access('09:00', kind, ref), timestamp: `2025-07-03T${time}:00+08:00` })
  data.facts.access_events = { value: [day('20:00', 'login', 'ref-a'), day('21:00', 'token_activated', 'ref-b'), day('21:10', 'payee_added', 'ref-b')], label: 'confirmed' } as never
  const text = printedText(renderUpdateSections([await buildDutyTimeChecks({ ...data, provider })]))
  assert.ok(text.some((t) => /: Payee added: Device 2, type not stated in the record/.test(t)), text.join('\n'))
})
