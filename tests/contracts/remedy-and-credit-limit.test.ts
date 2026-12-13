// Requirements section 15 (Elena, 30 Nov 2026): the figures behind U-2 "Remedy sought" and U-3 "credit limit against
// charges". Not connected to any screen or pack: their sentences wait for approval. Synthetic values only.

import assert from 'node:assert/strict'
import test from 'node:test'

import { readCreditLimit } from '../../supabase/functions/_shared/credit-limit.ts'
import { chargesOverLimit, remedyFigures } from '../../supabase/functions/_shared/facts/remedy.ts'
import type { Piece } from '../../supabase/functions/_shared/statement-rows.ts'

const paid = (amount: number, instrument: string | null, currency = 'SGD') =>
  ({ date: '2026-08-14', amount: { amount, currency, amountSgd: currency === 'SGD' ? amount : null }, channel: null, payee: null, last4: null, instrument }) as never
const charge = (amount: number | null, kind = 'late_fee') =>
  ({ date: '2026-09-01', amount: amount === null ? null : { amount, currency: 'SGD', amountSgd: amount }, kind, description: null, relatedTransactionIndex: null }) as never

test('U-2: the total, how much left the bank account and how much the card, in cents', () => {
  const figures = remedyFigures([paid(0.1, 'account_transfer'), paid(0.2, 'account_transfer'), paid(1912.4, 'sg_card')], [])
  assert.deepEqual(
    [figures!.total, figures!.account, figures!.card, figures!.other, figures!.currency],
    [1912.7, 0.3, 1912.4, 0, 'SGD'],
  )
})

test('U-2: a payment from neither, or from an unknown source, is kept apart and still counted', () => {
  const figures = remedyFigures([paid(10, 'ewallet'), paid(5, null), paid(1, 'other')], [])
  assert.deepEqual([figures!.total, figures!.account, figures!.card, figures!.other], [16, 0, 0, 16])
})

test('U-2: charges on top are stated separately and included; one with no amount is counted as unknown', () => {
  const figures = remedyFigures([paid(100, 'sg_card')], [charge(25), charge(12.5, 'interest'), charge(null)])
  assert.deepEqual([figures!.total, figures!.charges, figures!.withCharges, figures!.chargesWithoutAmount], [100, 37.5, 137.5, 1])
})

test('U-2: no figure where currencies differ, or where there is no payment', () => {
  assert.equal(remedyFigures([paid(10, 'sg_card'), paid(10, 'sg_card', 'USD')], []), null)
  assert.equal(remedyFigures([], []), null)
})

const at = (str: string, x: number, y: number): Piece => ({ str, x, y, width: str.length * 5 })

test('U-3: the limit is read under its column title, on the same line, or in one piece', () => {
  const columns = [at('STATEMENT DATE', 40, 700), at('CREDIT LIMIT', 160, 700), at('MINIMUM PAYMENT', 280, 700),
    at('31 Aug 2026', 40, 686), at('$9,000.00', 164, 686), at('$288.00', 290, 686)]
  assert.equal(readCreditLimit([columns]), 9000)
  assert.equal(readCreditLimit([[at('Credit Limit', 40, 700), at('S$9,000.00', 200, 700)]]), 9000)
  assert.equal(readCreditLimit([[at('Credit limit: SGD 12,500.00', 40, 700)]]), 12500)
})

test('U-3: nothing is guessed: no title, no figure at the title, two different limits, or an available limit', () => {
  assert.equal(readCreditLimit([[at('Minimum payment', 40, 700), at('$288.00', 40, 686)]]), null)
  assert.equal(readCreditLimit([[at('CREDIT LIMIT', 160, 700), at('$288.00', 400, 686)]]), null)
  assert.equal(readCreditLimit([[at('Credit limit: S$9,000.00', 40, 700)], [at('Credit limit: S$8,000.00', 40, 700)]]), null)
  assert.equal(readCreditLimit([[at('Available credit limit', 40, 700), at('$100.00', 200, 700)]]), null)
})

test('U-3: charges larger than the limit are over it; smaller ones leave it unknown without the balance', () => {
  assert.equal(chargesOverLimit(9000, 9607.74), true)
  assert.equal(chargesOverLimit(9000, 9000), null)
  assert.equal(chargesOverLimit(9000, 100), null)
})
