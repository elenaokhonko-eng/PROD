// U-27 (requirements 15.13): what a read alerts file gives the case's facts. Only messages with the institution's own
// time take part; payments never come from alerts (U-27.5). Made-up values only.

import assert from 'node:assert/strict'
import test from 'node:test'
import { alertFileCandidates, ALERT_FILE_MARKER } from '../../supabase/functions/_shared/facts/alerts/facts.ts'
import { readAlertFile } from '../../supabase/functions/_shared/facts/alerts/file.ts'
import { MADE_UP_DBS_FILE, STATEMENT_PAYMENTS } from './u27-fixtures/dbs-alerts'

const sourceRef = { sourceKey: 'document:made-up', documentId: 'made-up' }
const reading = (payments = STATEMENT_PAYMENTS) =>
  readAlertFile({ institution: 'dbs', pages: JSON.parse(JSON.stringify(MADE_UP_DBS_FILE)), statementPayments: payments })

test('a used file gives one access_events fact: the timed messages, in time order, each marked as from alerts', () => {
  const [events, marker] = alertFileCandidates(reading(), sourceRef)
  assert.equal(events.factKey, 'access_events')
  assert.equal(events.sourceType, 'document')
  const list = events.value as Array<Record<string, unknown>>
  assert.equal(list.length, 11)
  assert.ok(list.every((e) => e.fromAlerts === true))
  assert.deepEqual(list.map((e) => e.timestamp), [
    '2026-09-28T21:10:00+08:00', '2026-10-02T09:30:00+08:00', '2026-10-02T09:33:00+08:00', '2026-10-02T09:33:00+08:00',
    '2026-10-02T09:40:00+08:00', '2026-10-02T09:41:00+08:00', '2026-10-02T09:42:00+08:00', '2026-10-02T10:02:00+08:00',
    '2026-10-02T10:02:00+08:00', '2026-10-02T10:05:00+08:00', '2026-10-02T10:30:00+08:00',
  ])
  assert.equal(marker.factKey, ALERT_FILE_MARKER)
})

test('kinds use the record\'s existing words only: no new kind is printed', () => {
  const list = alertFileCandidates(reading(), sourceRef)[0].value as Array<Record<string, unknown>>
  const kinds = list.map((e) => e.kind)
  assert.deepEqual([...new Set(kinds)].sort(), ['alert_sent', 'limit_changed', 'otp_sent', 'token_activated'])
  assert.equal(list.filter((e) => e.paymentAlert === true).length, 3)
  assert.ok(list.filter((e) => e.paymentAlert === true).every((e) => e.kind === 'alert_sent'))
})

test('each entry quotes its own message, and no payment is made from an alert', () => {
  const [events] = alertFileCandidates(reading(), sourceRef)
  assert.equal((events.sourceRef.quotes as string[]).length, 11)
  assert.equal(alertFileCandidates(reading(), sourceRef).some((c) => c.factKey === 'transactions'), false)
})

test('the marker records the counts for the sentences and the check, and nothing from the messages', () => {
  const marker = alertFileCandidates(reading(), sourceRef)[1]
  assert.deepEqual(marker.value, {
    used: true, reason: null, cut_off: 2, no_time: 5, payment_alerts_no_time: 1, stitched: 2,
    by_kind: {
      payment_alert: 4, transaction_limit_change: 3, token_setup_code_sent: 1, digital_token_activated: 2, token_cooling_notice: 1,
      card_added_to_wallet: 1, card_multiple_transactions_notice: 1, card_blocked: 1, alert_sent: 2,
    },
    statement_check: { alerts: 3, payments: 3, agree: true },
  })
  assert.doesNotMatch(JSON.stringify(marker.value), /KALLANG|4821|7730/)
})

test('a file not used gives no events, only the marker with its reason', () => {
  const out = alertFileCandidates(reading([]), sourceRef)
  assert.equal(out.length, 1)
  assert.equal(out[0].factKey, ALERT_FILE_MARKER)
  assert.equal((out[0].value as { reason: string }).reason, 'no_year')
})
