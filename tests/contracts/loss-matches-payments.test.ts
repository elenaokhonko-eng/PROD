import assert from 'node:assert/strict'
import test from 'node:test'
import type { FactKey } from '../../lib/facts'
import { buildSnapshot, type CurrentFinding } from '../../supabase/functions/_shared/facts/snapshot'

// Elena, 29 Nov 2026: "there should be a check between amount lost and payments you dispute - total must match up".
// Her case had S$12,900 lost and one payment of S$1,200, neither with a document, and the product accepted both.
// Synthetic values only.

const lost = (amount: number) => ({ amount, currency: 'SGD', amountSgd: amount, account: null })
const paid = (...amounts: number[]) => amounts.map((amount) => ({ date: '2026-10-01', amount: { amount, currency: 'SGD', amountSgd: amount }, channel: null, payee: 'Sample Shop', last4: null, instrument: 'other' }))

/** A fact the person kept with no document behind it ("No supporting document"). */
const kept = (factKey: FactKey, value: unknown): CurrentFinding =>
  ({ id: factKey, factKey, findingType: 'unsupported', values: [{ value, sources: [] }], status: 'acknowledged', resolution: { kind: 'acknowledged' } })
const agreed = (factKey: FactKey, value: unknown): CurrentFinding =>
  ({ id: factKey, factKey, findingType: 'agreed', values: [{ value, sources: [] }], status: 'resolved', resolution: { kind: 'agreed' } })
const notSure = (factKey: FactKey, value: unknown): CurrentFinding =>
  ({ id: factKey, factKey, findingType: 'unsupported', values: [{ value, sources: [] }], status: 'not_sure', resolution: { kind: 'not_sure' } })

const mismatches = (findings: CurrentFinding[]) => buildSnapshot(findings, 'free').blocks.filter((b) => b.reason === 'total_differs_from_transactions')

test('amounts with no document must match the payments disputed', () => {
  const block = { reason: 'total_differs_from_transactions', factKey: 'total_loss', total: 12900, sum: 1200 }
  assert.deepEqual(mismatches([kept('total_loss', lost(12900)), kept('transactions', paid(1200))]), [block])
  assert.deepEqual(mismatches([kept('total_loss', lost(12900)), agreed('transactions', paid(1200))]), [block])
  assert.deepEqual(mismatches([agreed('total_loss', lost(12900)), kept('transactions', paid(1200))]), [block])
})

test('figures that add up, and figures the person is not sure of, are not stopped', () => {
  assert.deepEqual(mismatches([kept('total_loss', lost(12900)), kept('transactions', paid(9800, 3100))]), [])
  assert.deepEqual(mismatches([notSure('total_loss', lost(12900)), kept('transactions', paid(1200))]), [])
  assert.deepEqual(mismatches([kept('total_loss', lost(12900)), notSure('transactions', paid(1200))]), [])
  assert.deepEqual(mismatches([kept('total_loss', lost(12900))]), [])
})
