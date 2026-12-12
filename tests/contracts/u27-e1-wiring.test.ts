// U-27.7: the count-only forms of E-1 (Elena's words, 12 Dec 2026) reach the record section. Payment alerts with no time
// of their own are counted in the alerts file's marker; the pack reads the marker, as it reads L-56's, and the section
// prints the count. A file read in full with only untimed alerts is not "not read in full" (E-2). Synthetic values only.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { paymentAlertsWithoutTimeFrom } from '../../supabase/functions/_shared/facts/alerts/facts.ts'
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
const input = (extra: Partial<SectionInput>) => ({ ...accountSrfCase.data, ...extra, provider }) as SectionInput
const said = async (extra: Partial<SectionInput>) => printedText(renderUpdateSections([await buildAccessRecords(input(extra))])).join('\n')

test('some timed, some not: E-1 gives the total, then the timed ones with their first and last', async () => {
  const text = await said({ alertEvents: ALERTS, paymentAlertsWithoutTime: 1 })
  assert.ok(text.includes('The screenshots of payment alerts hold 4 payment alert(s). 3 of them carry a time: the first at 21:30 on 3 July 2025 and the last at 22:00 on 3 July 2025.'), text)
  assert.doesNotMatch(text, /hold 3 payment alerts, the first/)
})

test('none carries a time: E-1 gives the count only, and E-2 does not print', async () => {
  const text = await said({ paymentAlertsWithoutTime: 2 })
  assert.ok(text.includes('The screenshots of payment alerts hold 2 payment alert(s). They carry no time of their own, so no first or last time is shown.'), text)
  assert.doesNotMatch(text, /could not be read in full/)
})

test('every payment alert timed: E-1 as approved, unchanged', async () => {
  assert.match(await said({ alertEvents: ALERTS }), /The screenshots of payment alerts hold 3 payment alerts, the first at 21:30 on 3 July 2025 and the last at 22:00 on 3 July 2025\./)
})

test('a file read in full with only untimed alerts sets no alertFileUnread, and passes the count on', () => {
  const facts = accountSrfCase.data.facts as unknown as SnapshotFacts
  const from = (paymentAlertsWithoutTime?: number) => sectionInputFromSnapshot({
    facts, evidenceIndex: [], institutionCode: null, ipLocations: [], provider, generatedOn: '2026-12-12', alertFileUploaded: true, paymentAlertsWithoutTime,
  })
  assert.equal(from(2).alertFileUnread, undefined)
  assert.equal(from(2).paymentAlertsWithoutTime, 2)
  assert.equal(from(0).alertFileUnread, true)
  assert.equal(from(undefined).alertFileUnread, true)
  assert.equal(from(0).paymentAlertsWithoutTime, undefined)
})

test('the marker rows of the ready documents give the count; other documents\' rows are not counted', () => {
  const row = (documentId: string, n: unknown) => ({ value: { used: true, payment_alerts_no_time: n }, source_ref: { documentId } })
  assert.equal(paymentAlertsWithoutTimeFrom([row('d1', 2), row('d2', 1), row('old', 5)], ['d1', 'd2']), 3)
  assert.equal(paymentAlertsWithoutTimeFrom([row('d1', 'x'), { value: null, source_ref: null }], ['d1']), 0)
  assert.equal(paymentAlertsWithoutTimeFrom([], ['d1']), 0)
})

test('the pack function reads the alerts file marker for the run, beside L-56\'s, and passes the count on', () => {
  const fn = readFileSync('supabase/functions/run_fidrec_pack_v1/index.ts', 'utf8')
  assert.match(fn, /\.select\("value, source_ref"\)\.eq\("run_id", runId\)\.eq\("fact_key", ALERT_FILE_MARKER\)/)
  assert.match(fn, /paymentAlertsWithoutTimeFrom\(alertRows \?\? \[\], caseDocuments\.map\(\(d\) => d\.id\)\)/)
  assert.match(fn, /institutionRecordUnread,\s*paymentAlertsWithoutTime,/)
})
