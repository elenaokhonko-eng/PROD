// U-2 "Remedy sought" (B-3 to B-6) and U-3 the credit limit (B-7, B-8), approved by Elena on 1 Dec 2026 with the points
// under the table in the approvals document. Synthetic values only.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { assembleBankPack, bankPackFallback } from '../../supabase/functions/_shared/facts/bank-pack.ts'
import { assembleFidrecPack, fidrecPackFallback, fidrecRouteFromFacts } from '../../supabase/functions/_shared/facts/fidrec-pack.ts'
import {
  cardStatementLimit,
  creditLimitLine,
  REMEDY_SRF_LINE_ON,
  remedyLines,
  srfTermSentence,
} from '../../supabase/functions/_shared/facts/remedy.ts'
import { buildBankPackUpdate } from '../../supabase/functions/_shared/facts/update/bank-pack-update.ts'
import { createFakeClauseProvider } from '../../supabase/functions/_shared/facts/update/contract.ts'
import type { SnapshotFacts } from '../../supabase/functions/_shared/facts/validate-output.ts'
import { fidrecPackBody } from '../../lib/server/facts/fidrec-pack-order.ts'
import { syntheticCorpus } from '../fixtures/fidrec-update/index.ts'

const pay = (amount: number, instrument: string | null, extra: object = {}) =>
  ({ date: '2026-08-14', amount: { amount, currency: 'SGD', amountSgd: amount }, instrument, payee: 'SAMPLE PAYEE', last4: instrument === 'sg_card' ? '0001' : null, ...extra }) as never
const charge = (amount: number | null, currency = 'SGD') =>
  ({ date: '2026-09-01', kind: 'interest', amount: amount === null ? null : { amount, currency, amountSgd: amount } }) as never

test('B-3 and B-5: the total, and what left the bank account and the card', () => {
  const payments = [pay(1000, 'account_transfer'), pay(250, 'sg_card')]
  assert.deepEqual(remedyLines('complainant', payments, []), ['The Complainant seeks a full refund of all the disputed payments, totalling S$1,250: S$1,000 from the bank account and S$250 by card.'])
  assert.deepEqual(remedyLines('me', payments, []), ['I ask for a full refund of all the disputed payments, totalling S$1,250: S$1,000 from my bank account and S$250 by card.'])
})

test('money from an e-wallet or a source not known is "from other sources"; a source with nothing is left out', () => {
  assert.deepEqual(remedyLines('complainant', [pay(1000, 'account_transfer'), pay(250, 'sg_card'), pay(40, 'ewallet'), pay(10, null)], []),
    ['The Complainant seeks a full refund of all the disputed payments, totalling S$1,300: S$1,000 from the bank account, S$250 by card and S$50 from other sources.'])
  assert.deepEqual(remedyLines('me', [pay(250, 'sg_card')], []), ['I ask for a full refund of all the disputed payments, totalling S$250: S$250 by card.'])
})

test('B-4 and B-6: charges on top, with the total including them', () => {
  const lines = remedyLines('complainant', [pay(1000, 'account_transfer')], [charge(12.5), charge(7.5)])
  assert.equal(lines[1], 'The Complainant also seeks a refund of the finance charges and bank fees of S$20 charged on top: S$1,020 in all.')
  assert.equal(remedyLines('me', [pay(1000, 'account_transfer')], [charge(20)])[1], 'I also ask for a refund of the finance charges and bank fees of S$20 charged on top: S$1,020 in all.')
  assert.equal(remedyLines('me', [pay(1000, 'account_transfer')], [charge(null)]).length, 1, 'no amount, no sentence')
})

test('more than one currency: no total, and no charges total', () => {
  const foreign = pay(100, 'sg_card', { amount: { amount: 100, currency: 'USD', amountSgd: 135 } })
  assert.deepEqual(remedyLines('complainant', [pay(1000, 'account_transfer'), foreign], [charge(20)]), ['The Complainant seeks a full refund of all the disputed payments.'])
  assert.deepEqual(remedyLines('me', [], []), ['I ask for a full refund of all the disputed payments.'])
})

const SRF_TEXT = '“seemingly authorised transaction” in relation to any protected account, means any payment transaction which fulfils limbs (a) to (d)'

test('B-3a: the term and the paragraph number come from the clause; the line is off until the wording is settled', () => {
  assert.equal(srfTermSentence({ clause_ref: '2.1 "seemingly authorised transaction"', text_content: SRF_TEXT } as never),
    "The SRF Guidelines call payments of this kind 'seemingly authorised transactions' (paragraph 2.1).")
  assert.equal(srfTermSentence({ clause_ref: '2.4 "other words"', text_content: '“some other term” means' } as never),
    "The SRF Guidelines call payments of this kind 'some other terms' (paragraph 2.4).")
  assert.equal(srfTermSentence({ clause_ref: '2.1', text_content: 'No quoted term here.' } as never), null)
  assert.equal(REMEDY_SRF_LINE_ON, false)
})

const facts = {
  transactions: { value: [pay(1000, 'account_transfer'), pay(250, 'sg_card')], label: 'confirmed' },
  account_types: { value: ['savings_or_current', 'credit_card'], label: 'confirmed' },
} as unknown as SnapshotFacts
const update = { sections: [], citations: [], statements: [], flags: [], generatedOn: '2026-12-01' }
const fidrec = (switchOn: boolean, creditLimit: number | null = null) =>
  assembleFidrecPack({ prose: fidrecPackFallback(facts), source: 'fallback', facts, findings: [], evidenceIndex: [], route: fidrecRouteFromFacts(facts, '2026-12-01'), finalReplyUsed: false, update: switchOn ? update : null, creditLimit })

