// U-27.4, U-27.5 and U-27.7 (requirements 15.13): the rules for a whole file of alert screenshots. The model only copies;
// these are code's decisions. Made-up values only.

import assert from 'node:assert/strict'
import test from 'node:test'
import { readAlertFile } from '../../supabase/functions/_shared/facts/alerts/file.ts'
import { MADE_UP_DBS_FILE, PAYNOW_2400, STATEMENT_PAYMENTS } from './u27-fixtures/dbs-alerts'

const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v))
const read = (pages = MADE_UP_DBS_FILE, statementPayments: Array<{ date: string | null }> = STATEMENT_PAYMENTS) =>
  readAlertFile({ institution: 'dbs', pages: copy(pages), statementPayments })

test('the made-up file is used, whole', () => {
  const r = read()
  assert.equal(r.used, true)
  assert.equal(r.reason, null)
})

test('identical messages are both real: keyed by page and order, never removed as duplicates', () => {
  const twins = read().entries.filter((e) => e.text === PAYNOW_2400)
  assert.equal(twins.length, 2)
  assert.deepEqual(twins.map((e) => `${e.page}:${e.order}`), ['1:4', '1:5'])
})

test('messages cut off at the top or the bottom are counted apart and not used', () => {
  const r = read()
  assert.equal(r.cut_off, 2)
  assert.ok(r.entries.every((e) => e.complete))
})

test('overlapping screenshots: the same run at the end of one and the start of the next is counted once', () => {
  const r = read()
  assert.equal(r.stitched, 2)
  assert.ok(!r.entries.some((e) => e.page === 2 && (e.order === 1 || e.order === 2)))
  assert.equal(r.entries.filter((e) => e.kind === 'payment_alert' && e.channel === 'paynow').length, 3)
})

test('overlapping screenshots copied with different line breaks are still stitched: line breaks are layout, not words', () => {
  // The proof of 12 Dec: the model kept the screenshot's line breaks on one page and not on the next, and the shared run
  // was counted twice (18 in place of 16).
  const pages: typeof MADE_UP_DBS_FILE = copy(MADE_UP_DBS_FILE)
  for (const e of pages[0].entries) e.text = e.text.replace(/ (?=from A\/C|TRADING|10:02|hotline)/g, '\n')
  const r = read(pages)
  assert.equal(r.stitched, 2)
  assert.equal(r.entries.length, read().entries.length)
})

test('a word that differs is not stitched, even inside the same line breaks', () => {
  const pages: typeof MADE_UP_DBS_FILE = copy(MADE_UP_DBS_FILE)
  pages[0].entries[4].text = pages[0].entries[4].text.replace('S$2,400.00', 'S$2,401.00')
  assert.ok(read(pages).stitched < 2)
})

test('pages out of order: entries are sorted by the institution\'s time, the year taken from the statements', () => {
  const timed = read().entries.filter((e) => e.time_source === 'in_message').map((e) => e.event_at)
  assert.deepEqual(timed, [
    '2026-09-28T21:10', '2026-10-02T09:30', '2026-10-02T09:33', '2026-10-02T09:33', '2026-10-02T09:40', '2026-10-02T09:41',
    '2026-10-02T09:42', '2026-10-02T10:02', '2026-10-02T10:02', '2026-10-02T10:05', '2026-10-02T10:30',
  ])
})

test('a file can hold the same kind more than once: both token set-ups are kept', () => {
  assert.equal(read().entries.filter((e) => e.kind === 'digital_token_activated').length, 2)
})

test('messages with no time of their own are kept and counted by kind, with no time worked out', () => {
  const r = read()
  const none = r.entries.filter((e) => e.time_source === 'none')
  assert.equal(r.no_time, 5)
  assert.equal(none.length, 5)
  assert.ok(none.every((e) => e.event_at === null))
  assert.deepEqual(r.by_kind, {
    payment_alert: 4, transaction_limit_change: 3, token_setup_code_sent: 1, digital_token_activated: 2, token_cooling_notice: 1,
    card_added_to_wallet: 1, card_multiple_transactions_notice: 1, card_blocked: 1, alert_sent: 2,
  })
})

