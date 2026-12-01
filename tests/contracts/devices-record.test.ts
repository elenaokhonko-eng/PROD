// Requirements 15.5, U-14 to U-18, and approvals E-7 (Elena, 30 Nov 2026): the rules only. No sentence of Part 7 is
// approved, so nothing here prints one. The two labels of "Source" were approved at 14:11.
// Synthetic values only.

import assert from 'node:assert/strict'
import test from 'node:test'

import { parseAccessEvent, parseCardAuthEvent } from '../../supabase/functions/_shared/facts/extraction.ts'
import { buildDutyTimeChecks, DUTY_TIME_CLAUSES } from '../../supabase/functions/_shared/facts/rules/duty-time-checks.ts'
import type { AccessEvent } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { createFakeClauseProvider } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { deviceFacts } from '../../supabase/functions/_shared/facts/update/devices.ts'
import { buildAccessRecords, createAccessRecords } from '../../supabase/functions/_shared/facts/update/registry.ts'
import { renderUpdateSections, TWELVE_HOUR_WORDING, QUOTATION_FALLBACK_INTRO } from '../../supabase/functions/_shared/facts/update/render.ts'
import { accountSrfCase, syntheticCorpus } from '../fixtures/fidrec-update/index.ts'

const provider = createFakeClauseProvider(syntheticCorpus)

// ---------------------------------------------------------------------------------------------------------------
// Device type only where a record gives it
// ---------------------------------------------------------------------------------------------------------------

const LINE = '14 Aug 2026 10:00 | Login | iphone-test-0002 | 203.0.113.41'
const item = (extra: Record<string, unknown>) => ({ timestamp: '2026-08-14T10:00', kind: 'login', quote: LINE, ...extra })

test('U-18: a device label the record line does not hold is dropped, however the ID looks', () => {
  const event = parseAccessEvent(item({ device_label: 'iPhone 15', device_ref: 'iphone-test-0002' }), LINE)!
  assert.equal(event.deviceRef, 'iphone-test-0002')
  assert.equal(event.deviceLabel, null)
})

test('U-18: a label the line holds is kept as written', () => {
  const line = `${LINE} | Phone model HB-2`
  const event = parseAccessEvent({ ...item({ device_label: 'Phone model HB-2' }), quote: line }, line)!
  assert.equal(event.deviceLabel, 'Phone model HB-2')
})

test('U-18: the same for card records, for the device and the wallet device', () => {
  const card = '14 Aug 2026 10:00 | Example Store | online | Phone model HB-2 | wallet on Watch model W-1'
  const parsed = (device: string, wallet: string) =>
    parseCardAuthEvent({ timestamp: '2026-08-14T10:00', quote: card, merchant: 'Example Store', device_label: device, wallet_device_label: wallet }, card)!
  assert.deepEqual([parsed('Phone model HB-2', 'Watch model W-1').deviceLabel, parsed('Phone model HB-2', 'Watch model W-1').walletDeviceLabel], ['Phone model HB-2', 'Watch model W-1'])
  assert.deepEqual([parsed('Android phone', 'Smart watch').deviceLabel, parsed('Android phone', 'Smart watch').walletDeviceLabel], [null, null])
})

// ---------------------------------------------------------------------------------------------------------------
// U-14 to U-16: what the records show
// ---------------------------------------------------------------------------------------------------------------

const at = (time: string) => `2026-08-14T${time}:00+08:00`
const event = (time: string | null, kind: AccessEvent['kind'], deviceRef: string | null = null, extra: Partial<AccessEvent> = {}): AccessEvent => ({
  timestamp: time ? at(time) : null, kind, deviceLabel: null, deviceRef, ip: null, channel: null, authorisedBy: null,
  sentTo: null, tokenRef: null, relatedTransactionIndex: null, ...extra,
})

const record = [
  event('09:00', 'login', 'dev-a', { ip: '203.0.113.10', deviceLabel: 'Phone model HB-1' }),
  event('09:30', 'new_device_login', 'dev-b', { ip: '203.0.113.41' }),
  event('09:31', 'otp_sent', 'dev-b'),
  event('09:35', 'token_activated', 'dev-b', { ip: '203.0.113.41' }),
  event('09:50', 'login', 'dev-c', { ip: '203.0.113.41' }),
  event('09:55', 'payee_added', 'dev-b', { ip: '203.0.113.99' }),
]

test('U-14: distinct device IDs and IP addresses, over the whole record and over its logins, with the period', () => {
  const facts = deviceFacts(record, [])!
  assert.deepEqual(facts.deviceRefs, ['dev-a', 'dev-b', 'dev-c'])
  assert.deepEqual(facts.ipAddresses, ['203.0.113.10', '203.0.113.41', '203.0.113.99'])
  assert.deepEqual(facts.period, { first: at('09:00'), last: at('09:55') })
  assert.deepEqual(facts.logins.deviceRefs, ['dev-a', 'dev-b', 'dev-c'])
  assert.deepEqual(facts.logins.ipAddresses, ['203.0.113.10', '203.0.113.41'])
  assert.deepEqual(facts.logins.period, { first: at('09:00'), last: at('09:50') })
})

test('U-14: a type only where the record gives one; none from the look of an ID', () => {
  const facts = deviceFacts([...record, event('10:00', 'login', 'iphone-test-9')], [])!
  assert.deepEqual(facts.types, [
    { deviceRef: 'dev-a', labels: ['Phone model HB-1'] },
    { deviceRef: 'dev-b', labels: [] },
    { deviceRef: 'dev-c', labels: [] },
    { deviceRef: 'iphone-test-9', labels: [] },
  ])
})

