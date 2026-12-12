// U-27.7 refuse-only check, widened on 13 Dec (Elena's decision for U-26 until L-57): passport numbers and other
// identity-number formats are refused as well. The check refuses; it never masks. Made-up values only.

import assert from 'node:assert/strict'
import test from 'node:test'
import { leftoverSensitive } from '../../supabase/functions/_shared/facts/alerts/file.ts'
import { MADE_UP_DBS_FILE } from './u27-fixtures/dbs-alerts'

test('the existing three still refuse: a full card number, an NRIC or FIN, a one-time code after its keyword', () => {
  for (const t of [
    'Card 4000 0000 0000 0002 was charged',
    'Card 4000000000000002 was charged',
    'NRIC S0000001A',
    'FIN G0000001X',
    'Your OTP is 000123',
    'Do not share. Enter 00001234 to confirm',
    'PIN: 0001',
  ]) assert.equal(leftoverSensitive(t), true, t)
})

test('a Singapore passport number is refused', () => {
  assert.equal(leftoverSensitive('Holder K0000001Z'), true)
  assert.equal(leftoverSensitive('Holder E0000001Q'), true)
})

test('a Malaysian MyKad number with dashes is refused', () => {
  assert.equal(leftoverSensitive('IC 000101-00-0001 on file'), true)
  assert.equal(leftoverSensitive('holder 000101-00-0001'), true)
})

test('a Hong Kong identity number is refused', () => {
  assert.equal(leftoverSensitive('HK card A000001(0)'), true)
  assert.equal(leftoverSensitive('holder XA000001(A)'), true)
})

test('any other passport or identity number is refused after its keyword', () => {
  for (const t of [
    'Passport No: X0000001',
    'passport number AB0000001',
    'Passport 000000001',
    'ID number 000000001',
    'ID no. 0000000001',
    'MyKad: 000101000001',
    'KTP 0000000001',
    'identity card: Z000000A',
  ]) assert.equal(leftoverSensitive(t), true, t)
})

test('ordinary alert wording is not refused', () => {
  for (const t of [
    'Your card ending 0001 was charged SGD 1,234.56 on 28 Sep 21:10',
    'SGD 12,345.67 sent to ACME TRADING. Ref 0012345',
    'transaction ID 12345678',
    'Transaction ID: AB123456789',
    'Ref No: FT20260928001234',
    'Txn Ref 260928123456',
    'From your account ending 0002 on 28 Sep 2026 at 21:10 SGT',
    'If unauthorised, call 1800 000 0000',
    'MERCHANT X0000001 SINGAPORE',
    'Your PayNow transfer of S$2,400.00 was successful',
    'Card payment of USD 1,000.00 at 09:15 (SGT)',
    'Call 6000 0000 (24 hours)',
    'card ending 1234',
    'SGD 1,234.56',
    '28 Sep 21:10',
    'Ref 000000123456',
    'fin 123456 reference',
    'ic 000101000001 lower case',
    'nric 0000001 lower case',
  ]) assert.equal(leftoverSensitive(t), false, t)
})

test('no text in the made-up DBS alert file is refused', () => {
  const texts = JSON.stringify(MADE_UP_DBS_FILE)
  assert.equal(leftoverSensitive(texts), false)
})
