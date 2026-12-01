// E-1 to E-6 (U-12, approvals Part 9), approved by Elena, 1 Dec 2026: what the screenshots of payment alerts show. E-7,
// the Source column, is in devices-record.test.ts. Synthetic values only.

import assert from 'node:assert/strict'
import test from 'node:test'

import { buildEvidenceIndex } from '../../supabase/functions/_shared/facts/fidrec-pack.ts'
import { buildAccountAccessSequence } from '../../supabase/functions/_shared/facts/rules/account-access-sequence.ts'
import { buildDutyTimeChecks } from '../../supabase/functions/_shared/facts/rules/duty-time-checks.ts'
import { type AccessEvent, createFakeClauseProvider, type SectionInput } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { buildAccessRecords } from '../../supabase/functions/_shared/facts/update/registry.ts'
import { printedText, renderUpdateSections } from '../../supabase/functions/_shared/facts/update/render.ts'
import { sectionInputFromSnapshot } from '../../supabase/functions/_shared/facts/update/section-input.ts'
import type { SnapshotFacts } from '../../supabase/functions/_shared/facts/validate-output.ts'
import { accountSrfCase, syntheticCorpus } from '../fixtures/fidrec-update/index.ts'

const provider = createFakeClauseProvider(syntheticCorpus)
const base = (accountSrfCase.data.facts.access_events!.value as AccessEvent[])[0]
const alert = (time: string, paymentAlert = true) =>
  ({ ...base, timestamp: `2025-07-03T${time}:00+08:00`, kind: 'alert_sent', fromAlerts: true, paymentAlert, deviceRef: null, deviceLabel: null }) as AccessEvent
const ALERTS = [alert('21:30'), alert('21:45'), alert('22:00'), alert('20:00', false)]
const withAlerts = (extra: Partial<SectionInput> = { alertEvents: ALERTS }) => ({ ...accountSrfCase.data, ...extra, provider }) as SectionInput
const said = async (builder: typeof buildAccessRecords, input: SectionInput) => printedText(renderUpdateSections([await builder(input)])).join('\n')

test('E-1: under the record table, the number of payment alerts, the first and the last', async () => {
  const text = await said(buildAccessRecords, withAlerts())
  assert.match(text, /The screenshots of payment alerts hold 3 payment alerts, the first at 21:30 on 3 July 2025 and the last at 22:00 on 3 July 2025\./)
  assert.doesNotMatch(await said(buildAccessRecords, withAlerts({})), /screenshots of payment alerts/)
})

test('E-2: a file that was not read in full says only that', async () => {
  const text = await said(buildAccessRecords, withAlerts({ alertFileUnread: true }))
  assert.ok(text.includes('The times in the screenshots of payment alerts are not shown: the file could not be read in full.'), text)
  assert.doesNotMatch(text, /hold \d+ payment alert/)
  const facts = accountSrfCase.data.facts as unknown as SnapshotFacts
  const input = (alertFileUploaded: boolean) => sectionInputFromSnapshot({ facts, evidenceIndex: [], institutionCode: null, ipLocations: [], provider, generatedOn: '2026-12-01', alertFileUploaded })
  assert.equal(input(true).alertFileUnread, true)
  assert.equal(input(false).alertFileUnread, undefined)
})

test('E-3: the payment alerts in the 12 hours after the token was activated', async () => {
  const text = await said(buildDutyTimeChecks, withAlerts())
  assert.ok(text.includes('The screenshots show 3 payment alerts in the 12 hours after it.'), text)
  assert.doesNotMatch(await said(buildDutyTimeChecks, withAlerts({ alertEvents: [alert('10:00')] })), /payment alerts? in the 12 hours/, 'none in the window: nothing said')
})

test('E-4: the first and the last alert in the chronology, each dated', async () => {
  const r = await buildAccountAccessSequence(withAlerts())
  const lines = renderUpdateSections([r]).sections[0].lines as Array<{ entry?: string; at?: string }>
  const first = lines.find((l) => l.entry?.startsWith('The first payment alert in the screenshots was at 21:30 on 3 July 2025.'))
  const last = lines.find((l) => l.entry?.startsWith('The last was at 22:00 on 3 July 2025.'))
  assert.ok(first?.at && last?.at)
})

test('E-5: the fraud surveillance comparison says what the screenshots show', async () => {
  const text = await said(buildDutyTimeChecks, withAlerts())
  assert.ok(text.includes('The screenshots show 3 payment alerts between 21:30 on 3 July 2025 and 22:00 on 3 July 2025.'), text)
})

test('E-6: the evidence index names the screenshots', () => {
  const index = buildEvidenceIndex([], [{ id: 'd1', evidenceType: 'PAYMENT_ALERT_SCREENSHOTS', text: 'x' }])
  assert.equal(index[0].label, 'screenshots of payment alerts (uploaded)')
})
