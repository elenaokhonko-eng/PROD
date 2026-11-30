import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { APPROVED, buildSnapshot, type CurrentFinding, type FactKey } from '../../lib/facts'

// Two sentences approved by Elena, 29 Nov 2026. Synthetic values only.
const money = (amount: number, currency = 'SGD') => ({ amount, currency, amountSgd: currency === 'SGD' ? amount : null, account: null })
const paid = (count: number, currency = 'SGD') => Array.from({ length: count }, () => ({ date: '2026-10-01', amount: money(10, currency), channel: null, payee: 'Sample', last4: null, instrument: 'other' }))
const agreed = (factKey: FactKey, value: unknown, sourceType: 'story' | 'document' = 'story'): CurrentFinding =>
  ({ id: factKey, factKey, findingType: 'agreed', values: [{ value, sources: [{ sourceType, sourceRef: {} }] }], status: 'resolved', resolution: { kind: 'agreed' } })
const today = { today: '2026-11-29' }

test('where payments are in another currency than the amount lost, the screen can say they were not compared', () => {
  const run = (...findings: CurrentFinding[]) => buildSnapshot(findings, 'free', null, today)
  assert.equal(run(agreed('total_loss', money(900)), agreed('transactions', paid(2, 'USD'))).notCompared, true)
  assert.equal(run(agreed('total_loss', money(900)), agreed('transactions', [...paid(1), ...paid(1, 'THB')])).notCompared, true)
  assert.equal(run(agreed('total_loss', money(20)), agreed('transactions', paid(2))).notCompared, false)
  assert.equal(run(agreed('total_loss', money(900))).notCompared, false)
  assert.equal(APPROVED.otherCurrency, "We couldn't compare the amount you lost with your payments because some are in another currency.")
  assert.match(readFileSync('components/state-machine/facts/confirm-facts-panel.tsx', 'utf8'), /view\.notCompared \?[\s\S]*APPROVED\.otherCurrency/)
})

test('over the limit, the sentence fits where the count came from', () => {
  assert.equal(APPROVED.tooManyPaymentsStated, 'This case has more than 180 payments. Please email info@guidebuoyai.sg so we can help you with it.')
  const block = (sourceType: 'story' | 'document') =>
    buildSnapshot([agreed('transactions', paid(181), sourceType)], 'free', null, today).blocks.find((b) => b.reason === 'too_many_payments') as { fromDocuments: boolean }
  assert.equal(block('story').fromDocuments, false)
  assert.equal(block('document').fromDocuments, true)
  const service = readFileSync('lib/server/facts/facts-service.ts', 'utf8')
  assert.match(service, /block\.fromDocuments \? APPROVED\.tooManyPayments : APPROVED\.tooManyPaymentsStated/)
})