test('payment alerts with no time of their own (a card alert) are counted apart, for the count-only E-1', () => {
  assert.equal(read().payment_alerts_no_time, 1)
  const failed: typeof MADE_UP_DBS_FILE = copy(MADE_UP_DBS_FILE)
  failed[0] = { page: 1, ok: false, entries: [] }
  assert.equal(read(failed).payment_alerts_no_time, 0)
})

test('the phone\'s date line is stored, never used as the institution\'s time', () => {
  const limit = read().entries.find((e) => e.page === 1 && e.order === 2)!
  assert.equal(limit.phone_time_line, 'Thu, 2 Oct')
  assert.equal(limit.event_at, '2026-10-02T09:40')
})

test('the count of payment alerts with a date is compared with the statement\'s payments on those dates, and recorded', () => {
  assert.deepEqual(read().statement_check, { alerts: 3, payments: 3, agree: true })
  assert.deepEqual(read(MADE_UP_DBS_FILE, STATEMENT_PAYMENTS.slice(0, 2)).statement_check, { alerts: 3, payments: 2, agree: false })
})

test('no statement gives the year: the file is not used', () => {
  const r = read(MADE_UP_DBS_FILE, [])
  assert.equal(r.used, false)
  assert.equal(r.reason, 'no_year')
})

test('the year across a year end comes from the statements\' dates', () => {
  const pages = [{ page: 1, ok: true, entries: [
    { ...MADE_UP_DBS_FILE[0].entries[3], page: 1, order: 1, text: PAYNOW_2400.replace('02 Oct 10:02', '31 Dec 23:50') },
    { ...MADE_UP_DBS_FILE[0].entries[3], page: 1, order: 2, text: PAYNOW_2400.replace('02 Oct 10:02', '01 Jan 00:10') },
  ] }]
  const r = read(pages, [{ date: '2026-12-31' }, { date: '2027-01-01' }])
  assert.deepEqual(r.entries.map((e) => e.event_at), ['2026-12-31T23:50', '2027-01-01T00:10'])
})

test('whole or nothing: a page that could not be transcribed means the file is not used', () => {
  const pages = copy(MADE_UP_DBS_FILE)
  pages[2] = { page: 3, ok: false, entries: [] }
  const r = read(pages)
  assert.equal(r.used, false)
  assert.equal(r.reason, 'page_not_transcribed')
  assert.deepEqual(r.entries, [])
})

test('whole or nothing: a complete message whose time code cannot read means the file is not used', () => {
  const pages = copy(MADE_UP_DBS_FILE)
  pages[1].entries[2].text = pages[1].entries[2].text.replace('02 Oct 10:05', '02 Okt 10:05')
  const r = read(pages)
  assert.equal(r.used, false)
  assert.equal(r.reason, 'time_unreadable')
})

test('a cut-off message with an unreadable time does not stop the file', () => {
  const pages = copy(MADE_UP_DBS_FILE)
  pages[0].entries[0].text = 'to KALLANG TRADING (UEN ending 901A), 02 Okt 09:58 SGT.'
  assert.equal(read(pages).used, true)
})

test('redaction is checked by code: an entry still holding a code, a card number or an identity number is refused', () => {
  for (const leak of [
    'To proceed, enter 482913. 02/10 09:30',
    'Your card 4111 1111 1111 1111 was used. 02 Oct 10:00 SGT',
    'Customer S1234567D, your limit was changed on 02 Oct 10:00.',
  ]) {
    const pages = copy(MADE_UP_DBS_FILE)
    pages[4].entries[2].text = leak
    const r = read(pages)
    assert.equal(r.used, false, leak)
    assert.equal(r.reason, 'entry_refused', leak)
  }
})

test('a transaction reference is not taken for a code', () => {
  assert.equal(read().entries.find((e) => e.page === 4)!.reference, '7700012345')
})
