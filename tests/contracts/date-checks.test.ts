import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { buildSnapshot, buildTier0Input, dateChecks, type CurrentFinding, type FactKey } from '../../lib/facts'

// Requirements 12.24, accepted by Elena 29 Nov 2026. Pairs that can be true are confirmed or corrected; pairs that
// cannot, and dates in the future, are corrected only. Synthetic values only.
const today = '2026-11-29'
const money = (amount: number) => ({ amount, currency: 'SGD', amountSgd: amount, account: null })
const paid = (...dates: string[]) => dates.map((date) => ({ date, amount: money(10), channel: null, payee: 'Sample', last4: null, instrument: 'account_transfer' }))
const event = (date: string, value = 'yes') => ({ value, date, reference: null, channel: null })
const found = (facts: Record<string, unknown>) =>
  dateChecks(Object.fromEntries(Object.entries(facts).map(([k, value]) => [k, { label: 'confirmed', value }])) as any, today)
const only = (facts: Record<string, unknown>) => {
  const checks = found(facts)
  assert.equal(checks.length, 1, JSON.stringify(checks.map((c) => c.sentence)))
  return [checks[0].pair, checks[0].confirmable, checks[0].sentence]
}
const payments = paid('2026-10-05', '2026-10-09')

test('pairs that can be true ask the person to confirm, and never say a date is wrong', () => {
  assert.deepEqual(only({ transactions: payments, date_discovered: '2026-10-06' }), [1, true,
    'Your payments are dated 5 Oct 2026 to 9 Oct 2026. You told us you found out on 6 Oct 2026. Please confirm the dates.'])
  assert.deepEqual(only({ transactions: payments, reported_to_bank: event('2026-10-06') }), [2, true,
    'Your payments are dated 5 Oct 2026 to 9 Oct 2026. You told us you told your bank on 6 Oct 2026. Please confirm the dates.'])
  assert.deepEqual(only({ transactions: payments, reported_to_police: event('2026-10-06') }), [3, true,
    'Your payments are dated 5 Oct 2026 to 9 Oct 2026. You told us you reported to the police on 6 Oct 2026. Please confirm the dates.'])
  assert.deepEqual(only({ transactions: payments, written_complaint_sent: event('2026-10-01') }), [6, true,
    'You told us you sent a written complaint on 1 Oct 2026. Your first payment is dated 5 Oct 2026. Please check the dates.'])
})

test('pairs that cannot be true, and future dates, are corrected only', () => {
  assert.deepEqual(only({ date_discovered: '2026-10-06', reported_to_bank: event('2026-10-02') }), [4, false,
    'You told us you found out on 6 Oct 2026, but told your bank on 2 Oct 2026. Please correct one of these dates.'])
  assert.deepEqual(only({ reported_to_bank: event('2026-10-06'), bank_reply: { status: 'acknowledged', date: '2026-10-02' } }), [5, false,
    "Your bank's reply is dated 2 Oct 2026, before you told your bank on 6 Oct 2026. Please correct one of these dates."])
  assert.deepEqual(only({ written_complaint_sent: event('2026-10-06'), fidrec_filed: event('2026-10-02') }), [7, false,
    'Your FIDReC filing is dated 2 Oct 2026, before your written complaint on 6 Oct 2026. Please correct one of these dates.'])
  assert.deepEqual(only({ date_discovered: '2027-01-01' }), [8, false, '1 Jan 2027 is in the future. Please correct it.'])
})

test('same-day dates, a "no", and a reply that has not come raise nothing', () => {
  assert.deepEqual(found({ transactions: paid('2026-10-05'), date_discovered: '2026-10-05', reported_to_bank: event('2026-10-05'), reported_to_police: event('2026-10-05') }), [])
  assert.deepEqual(found({ transactions: payments, reported_to_bank: event('2026-10-01', 'no') }), [])
  assert.deepEqual(found({ reported_to_bank: event('2026-10-06'), bank_reply: { status: 'none', date: '2026-10-02' } }), [])
})

const agreed = (factKey: FactKey, value: unknown): CurrentFinding =>
  ({ id: factKey, factKey, findingType: 'agreed', values: [{ value, sources: [] }], status: 'resolved', resolution: { kind: 'agreed' } })
const blocks = (findings: CurrentFinding[], tickedDates: string[] = []) =>
  buildSnapshot(findings, 'free', null, { tickedDates, today }).blocks.filter((b) => b.reason === 'dates_to_check')

test('a tick lets a possible pair through, is saved, and is cleared by a changed date', () => {
  const findings = [agreed('transactions', payments), agreed('date_discovered', '2026-10-06')]
  assert.equal(blocks(findings).length, 1)
  const key = buildSnapshot(findings, 'free', null, { today }).dates[0].key
  assert.equal(blocks(findings, [key]).length, 0)
  const saved = buildSnapshot(findings, 'free', null, { tickedDates: [key], today }).facts as any
  assert.deepEqual(saved.confirmed_dates.value, [key])
  assert.equal(blocks([findings[0], agreed('date_discovered', '2026-10-07')], [key]).length, 1)
  assert.ok(!JSON.stringify(buildTier0Input({ facts: saved, findings: [], storyText: null, fidrecCheck: null } as any)).includes('confirmed_dates'))
  // A pair that cannot be true is not let through by any tick.
  const impossible = [agreed('date_discovered', '2026-10-06'), agreed('reported_to_bank', event('2026-10-02'))]
  const impossibleKey = buildSnapshot(impossible, 'free', null, { today }).dates[0].key
  assert.equal(blocks(impossible, [impossibleKey]).length, 1)
})

test('the screen offers the tick only where a pair can be true, and sends it with the confirmation', () => {
  const read = (file: string) => readFileSync(file, 'utf8')
  const panel = read('components/state-machine/facts/confirm-facts-panel.tsx')
  assert.match(panel, /check\.confirmable \?/)
  assert.match(panel, /These dates are correct\./)
  assert.match(panel, /!differenceSettled \|\| !datesSettled/)
  assert.match(read('app/api/cases/[caseId]/facts/snapshot/route.ts'), /confirmedDates/)
  assert.match(read('hooks/state-machine/facts/use-case-facts.ts'), /confirmedDates/)
})