test('in both packs, with the switch on only', async () => {
  assert.match(fidrec(true).remedy_sought!.join(' '), /^The Complainant seeks a full refund/)
  assert.equal(fidrec(false).remedy_sought, undefined)
  const bankUpdate = await buildBankPackUpdate({ facts, documentTypes: [], provider: createFakeClauseProvider(syntheticCorpus), generatedOn: '2026-12-01' })
  const base = { prose: bankPackFallback(facts), source: 'fallback' as const, facts, findings: [] }
  assert.match(assembleBankPack({ ...base, update: bankUpdate }).remedy_sought!.join(' '), /^I ask for a full refund/)
  assert.equal(assembleBankPack({ ...base, update: null }).remedy_sought, undefined)
})

test('B-7 and B-8: over the limit, or not', () => {
  const cards = (amount: number) => [pay(amount, 'sg_card'), pay(500, 'account_transfer')]
  assert.equal(creditLimitLine(9000, cards(9500), ['credit_card']), 'The card statement shows a credit limit of S$9,000. The disputed card charges total S$9,500, which is more than the limit.')
  assert.equal(creditLimitLine(9000, cards(9000), ['credit_card']), 'The card statement shows a credit limit of S$9,000. The disputed card charges total S$9,000.')
})

test('no limit, or no certainty that the figures belong together: neither prints', () => {
  const cards = [pay(9500, 'sg_card')]
  assert.equal(creditLimitLine(null, cards, ['credit_card']), null)
  assert.equal(creditLimitLine(9000, [pay(10, 'account_transfer')], ['credit_card']), null, 'no card charges')
  assert.equal(creditLimitLine(9000, cards, ['credit_card', 'debit_card']), null, 'could be a debit card')
  assert.equal(creditLimitLine(9000, [...cards, pay(10, 'sg_card', { last4: '0002' })], ['credit_card']), null, 'two cards')
  assert.equal(creditLimitLine(9000, [pay(100, 'sg_card', { amount: { amount: 100, currency: 'USD', amountSgd: 135 } })], ['credit_card']), null, 'another currency')
})

test('the limit is taken from card statements only', () => {
  const doc = (evidenceType: string, creditLimit: number | null) => ({ evidenceType, creditLimit })
  assert.equal(cardStatementLimit([doc('CREDIT_CARD_STATEMENT_SHOWING_TRANSACTIONS', 9000), doc('BANK_ACCOUNT_STATEMENT_SHOWING_TRANSACTIONS', 5000)]), 9000)
  assert.equal(cardStatementLimit([doc('BANK_ACCOUNT_STATEMENT_SHOWING_TRANSACTIONS', 5000)]), null)
  assert.equal(cardStatementLimit([doc('CREDIT_CARD_STATEMENT_SHOWING_TRANSACTIONS', 9000), doc('CREDIT_CARD_STATEMENT_SHOWING_TRANSACTIONS', 8000)]), null)
  assert.match(readFileSync('supabase/functions/evidence_processed_v2/index.ts', 'utf8'), /statement_credit_limit/)
  assert.match(readFileSync('supabase/functions/run_fidrec_pack_v1/index.ts', 'utf8'), /cardStatementLimit\(/)
})

test('the printed FIDReC pack: "Remedy sought" second, the limit after the amount lost', async () => {
  const said: string[] = []
  const builder = {
    addHeading: async (t: string) => void said.push(`# ${t}`), addSubHeading: async (t: string) => void said.push(`## ${t}`),
    addParagraph: async (t: string) => void said.push(t), addBullet: async (t: string) => void said.push(`- ${t}`), addTable: async () => void said.push('[table]'),
  }
  const pack = fidrec(true, 200)
  assert.equal(pack.credit_limit_line, 'The card statement shows a credit limit of S$200. The disputed card charges total S$250, which is more than the limit.')
  await fidrecPackBody(builder as never, { ...pack, update_sections: [] } as never, 'Documents')
  const headings = said.filter((l) => l.startsWith('## '))
  assert.deepEqual(headings.slice(0, 2), ['## Executive summary', '## Remedy sought'])
  assert.ok(said.indexOf(pack.credit_limit_line!) > said.findIndex((l) => l.startsWith('Amount lost') || l.startsWith('No total')), said.join('\n'))
})

test('bank letter files and both screens show "Remedy sought" in the same place', () => {
  const bank = readFileSync('lib/server/facts/bank-pack-pdf.ts', 'utf8')
  assert.ok(bank.indexOf('"Remedy sought"') > bank.indexOf('"Executive summary"') && bank.indexOf('"Remedy sought"') < bank.indexOf('"Timeline"'))
  for (const path of ['components/state-machine/layer2/report-view.tsx', 'components/state-machine/layer3/fidrec-pack-view.tsx']) {
    const view = readFileSync(path, 'utf8')
    assert.ok(view.indexOf('Remedy sought') > view.indexOf('Executive summary'), path)
    assert.match(view, /remedy_sought/, path)
  }
})
