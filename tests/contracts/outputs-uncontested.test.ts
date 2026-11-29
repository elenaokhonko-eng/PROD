import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { APPROVED, assessSrf, buildTier0Input, differenceNote, evidenceLists, paymentColumns, srfAssessmentText, srfFactsFromSnapshot, transactionRows } from '../../lib/facts'
import { ensureReconciled, FactsCallCeilingError } from '../../lib/server/facts/run-reconcile'

// Requirements 12.17 (O-2, O-4, O-9, O-10) and Elena's approvals of 29 Nov 2026. Synthetic values only.
const money = (amount: number) => ({ amount, currency: 'SGD', amountSgd: amount, account: null })
const txn = (date: string | null, amount: number) => ({ date, amount: money(amount), channel: null, payee: 'Sample', last4: null, instrument: 'account_transfer' as const })
const confirmed = (value: unknown) => ({ label: 'confirmed' as const, value })
const doc = (documentId: string, documentType: string) => ({ sourceType: 'document' as const, sourceRef: { documentId, documentType } })
const said = { sourceType: 'story' as const, sourceRef: {} }

test('O-4: every payments table is in date order, undated rows last, marks on their own rows', () => {
  const list = [txn('2026-10-20', 2), txn(null, 9), txn('2026-10-01', 1)]
  const rows = transactionRows(list, [[txn('2026-10-01', 1)]])
  assert.deepEqual(rows.map((r) => r.Amount), ['S$1', 'S$2', 'S$9'])
  assert.deepEqual(rows.map((r) => r[APPROVED.notShownMark]), ['', '✓', '✓'])
})

test('O-2: an uploaded police report with its number shows that the police were told', () => {
  const facts = { reported_to_police: confirmed({ value: 'yes', date: '2026-10-02', reference: null, channel: null }), police_report_number: confirmed('G/20261002/0000') } as any
  const findings = [
    { factKey: 'reported_to_police', resolution: { kind: 'acknowledged' }, values: [{ value: facts.reported_to_police.value, sources: [said] }] },
    { factKey: 'police_report_number', resolution: { kind: 'agreed' }, values: [{ value: 'G/20261002/0000', sources: [doc('p', 'police_report')] }] },
  ] as any
  const { shown, missing } = evidenceLists(facts, findings)
  assert.ok(shown.some((line) => line.startsWith('Whether you reported this to the police')), shown.join('|'))
  assert.ok(!missing.some((line) => line.includes('police')), missing.join('|'))
})

test('O-9: "no document" is decided from the sources, whatever the label', () => {
  const facts = { total_loss: confirmed(money(500)), institution_names: confirmed([{ name: 'DBS/POSB', type: 'bank' }]) } as any
  const finding = (sources: unknown[]) => [{ fact_key: 'total_loss', finding_type: 'conflict', values: [{ value: money(500), sources }], resolution: { kind: 'choice', index: 0 } }]
  const input = (sources: unknown[]) => buildTier0Input({ facts, findings: finding(sources), storyText: null, fidrecCheck: null } as any) as any
  assert.equal(input([said]).confirmed_facts.total_loss.status, 'claimant_only')
  assert.equal(input([said]).facts_without_document.length, 1)
  assert.equal(input([doc('s', 'bank_statement')]).confirmed_facts.total_loss.status, 'confirmed')
  assert.equal(input([doc('s', 'bank_statement')]).facts_without_document.length, 0)
  assert.equal(input([said]).confirmed_facts.institution_names.status, 'confirmed', 'facts no document is expected for are left as they are')
})

const assessment = (facts: Record<string, unknown>) => srfAssessmentText(assessSrf(srfFactsFromSnapshot(facts as any)))
const phishing = {
  scam_type: confirmed(['phishing_sms_or_message']), phishing_channel: confirmed('sms'),
  credentials_or_otp_shared: confirmed('entered_on_fake_site_or_app'), impersonated_entity_type: confirmed('bank_or_fi'),
  institution_names: confirmed([{ name: 'DBS/POSB', type: 'bank' }]), account_types: confirmed(['savings_or_current']),
  transactions: confirmed([txn('2026-10-01', 100)]),
}

test('SRF headings and the added paragraph, and a Sources line that names every document cited (O-10)', () => {
  const text = assessment(phishing)
  assert.match(text, /: The SRF applies to this type of scam$/m)
  assert.doesNotMatch(text, /Likely covered by the SRF/)
  assert.ok(text.includes('This does not decide who bears the loss. Under Section 6 of the SRF Guidelines'))
  assert.ok(text.includes('(paragraphs 6.7, 6.8 and 7.11).'))
  const card = assessment({ ...phishing, account_types: confirmed(['credit_card']), transactions: confirmed([{ ...txn('2026-10-01', 100), instrument: 'sg_card' }]) })
  for (const [cited, listed] of [
    ['ABS Code of Practice', 'ABS Code of Practice for Banks – Credit Cards'],
    ['written reply to Parliament', 'MAS written reply to Parliament, 7 January 2025'],
  ]) {
    assert.ok(card.includes(cited), cited)
    assert.ok(card.split('\n').find((l) => l.startsWith('Sources:'))!.includes(listed), listed)
  }
  assert.ok(!text.split('\n').find((l) => l.startsWith('Sources:'))!.includes('ABS Code'), 'only what is cited')
})