test('U-14: no period where an entry in it has no time, so a part is never shown as the whole', () => {
  const facts = deviceFacts([...record, event(null, 'login', 'dev-d')], [])!
  assert.equal(facts.period, null)
  assert.equal(facts.logins.period, null)
})

test('U-15 and U-18: activations in the record and in the alerts are held apart, and nothing is added up', () => {
  const alerts = [event('09:36', 'token_activated', null, { fromAlerts: true }), event('11:00', 'token_activated', null, { fromAlerts: true })]
  const facts = deviceFacts(record, alerts)!
  assert.deepEqual(facts.activations, { record: [at('09:35')], alerts: [at('09:36'), at('11:00')], recordWithoutDeviceRef: 0 })
  assert.deepEqual(facts.deviceRefsWithoutActivation, ['dev-a', 'dev-c'])
})

test('U-15: an activation that names no device is counted as such', () => {
  const facts = deviceFacts([...record, event('09:40', 'token_activated')], [])!
  assert.equal(facts.activations.recordWithoutDeviceRef, 1)
})

test('U-16: the first login of each device ID, and only the alert entries that name that ID', () => {
  const facts = deviceFacts([...record, event('08:00', 'login', 'dev-b')], [])!
  assert.deepEqual(facts.firstLogins, [
    { deviceRef: 'dev-a', at: at('09:00'), alertsNamingIt: [] },
    { deviceRef: 'dev-b', at: at('08:00'), alertsNamingIt: [at('09:31')] },
    { deviceRef: 'dev-c', at: at('09:50'), alertsNamingIt: [] },
  ])
  assert.equal(facts.anyAlertOrCodeEntry, true)
  assert.equal(deviceFacts(record.filter((e) => e.kind !== 'otp_sent'), [])!.anyAlertOrCodeEntry, false)
  assert.equal(deviceFacts(record.filter((e) => e.kind !== 'otp_sent'), [event('09:31', 'alert_sent', null, { fromAlerts: true })])!.anyAlertOrCodeEntry, true)
})

test('U-16: no first-login time where one of that device’s logins has none', () => {
  const facts = deviceFacts([...record, event(null, 'login', 'dev-c')], [])!
  assert.equal(facts.firstLogins.find((f) => f.deviceRef === 'dev-c')!.at, null)
})

test('alert screenshots alone are not the institution’s record', () => {
  assert.equal(deviceFacts([], [event('09:36', 'token_activated', null, { fromAlerts: true })]), null)
})

// ---------------------------------------------------------------------------------------------------------------
// E-7: the "Source" column
// ---------------------------------------------------------------------------------------------------------------

const input = {
  ...accountSrfCase.data,
  facts: { access_events: { value: [event('09:00', 'login', 'dev-a')], label: 'confirmed' as const } },
  alertEvents: [event('09:36', 'alert_sent', null, { fromAlerts: true })],
  provider,
}
const printed = async (builder = buildAccessRecords) => renderUpdateSections([await builder(input)]).sections[0].lines.map((l) => l.text)

test('E-7: the column is not printed without both labels', async () => {
  const lines = (await printed(createAccessRecords({ institution: null, screenshot: null }))).filter((l) => String(l).includes('Entry: '))
  assert.equal(lines.length, 2)
  assert.ok(lines.every((l) => !/Source:/.test(l)))
})

test('E-7: with labels, every row says which source it came from', async () => {
  const lines = await printed(createAccessRecords({ institution: 'LABEL ONE', screenshot: 'LABEL TWO' }))
  assert.match(lines[0], /; Source: LABEL ONE/)
  assert.match(lines[1], /; Source: LABEL TWO/)
})

test('E-7: one label alone prints no column, so no row is left unmarked beside a marked one', async () => {
  const lines = await printed(createAccessRecords({ institution: 'LABEL ONE', screenshot: null }))
  assert.ok(lines.every((l) => !/Source:/.test(l)))
})

// ---------------------------------------------------------------------------------------------------------------
// U-11, fraud surveillance: a part is never shown as the whole
// ---------------------------------------------------------------------------------------------------------------

test('EUPG 4.21: where only some account payments have a time, no span of times is stated', async () => {
  const data = structuredClone(accountSrfCase.data)
  const account = data.payments.filter((p) => p.instrument === 'account_transfer')
  // The record's own entry for that payment is taken out too, so nothing gives its time.
  data.facts.access_events!.value = data.facts.access_events!.value!.filter((e) => e.relatedTransactionIndex !== account[0].index)
  const result = await buildDutyTimeChecks({ ...data, provider })
  const line = result.lines.flatMap((l) => (l.kind === 'comparison' && l.comparison.clauseKey === DUTY_TIME_CLAUSES.fraudSurveillance.eupg ? [l.comparison] : []))[0]
  assert.ok(line.record.startsWith(`The records show ${account.length} disputed payments from the account.`), line.record)
  assert.doesNotMatch(line.record, /between/)
})

// ---------------------------------------------------------------------------------------------------------------
// W-5 and W-6, approved 30 Nov 2026: the strings, word for word
// ---------------------------------------------------------------------------------------------------------------

test('W-5 and W-6, word for word', () => {
  assert.equal(TWELVE_HOUR_WORDING.activation('ACTIVITY', 'TIME', 'LABEL'), "The record shows ACTIVITY at TIME on a device labelled 'LABEL'.")
  assert.equal(TWELVE_HOUR_WORDING.none, 'The records provided show none.')
  assert.equal(TWELVE_HOUR_WORDING.walletPointer, "The record shows a card added to a mobile wallet. See 'Card added to a mobile wallet'.")
  assert.equal(QUOTATION_FALLBACK_INTRO('TITLE', '2026-11-30'), 'TITLE, dated 30 November 2026:')
})
