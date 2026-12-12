// U-12 (requirements section 15.3, Elena, 30 Nov 2026): a file of payment alert screenshots is a record of events, not a
// statement. Synthetic values only. The sentences that state the times, and the one for a file not read in full, wait
// for approval and are not built.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { alertsReadInFull, completeAlertsOnly } from '../../lib/server/facts/document-parts'
import { factExtraction, overPaymentLimit } from '../../lib/server/facts/run-reconcile'
import { MAX_PAYMENTS, reconcile } from '../../lib/facts'
import { FIDREC_UPDATE_SECTIONS_ENV } from '../../lib/facts'
import { paymentAlertSummary } from '../../supabase/functions/_shared/facts/update/alerts.ts'
import { sectionInputFromSnapshot } from '../../supabase/functions/_shared/facts/update/section-input.ts'
import { buildBankPackUpdate, RECORD_REQUESTS } from '../../supabase/functions/_shared/facts/update/bank-pack-update.ts'
import { createFakeClauseProvider } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { isServerOnlyDocument } from '../../supabase/functions/_shared/facts/update/model-guard.ts'
import { syntheticCorpus } from '../fixtures/fidrec-update/index.ts'

const line = (time: string, i: number) => `${time} Synthetic Bank alert: you paid S$${(10 + i).toFixed(2)} to SAMPLE PAYEE ${i}`
const text = ['Synthetic Bank alerts', line('14 Aug 2026 10:01', 1), line('14 Aug 2026 10:01', 2), line('14 Aug 2026 10:05', 3),
  '14 Aug 2026 09:00 Synthetic Bank alert: a digital token was activated'].join('\n')
const entry = (quote: string, at: string, kind: string, payment: boolean) =>
  ({ timestamp: at, kind, payment_alert: payment, quote, confidence: 0.9 })
const lines = text.split('\n')
const answer = {
  document_type: 'payment_alerts',
  transactions: [{ date: '2026-08-14', amount: 11, currency: 'SGD', payee: 'SAMPLE PAYEE 1', quote: lines[1], confidence: 0.9 }],
  access_events: [
    entry(lines[1], '2026-08-14T10:01', 'alert_sent', true), entry(lines[2], '2026-08-14T10:01', 'alert_sent', true),
    entry(lines[3], '2026-08-14T10:05', 'alert_sent', true), entry(lines[4], '2026-08-14T09:00', 'token_activated', false),
  ],
}
const source = { sourceType: 'document' as const, sourceRef: { sourceKey: 'document:d1', documentId: 'd1' } }
const reader = factExtraction({ [FIDREC_UPDATE_SECTIONS_ENV]: 'true' })
const parsed = () => reader.parse(answer, text, source)
const events = () => parsed().find((c) => c.factKey === 'access_events')!.value as any[]

test('read as a record of events: no payment comes from it, and no entry is matched to one', () => {
  assert.equal(parsed().filter((c) => c.factKey === 'transactions' && c.sourceRef.context !== true).length, 0)
  assert.equal(events().length, 4)
  assert.ok(events().every((e) => e.fromAlerts === true && e.relatedTransactionIndex === null))
  assert.deepEqual(events().map((e) => e.paymentAlert === true), [true, true, true, false])
})

test('two alerts in the same minute stay two alerts', async () => {
  const found = (await reconcile(parsed())).find((f) => f.factKey === 'access_events')!
  assert.equal((found.values[0].value as any[]).length, 4)
})

test('the first and last payment alert, and their number', () => {
  assert.deepEqual(paymentAlertSummary(events()), { count: 3, first: '2026-08-14T10:01:00+08:00', last: '2026-08-14T10:05:00+08:00' })
  assert.equal(paymentAlertSummary([]), null)
})

test('all or nothing: a reading that holds fewer entries than the file’s timed lines gives no entry at all', () => {
  assert.equal(alertsReadInFull(text, 4), true)
  assert.equal(alertsReadInFull(text, 3), false)
  assert.equal(alertsReadInFull('Synthetic heading with no time', 0), false)
  const whole = parsed()
  assert.deepEqual(completeAlertsOnly(whole, 'payment_alerts', text), whole)
  const short = whole.map((c) => (c.factKey === 'access_events' ? { ...c, value: (c.value as unknown[]).slice(0, 3) } : c))
  assert.equal(completeAlertsOnly(short as never, 'payment_alerts', text).some((c) => c.factKey === 'access_events'), false)
  assert.deepEqual(completeAlertsOnly(short as never, 'bank_access_record', text), short)
})