test('approved sentences: "the Complainant" in packs, and the free evaluation’s "not sure"', () => {
  const ticked = { confirmed_difference: { value: { total: 900, sum: 100, difference: 800, currency: 'SGD' } } }
  assert.equal(differenceNote(ticked, 'claimant'), 'The Complainant states a total loss of S$900. The payments disputed add up to S$100. The Complainant has confirmed both figures.')
  const unsure = { unsure_difference: { value: { total: 900, sum: 100, currency: 'SGD', unsure: ['total_loss'] } } }
  assert.equal(differenceNote(unsure, 'claimant'), 'The amount stated as lost is S$900. The payments listed total S$100. The Complainant is not sure of the amount lost.')
  assert.equal(differenceNote(unsure, 'you'), 'You gave S$900 as the amount lost. The payments listed add up to S$100. You are not sure of the amount lost.')
  const panel = readFileSync('components/state-machine/facts/confirm-facts-panel.tsx', 'utf8')
  assert.match(panel, /tooMany\s*\?\s*'Too many payment lines'/)
})

test('after 300 reading calls a case is not read again, unless its ceiling has been raised', async () => {
  const usage = Array.from({ length: 300 }, () => ({ case_id: 'case-1', purpose: 'fact_extraction', outcome: 'ok' }))
  const tables: Record<string, any[]> = { case_story_revisions: [{ id: 's', case_id: 'case-1', revision: 1, story_text: 'Synthetic story.' }], model_usage: usage }
  const service = {
    from(name: string) {
      const rows = (tables[name] ??= [])
      const filters: Array<(row: any) => boolean> = []
      let added: any[] | null = null
      const run = () => added ?? rows.filter((row) => filters.every((keep) => keep(row)))
      const query: any = {
        select: () => query, order: () => query, limit: () => query, gte: () => query, update: () => query,
        eq: (c: string, v: unknown) => (filters.push((r) => r[c] === v), query),
        is: () => query,
        in: (c: string, v: unknown[]) => (filters.push((r) => v.includes(r[c])), query),
        insert: (v: any) => ((added = [v].flat().map((r, i) => ({ id: `n${rows.length + i}`, created_at: new Date().toISOString(), ...r }))), rows.push(...added), query),
        single: async () => ({ data: run()[0] ?? null, error: null }),
        maybeSingle: async () => ({ data: name === 'case_story_revisions' ? run()[0] : null, error: null }),
        then: (resolve: any) => {
          const data = added ?? run()
          return resolve({ data, count: data.length, error: null })
        },
      }
      return query
    },
  } as any
  let calls = 0
  const read = () => ensureReconciled(service, 'case-1', async () => (calls++, {}))
  await assert.rejects(read(), FactsCallCeilingError)
  assert.equal(calls, 0)
  process.env.FACT_CALL_CEILING_RAISED_CASE_IDS = 'other, case-1'
  await read()
  assert.equal(calls, 1)
  delete process.env.FACT_CALL_CEILING_RAISED_CASE_IDS
  assert.equal(APPROVED.callCeiling, "We couldn't finish checking this case. Your story and documents are saved. Please email info@guidebuoyai.sg and we'll help you with it.")
  assert.match(readFileSync('app/api/cases/[caseId]/facts/route.ts', 'utf8'), /FactsCallCeilingError[\s\S]*reason: "call_ceiling"/)
})

// O-13, column order: a pack is stored as JSON in the database, which does not keep the order of keys.
test('the payments table has one column order, however its rows were stored', () => {
  const stored = { Date: '1 Oct 2026', Amount: 'S$1', Method: 'Card payment', 'Paid to': 'Sample', [APPROVED.notShownMark]: '' }
  assert.deepEqual(paymentColumns(stored), ['Date', 'Amount', 'Paid to', 'Method', APPROVED.notShownMark])
  for (const file of ['components/state-machine/facts/payments-table.tsx', 'lib/server/fidrec/build-case-pack-pdf.ts']) {
    assert.match(readFileSync(file, 'utf8'), /paymentColumns\(rows\[0\]\)/, file)
  }
})

// O-13: method names approved by Elena, 29 Nov 2026, each the same as the choice a person makes.
test('the tables use the approved method names', () => {
  const method = (instrument: string | null) => transactionRows([{ ...txn('2026-10-01', 1), instrument: instrument as 'other' | null }])[0].Method
  assert.deepEqual(['account_transfer', 'sg_card', 'ewallet', 'other'].map(method), ['Bank transfer', 'Card', 'E-wallet or payment app', 'Something else'])
  // Nobody has been asked about this one yet, so it does not say they were not sure.
  assert.equal(method(null), 'Not known')
})
