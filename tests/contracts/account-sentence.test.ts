import assert from 'node:assert/strict'
import test from 'node:test'
import {
  assembleBankPack,
  assembleFidrecPack,
  bankPackFallback,
  bankPackSystem,
  buildBankPackInput,
  buildFidrecPackInput,
  fidrecPackFallback,
  fidrecPackSystem,
  moneyTakenFrom,
} from '../../lib/facts'

// Requirements 12.17 O-6 and 12.46: "The money was taken from [account]." in plain words, written by the server. The
// account choice was pasted into the opening sentence as a menu label. Synthetic values only.

const confirmed = (value: unknown) => ({ value, label: 'confirmed' as const })
const facts = (types: string[]) => ({ account_types: confirmed(types), institution_names: confirmed([{ name: 'Sample Bank', type: 'bank' }]) }) as any
const prose = { title: 'T', executive_summary: 'I was deceived by a made-up message.\n\nI reported it.', requested_resolution: 'R' }

test('the approved words for each account, in each voice', () => {
  const all = facts(['savings_or_current', 'credit_card', 'debit_card', 'ewallet'])
  assert.equal(moneyTakenFrom(all, 'me'), 'The money was taken from my bank account, my credit card, my debit card and my e-wallet or payment app.')
  assert.equal(moneyTakenFrom(facts(['savings_or_current']), 'complainant'), "The money was taken from the Complainant's bank account.")
})

test('no sentence where a choice has no approved words, or the person is not sure', () => {
  assert.equal(moneyTakenFrom(facts(['savings_or_current', 'something_new']), 'complainant'), null)
  assert.equal(moneyTakenFrom({ account_types: { value: null, label: 'not_sure' } } as any, 'me'), null)
  assert.equal(moneyTakenFrom({} as any, 'me'), null)
})

test('the bank pack states it once, after the first paragraph', () => {
  const report = assembleBankPack({ prose, source: 'model', facts: facts(['savings_or_current']), findings: [] })
  assert.equal(report.executive_summary, 'I was deceived by a made-up message. The money was taken from my bank account.\n\nI reported it.')
})

test('the FIDReC pack states it in the other form', () => {
  const report = assembleFidrecPack({
    prose: { ...prose, executive_summary: 'The Complainant disputes made-up payments.', claimant_position: 'P', institution_position: 'I', arguments_for_claimant: [], arguments_for_institution: [], institution_duties: [] },
    source: 'model', facts: facts(['credit_card']), findings: [], evidenceIndex: [], route: { status: 'open' } as any, finalReplyUsed: false,
  })
  assert.equal(report.executive_summary, "The Complainant disputes made-up payments. The money was taken from the Complainant's credit card.")
})

test('the model is not given the menu label and is told not to name the account', () => {
  for (const input of [
    buildBankPackInput({ facts: facts(['ewallet']), findings: [], storyText: null }),
    buildFidrecPackInput({ facts: facts(['ewallet']), findings: [], storyText: null, finalReplyText: null, evidenceIndex: [] }),
  ] as any[]) {
    assert.equal(input.confirmed_facts.account_types, undefined)
    assert.equal(input.account_sentence_added, true)
  }
  const kept = buildFidrecPackInput({ facts: facts(['something_new']), findings: [], storyText: null, finalReplyText: null, evidenceIndex: [] }) as any
  assert.ok(kept.confirmed_facts.account_types)
  assert.equal(kept.account_sentence_added, false)
  for (const system of [bankPackSystem(null), fidrecPackSystem(null)]) assert.match(system, /account_sentence_added/)
})

test('the fixed-wording version uses the sentence, not a list line with the label', () => {
  for (const [pack, wanted] of [
    [assembleBankPack({ prose: bankPackFallback(facts(['savings_or_current'])), source: 'fallback', facts: facts(['savings_or_current']), findings: [] }), 'The money was taken from my bank account.'],
    [assembleFidrecPack({ prose: fidrecPackFallback(facts(['savings_or_current'])), source: 'fallback', facts: facts(['savings_or_current']), findings: [], evidenceIndex: [], route: { status: 'open' } as any, finalReplyUsed: false }), "The money was taken from the Complainant's bank account."],
  ] as const) {
    assert.ok(pack.executive_summary.includes(wanted), pack.executive_summary)
    assert.doesNotMatch(pack.executive_summary, /Bank account|Accounts or cards/)
  }
})
