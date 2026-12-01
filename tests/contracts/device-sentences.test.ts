// D-1 to D-4 (U-14 to U-16), approved by Elena, 1 Dec 2026, with the device number in D-4. They state what the record
// shows and nothing worked out from it. Synthetic values only.

import assert from 'node:assert/strict'
import test from 'node:test'

import { type AccessEvent, createFakeClauseProvider } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { buildAccessRecords } from '../../supabase/functions/_shared/facts/update/registry.ts'
import { printedText, renderUpdateSections } from '../../supabase/functions/_shared/facts/update/render.ts'
import { accountSrfCase, syntheticCorpus } from '../fixtures/fidrec-update/index.ts'

const event = (minute: number, kind: AccessEvent['kind'], deviceRef: string | null, ip: string | null = null, label: string | null = null) =>
  ({ ...(accountSrfCase.data.facts.access_events!.value as AccessEvent[])[0], timestamp: `2025-07-03T10:${String(minute).padStart(2, '0')}:00+08:00`, kind, deviceRef, ip, deviceLabel: label, tokenRef: null, sentTo: null, authorisedBy: null, channel: null }) as AccessEvent

const sentences = async (events: AccessEvent[]) => {
  const data = structuredClone(accountSrfCase.data)
  data.facts.access_events = { value: events, label: 'confirmed' } as never
  Object.assign(data.facts, { card_auth_events: { value: [], label: 'confirmed' } })
  const r = await buildAccessRecords({ ...data, provider: createFakeClauseProvider(syntheticCorpus) })
  return printedText(renderUpdateSections([r])).join('\n')
}

const RECORD = [
  event(0, 'login', 'dev-aaaa1111', '203.0.113.5'),
  event(5, 'token_activated', 'dev-aaaa1111'),
  event(10, 'login', 'dev-bbbb2222', '203.0.113.9'),
  event(20, 'login', 'dev-bbbb2222', '203.0.113.9'),
]

test('D-1: the logins’ device IDs, IP addresses and period', async () => {
  assert.match(await sentences(RECORD), /The record shows logins from 2 device IDs and 2 IP addresses between 10:00 on 3 July 2025 and 10:20 on 3 July 2025\./)
  const one = await sentences([event(0, 'login', 'dev-aaaa1111', '203.0.113.5')])
  assert.match(one, /logins from 1 device ID and 1 IP address between/)
  assert.doesNotMatch(await sentences([event(0, 'login', 'dev-aaaa1111')]), /The record shows logins from/, 'no IP address in the record')
})

test('D-2: only where the record gives no device type at all', async () => {
  const D2 = 'The record does not state what type of device each ID identifies.'
  assert.ok((await sentences(RECORD)).includes(D2))
  assert.ok(!(await sentences([event(0, 'login', 'dev-aaaa1111', '203.0.113.5', 'Phone model EX-1')])).includes(D2))
})

test('D-3: the activations, and the device IDs with none', async () => {
  assert.ok((await sentences(RECORD)).includes('The record shows a digital token activated at 10:05 on 3 July 2025. It shows no token activation for 1 of the 2 device IDs.'))
  const two = await sentences([...RECORD, event(30, 'token_activated', 'dev-bbbb2222')])
  assert.ok(two.includes('The record shows a digital token activated at 10:05 on 3 July 2025 and at 10:30 on 3 July 2025.'), two)
  assert.doesNotMatch(two, /no token activation for/)
  // An activation that names no device: which IDs had none cannot be told.
  const unnamed = await sentences([event(0, 'login', 'dev-aaaa1111', '203.0.113.5'), event(5, 'token_activated', null)])
  assert.ok(unnamed.includes('The record shows a digital token activated at 10:05 on 3 July 2025.'), unnamed)
  assert.doesNotMatch(unnamed, /no token activation for/)
})

test('D-4: each device’s first login, by its number and the end of its ID', async () => {
  const none = await sentences(RECORD)
  assert.ok(none.includes('First login from Device 1 (ID ending 1111): 10:00 on 3 July 2025. The record shows no alert or approval request sent to the Complainant.'), none)
  assert.ok(none.includes('First login from Device 2 (ID ending 2222): 10:10 on 3 July 2025.'), none)
  const alerted = await sentences([...RECORD, event(11, 'alert_sent', 'dev-bbbb2222')])
  assert.ok(alerted.includes('First login from Device 2 (ID ending 2222): 10:10 on 3 July 2025. The record shows an alert sent to the Complainant at 10:11 on 3 July 2025.'), alerted)
  // The record holds an alert that names no device: whether it was for this login cannot be told, so nothing is said.
  const unnamed = await sentences([...RECORD, event(11, 'alert_sent', null)])
  assert.ok(unnamed.includes('First login from Device 2 (ID ending 2222): 10:10 on 3 July 2025.'), unnamed)
  assert.doesNotMatch(unnamed, /no alert or approval request/)
})

test('with no record, none of them', async () => {
  assert.doesNotMatch(await sentences([]), /device ID|First login|token activated/)
})