const facts = (list: any[]) => ({ access_events: { value: list, label: 'confirmed' } }) as never

test('no check of the bank’s record sees an alert entry; the record table does', () => {
  const institution = { ...events()[0], fromAlerts: undefined, paymentAlert: undefined }
  const input = sectionInputFromSnapshot({ facts: facts([...events(), institution]), evidenceIndex: [], institutionCode: null, ipLocations: [], provider: createFakeClauseProvider(syntheticCorpus), generatedOn: '2026-11-30' })
  assert.equal((input.facts.access_events!.value as unknown[]).length, 1)
  assert.equal(input.alertEvents!.length, 4)
  const alone = sectionInputFromSnapshot({ facts: facts(events()), evidenceIndex: [], institutionCode: null, ipLocations: [], provider: createFakeClauseProvider(syntheticCorpus), generatedOn: '2026-11-30' })
  assert.equal(alone.facts.access_events, undefined, 'a file of alerts is not the bank’s record')
  assert.match(readFileSync('supabase/functions/_shared/facts/update/registry.ts', 'utf8'), /input\.alertEvents/)
})

test('the bank pack still asks the bank for its record when only alerts are in the case', async () => {
  const paid = { transactions: { value: [{ date: '2026-08-14', amount: { amount: 11, currency: 'SGD', amountSgd: 11 }, instrument: 'account_transfer', payee: 'SAMPLE PAYEE 1' }], label: 'confirmed' } }
  const update = await buildBankPackUpdate({ facts: { ...(facts(events()) as object), ...paid } as never, documentTypes: ['PAYMENT_ALERT_SCREENSHOTS'], provider: createFakeClauseProvider(syntheticCorpus), generatedOn: '2026-11-30' })
  // U-26, 15.10(d): an account transfer, so no card request.
  assert.deepEqual(update.requests, RECORD_REQUESTS.filter((r) => !r.startsWith('Card payments')))
})

test('the alerts file is never sent to the model that writes a pack', () => {
  assert.equal(isServerOnlyDocument('PAYMENT_ALERT_SCREENSHOTS'), true)
})

function database(type: string, count: number) {
  const tables: Record<string, any[]> = {
    case_documents: [{ id: 'd1', case_id: 'case-1', original_filename: 'synthetic.pdf', processing_status: 'ready', content_latest_id: 'c1', complainant_item: null, verified_document_type: type }],
    case_documents_content: [{ id: 'c1', text_content: Array.from({ length: count }, (_, i) => line('14 Aug 2026 10:01', i)).join('\n'), content_json: null }],
  }
  const from = (name: string) => {
    const filters: Array<(r: any) => boolean> = []
    const run = () => (tables[name] ?? []).filter((r) => filters.every((f) => f(r)))
    const q: any = { select: () => q, order: () => q, limit: () => q, eq: (c: string, v: unknown) => (filters.push((r) => r[c] === v), q), in: (c: string, v: unknown[]) => (filters.push((r) => v.includes(r[c])), q),
      maybeSingle: async () => ({ data: run().at(-1) ?? null, error: null }), then: (ok: (r: unknown) => unknown) => ok({ data: run(), error: null }) }
    return q
  }
  return { from } as any
}

test('an alerts file’s lines do not count toward the payment limit', async () => {
  assert.equal(await overPaymentLimit(database('PAYMENT_ALERT_SCREENSHOTS', MAX_PAYMENTS + 1), 'case-1'), false)
  assert.equal(await overPaymentLimit(database('BANK_ACCOUNT_STATEMENT_SHOWING_TRANSACTIONS', MAX_PAYMENTS + 1), 'case-1'), true)
})

test('the upload check knows the type only with the update’s switch on', () => {
  const fn = readFileSync('supabase/functions/evidence_processed_v2/index.ts', 'utf8')
  assert.match(fn, /const UPDATE_EVIDENCE_TYPES = new Set\(\[[^\]]*"PAYMENT_ALERT_SCREENSHOTS"/)
  assert.match(fn, /- PAYMENT_ALERT_SCREENSHOTS: /)
  assert.doesNotMatch(factExtraction({}).buildPrompt('document', 'x'), /payment_alerts/)
  assert.match(reader.buildPrompt('document', 'x'), /payment_alerts/)
})
