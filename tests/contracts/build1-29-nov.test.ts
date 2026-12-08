import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { APPROVED, assessSrf, evidenceLists, MAX_PAYMENTS, srfAssessmentText, srfFactsFromSnapshot } from '../../lib/facts'
import { limitLines, paymentRows } from '../../lib/server/facts/document-parts'
import { documentLimit, MAX_DOCUMENTS, MAX_PDF_PAGES } from '../../lib/upload-limits'

// Elena's decisions of 29 Nov 2026 (requirements 12.30, 12.31, 13). Everything here is made up.

test('C-5: an IP address is not an amount', () => {
  const log = ['01 Aug 2026 09:14 sign-in from 192.168.1.10', '2026-08-02 login 10.0.2.15 success', '02/08/2026 from 203.0.113.7'].join('\n')
  assert.equal(paymentRows(log), 0)
  assert.equal(limitLines(log), 0)
  const payments = ['01 Aug 2026 Sample 10.25', '02/08/2026 Sample S$1,200.00 8,800.00', '2026-08-03 total 10.00.']
  assert.equal(paymentRows(payments.join('\n')), 3)
})

test('180 payment lines everywhere, in the sentences too; 15 files and 30 pages a file', () => {
  assert.equal(MAX_PAYMENTS, 180)
  assert.match(APPROVED.tooManyPayments, /more than 180 payment lines/)
  assert.equal(MAX_DOCUMENTS, 15)
  assert.equal(MAX_PDF_PAGES, 30)
  assert.equal(documentLimit({}).max, 15)
  const panel = readFileSync('components/state-machine/layer1/evidence-upload-panel.tsx', 'utf8')
  assert.ok(panel.includes('Up to 15 files and 150 pages in total. PDF, PNG or JPEG, up to 15 MB and 30 pages each.'))
})

test('option A: a pack states the rules about "the Complainant"; the free evaluation keeps "you"', () => {
  const confirmed = (value: unknown) => ({ label: 'confirmed', value })
  const base = {
    scam_type: confirmed(['phishing_sms_or_message']), phishing_channel: confirmed('sms'),
    credentials_or_otp_shared: confirmed('entered_on_fake_site_or_app'), impersonated_entity_type: confirmed('bank_or_fi'),
    institution_names: confirmed([{ name: 'DBS/POSB', type: 'bank' }]),
  }
  const money = { amount: 100, currency: 'SGD', amountSgd: 100 }
  const paid = (instrument: string) => confirmed([{ date: '2026-10-01', amount: money, channel: null, payee: 'Sample', last4: null, instrument }])
  for (const facts of [
    { ...base, account_types: confirmed(['savings_or_current']), transactions: paid('account_transfer') },
    { ...base, account_types: confirmed(['credit_card']), transactions: paid('sg_card') },
    { ...base, scam_type: confirmed(['investment']), account_types: confirmed(['savings_or_current']), transactions: paid('account_transfer') },
  ]) {
    const assessment = assessSrf(srfFactsFromSnapshot(facts as any))
    const pack = srfAssessmentText(assessment, 'complainant')
    assert.doesNotMatch(pack, /\b(you|your|yourself)\b/i, pack)
    assert.match(pack, /the Complainant/)
    assert.match(srfAssessmentText(assessment), /\byou\b/i)
  }
  for (const pack of ['bank-pack', 'fidrec-pack']) {
    assert.match(readFileSync(`supabase/functions/_shared/facts/${pack}.ts`, 'utf8'), /srfAssessmentText\([^\n]*"complainant"\)/, pack)
  }
})

test('C-9: one action ticks or unticks every row of a statement and saves once', () => {
  const component = readFileSync('components/state-machine/facts/other-payments.tsx', 'utf8')
  assert.match(component, /Tick all/)
  assert.ok(component.includes("onChange(e.target.checked ? [...elsewhere, ...rows.map((p) => p.id)] : elsewhere)"))
})

test('option A: a pack checklist says "the Complainant", documents included', () => {
  const money = { amount: 900, currency: 'SGD', amountSgd: 900, account: null }
  const event = { value: 'yes', date: '2026-10-02', reference: null, channel: null }
  const doc = (documentType: string) => ({ sourceType: 'document', sourceRef: { documentId: 'd', documentType } })
  const facts = Object.fromEntries(
    ['total_loss', 'reported_to_bank', 'reported_to_police', 'phishing_channel', 'written_complaint_sent'].map((k) => [k, { label: 'confirmed', value: k === 'total_loss' ? money : k === 'phishing_channel' ? 'sms' : event }]),
  ) as any
  const findings = [{ factKey: 'total_loss', resolution: { kind: 'agreed' }, values: [{ value: money, sources: [doc('bank_statement')] }] }] as any
  const { shown, missing } = evidenceLists(facts, findings, { voice: 'complainant' })
  const text = [...shown, ...missing].join('\n')
  assert.doesNotMatch(text, /\b(you|your)\b/i, text)
  assert.match(text, /the bank statement \(uploaded\)/)
  assert.match([...evidenceLists(facts, findings).shown, ...evidenceLists(facts, findings).missing].join('\n'), /\bYou|\byour/)
})
