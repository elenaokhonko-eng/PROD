import { checklistStatus } from '../../lib/types/report'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { bankPackTimeline, evidenceLists, fidrecChronology, formatMoney, tier0System } from '../../lib/facts'

// Build 2, the output faults of requirements 12.17 whose wording Elena approved on 29 Nov 2026. Synthetic values only.
const confirmed = (value: unknown) => ({ label: 'confirmed', value })
const event = (date: string | null) => ({ value: 'yes', date, reference: null, channel: null })

test('O-1: a document showing another value is marked "Differs:", never "Shown:"', () => {
  const money = (amount: number) => ({ amount, currency: 'SGD', amountSgd: amount, account: null })
  const findings = [{
    factKey: 'total_loss', resolution: { kind: 'choice', index: 0 },
    values: [{ value: money(900), sources: [{ sourceType: 'story', sourceRef: {} }] }, { value: money(700), sources: [{ sourceType: 'document', sourceRef: { documentId: 'd', documentType: 'bank_statement' } }] }],
  }] as any
  const lists = evidenceLists({ total_loss: confirmed(money(900)) } as any, findings, { voice: 'complainant' })
  assert.equal(lists.differs.length, 1)
  assert.ok(lists.shown.includes(lists.differs[0]))
  for (const pack of ['bank-pack', 'fidrec-pack']) assert.match(readFileSync(`supabase/functions/_shared/facts/${pack}.ts`, 'utf8'), /differs: true/, pack)
  // The two files and the FIDReC screen share one label rule (A-19); the bank pack screen writes its own.
  assert.equal(checklistStatus({ present: true, differs: true }), 'Differs')
  for (const file of ['lib/server/facts/bank-pack-pdf.ts', 'lib/server/facts/fidrec-pack-pdf.ts', 'components/state-machine/layer3/fidrec-pack-view.tsx']) {
    assert.match(readFileSync(file, 'utf8'), /checklistStatus\(item\)/, file)
  }
  assert.match(readFileSync('components/state-machine/layer2/report-view.tsx', 'utf8'), /Differs/)
})

test('O-5: an acknowledgement is stated as one, entries are in date order, and an undated entry says so', () => {
  const timeline = bankPackTimeline({
    date_discovered: confirmed('2026-10-05'),
    reported_to_bank: confirmed(event(null)),
    reported_to_police: confirmed(event('2026-10-02')),
    bank_reply: confirmed({ status: 'acknowledged', date: '2026-10-06' }),
  } as any)
  assert.deepEqual(timeline, [
    { date: '2026-10-02', event: 'I reported the scam to the police' },
    { date: '2026-10-05', event: 'I found out about the scam' },
    { date: '2026-10-06', event: 'You acknowledged my report.' },
    { event: 'Date not given: I reported the scam to you' },
  ])
  const interim = bankPackTimeline({ bank_reply: confirmed({ status: 'interim', date: '2026-10-09' }) } as any)
  assert.deepEqual(interim, [{ event: 'You replied on 9 Oct 2026.' }])
  const fidrec = fidrecChronology({ reported_to_bank: confirmed(event(null)), bank_reply: confirmed({ status: 'final_reply', date: '2026-10-09' }) } as any)
  assert.ok(fidrec.some((item) => !item.date && item.event.startsWith('Date not given: ')))
})

test('O-11: an amount shows two decimals, or none for whole dollars', () => {
  for (const [amount, shown] of [[7372.5, 'S$7,372.50'], [12900, 'S$12,900'], [0.1, 'S$0.10'], [1.005, 'S$1.01']] as const) {
    assert.equal(formatMoney({ amount, currency: 'SGD', amountSgd: amount }), shown)
  }
})

test('O-12: the summary is told to use plain words', () => {
  const prompt = tier0System(null)
  assert.match(prompt, /plain words/)
  assert.match(prompt, /"classified as"/)
  assert.match(prompt, /abbreviation/)
})
