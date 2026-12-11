// U-27.3 and U-27.7 (requirements 15.13): code, not the model, fills in each alert's fields from the copied words, by
// the DBS pattern table. Made-up values only.

import assert from 'node:assert/strict'
import test from 'node:test'
import { readDbsMessage } from '../../supabase/functions/_shared/facts/alerts/dbs.ts'
import { PAYNOW_2400 } from './u27-fixtures/dbs-alerts'

const sms = (text: string) => ({ source_kind: 'sms_screenshot' as const, text, subject: '', sent_line: '' })

test('pattern 1: a PayNow alert gives amount, account, payee, UEN ending, date, time and time zone', () => {
  assert.deepEqual(readDbsMessage(sms(PAYNOW_2400)), {
    kind: 'payment_alert', template: 'dbs-1-paynow', channel: 'paynow', amount: '2,400.00', currency: 'S$',
    event_day: 2, event_month: 10, event_time: '10:02', timezone: 'SGT', time_source: 'in_message',
    account_ending: '4821', card_ending: null, counterparty: 'KALLANG TRADING', counterparty_ref_ending: '901A',
    limit_scope: null, previous_limit: null, new_limit: null, wallet: null, cooling_hours: null, reference: null,
  })
})

test('every sender prefix is accepted: "Fr DBS:", "DBS:", "<DBS>" and none', () => {
  const body = PAYNOW_2400.replace(/^Fr DBS: /, '')
  for (const prefix of ['Fr DBS: ', 'DBS: ', '<DBS> ', '']) {
    assert.equal(readDbsMessage(sms(prefix + body)).template, 'dbs-1-paynow', prefix || '(none)')
  }
})

test('pattern 2: a card alert keeps its foreign currency, as written, and carries no time', () => {
  const r = readDbsMessage(sms('DBS: A card txn of USD250.00 from DBS/POSB card was completed. If unauthorised, call DBS hotline.'))
  assert.equal(r.kind, 'payment_alert')
  assert.equal(r.template, 'dbs-2-card')
  assert.equal(r.channel, 'card')
  assert.equal(r.currency, 'USD')
  assert.equal(r.amount, '250.00')
  assert.equal(r.time_source, 'none')
  assert.equal(r.event_time, null)
})

test('patterns 3 and 4: limit changes by SMS, own bank and other banks', () => {
  const own = readDbsMessage(sms("Fr DBS: You've increased your DBS/POSB transfer limit to S$5,000.00 on 02 Oct 09:40. If unauthorised, call DBS hotline."))
  assert.equal(own.kind, 'transaction_limit_change')
  assert.equal(own.template, 'dbs-3-limit-own')
  assert.equal(own.limit_scope, 'own_bank')
  assert.equal(own.new_limit, '5,000.00')
  assert.equal(own.event_time, '09:40')
  const other = readDbsMessage(sms("Fr DBS: You've increased your other bank's daily limit to S$5,000.00 on 02 Oct 09:41. If unauthorised, call DBS hotline."))
  assert.equal(other.template, 'dbs-4-limit-other')
  assert.equal(other.limit_scope, 'other_banks')
})

test('pattern 5: the emailed limit alert, read from its subject and labelled lines, "(SGT)" form', () => {
  const r = readDbsMessage({
    source_kind: 'email_screenshot', subject: 'digibank Alert - Successful limit update', sent_line: 'Thu, 02 Oct 2026 09:42',
    text: "Transaction Ref: 7700012345\nYou've successfully updated your limit for Interbank payments.\nDate and Time: 02 Oct 09:42 (SGT)\nPrevious Limit: S$1,000.00\nNew Limit: S$5,000.00",
  })
  assert.equal(r.kind, 'transaction_limit_change')
  assert.equal(r.template, 'dbs-5-limit-email')
  assert.equal(r.limit_scope, 'other_banks')
  assert.equal(r.previous_limit, '1,000.00')
  assert.equal(r.new_limit, '5,000.00')
  assert.equal(r.reference, '7700012345')
  assert.deepEqual([r.event_day, r.event_month, r.event_time, r.timezone], [2, 10, '09:42', 'SGT'])
})

