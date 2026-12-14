import assert from 'node:assert/strict'
import test from 'node:test'
import type { FactCandidate } from '../../supabase/functions/_shared/facts/reconcile'
import { completeRecordOnly, recordReadInFull, RECORD_UNREAD_MARKER } from '../../lib/server/facts/record-lines'

// L-56 (Elena, 11 Dec, option (a)): an institution's record is used whole or not at all, as a file of alerts is
// (U-12). Every line of it with a time of day must have an entry. Made-up report only.
const report = [
  'Kallang Bank - SMS sent to the customer (synthetic)',
  'No.  Date and time          Message',
  '1    02/10/2026 21:14:05    Kallang Bank: OTP 000000 for login. Do not share it.',
  '2    02/10/2026 21:16:40    Kallang Bank: a new payee was added to your account.',
  '3    02/10/2026 21:18:02    Kallang Bank: FAST transfer of SGD 2,400.00 made.',
].join('\n')

const source = { sourceType: 'document' as const, sourceRef: { sourceKey: 'document:r1', documentId: 'doc-1' } }
const event = (n: number) => ({ kind: 'alert_sent', timestamp: `2026-10-02T21:1${n}:00+08:00`, quote: `line ${n}` })
const candidates = (entries: number): FactCandidate[] => [
  { factKey: 'institution_names', value: [{ name: 'Kallang Bank' }], ...source } as unknown as FactCandidate,
  { factKey: 'access_events', value: Array.from({ length: entries }, (_, i) => event(i)), ...source } as unknown as FactCandidate,
]

test('a record is read in full only when every timed line has an entry', () => {
  assert.equal(recordReadInFull(report, 3), true)
  assert.equal(recordReadInFull(report, 2), false)
  assert.equal(recordReadInFull(report, 0), false)
})

test('a record read in part loses all its entries and is marked unread; the rest of its reading stays', () => {
  const { candidates: kept, unread } = completeRecordOnly(candidates(2), 'bank_access_record', report)
  assert.equal(unread, true)
  assert.deepEqual(kept.map((c) => c.factKey), ['institution_names'])
})

test('a record read in full is kept whole', () => {
  const all = candidates(3)
  const { candidates: kept, unread } = completeRecordOnly(all, 'bank_access_record', report)
  assert.equal(unread, false)
  assert.deepEqual(kept, all)
})

test('other kinds of document are not checked', () => {
  for (const kind of ['bank_statement', 'card_statement', 'police_report', 'payment_alerts', 'bank_correspondence', 'card_authentication_record']) {
    const all = candidates(0)
    assert.deepEqual(completeRecordOnly(all, kind, report), { candidates: all, unread: false }, kind)
  }
})

test('the marker key is private: it starts with an underscore, as the scanned marker does', () => {
  assert.match(RECORD_UNREAD_MARKER, /^_/)
})