test('patterns 6 to 8: token set-up code, token activated and the cooling notice, "DD/MM HH:MM" form', () => {
  const code = readDbsMessage(sms("ALERT: DO NOT share this OTP with anyone. You're setting up your DBS digital token which can be used to approve online transactions such as payments and transfers, adding a new payee and updating your contact details. If unauthorised, call DBS hotline. To proceed, enter [code]. 02/10 09:30"))
  assert.equal(code.kind, 'token_setup_code_sent')
  assert.deepEqual([code.event_day, code.event_month, code.event_time, code.timezone], [2, 10, '09:30', null])
  const set = readDbsMessage(sms("You've set up your digital token on 02/10 09:33. As a safety precaution, high risk transactions can only be done in 12 hours. If unauthorised, call DBS hotline."))
  assert.equal(set.kind, 'digital_token_activated')
  assert.equal(set.cooling_hours, 12)
  const cooling = readDbsMessage(sms('As a safety precaution, your digital token set up at 02/10 09:33 can only be used for high risk transactions in 12 hours. If unauthorised, call DBS hotline.'))
  assert.equal(cooling.kind, 'token_cooling_notice')
  assert.equal(cooling.event_time, '09:33')
  assert.equal(cooling.cooling_hours, 12)
})

test('patterns 9 to 11: wallet, multiple transactions and card blocked carry no time of their own', () => {
  const wallet = readDbsMessage(sms("You've successfully added your DBS/POSB card ending 7730 to HarbourPay to pay using the mobile wallet. If unauthorised, call DBS hotline."))
  assert.deepEqual([wallet.kind, wallet.card_ending, wallet.wallet, wallet.time_source], ['card_added_to_wallet', '7730', 'HarbourPay', 'none'])
  const many = readDbsMessage(sms('<DBS> Your DBS/POSB Card ending 7730 was used for multiple transactions today. If it is unauthorised, please call DBS hotline.'))
  assert.deepEqual([many.kind, many.card_ending, many.time_source], ['card_multiple_transactions_notice', '7730', 'none'])
  for (const text of [
    'Dear Customer, for security reasons, your card number ending 7730 has been blocked from use. Please call DBS hotline immediately.',
    'Dear Customer, our attempts to call you were unsuccessful. For security reasons, your card number ending 7730 has been blocked. Please call DBS hotline.',
  ]) {
    const blocked = readDbsMessage(sms(text))
    assert.deepEqual([blocked.kind, blocked.card_ending, blocked.time_source], ['card_blocked', '7730', 'none'])
  }
})

test('general rule: a message that matches no pattern but holds a date and a time is "alert sent", with its time', () => {
  const r = readDbsMessage(sms('DBS: A new payee KALLANG TRADING was added to your account on 02 Oct 09:45 SGT.'))
  assert.deepEqual([r.kind, r.template, r.time_source, r.event_time, r.event_day, r.event_month], ['alert_sent', 'general', 'in_message', '09:45', 2, 10])
})

test('a message with no date and time is "alert sent" with no time', () => {
  const r = readDbsMessage(sms('DBS: Enjoy weekend cashback on dining with your card. T&Cs apply.'))
  assert.deepEqual([r.kind, r.time_source, r.event_time], ['alert_sent', 'none', null])
})

test('a time that cannot be read is reported as such, never guessed', () => {
  const r = readDbsMessage(sms('Fr DBS: Successful PayNow: S$2,400.00 from A/C ending 4821 to KALLANG TRADING (UEN ending 901A), 02 Okt 10:02 SGT. If unauthorised, call DBS hotline.'))
  assert.equal(r.time_source, 'unreadable')
  assert.equal(r.event_time, null)
})
