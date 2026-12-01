// Part 4 of the approvals document, A-1 to A-18 (approved by Elena, 1 Dec 2026, 00:24): the checklist lines of a pack
// speak of "the Complainant" and "the institution"; the screens keep "you" and "your bank". Synthetic values only.

import assert from 'node:assert/strict'
import test from 'node:test'

import { assembleBankPack, bankPackFallback } from '../../supabase/functions/_shared/facts/bank-pack.ts'
import { policeReplyChecklistItem } from '../../supabase/functions/_shared/facts/fidrec-pack.ts'
import { evidenceLists } from '../../supabase/functions/_shared/facts/free-sections.ts'
import { buildBankPackUpdate } from '../../supabase/functions/_shared/facts/update/bank-pack-update.ts'
import { createFakeClauseProvider } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { syntheticCorpus } from '../fixtures/fidrec-update/index.ts'

const fact = (value: unknown) => ({ value, label: 'confirmed' })
const money = { amount: 100, currency: 'SGD', amountSgd: 100 }
const yes = { value: 'yes', date: '2026-08-14' }

// [A-number, fact, a made-up value, the screen's label, the pack's label as approved]
const LABELS: Array<[string, string, unknown, string, string]> = [
  ['A-1', 'access_events', [{ timestamp: '2026-08-14T10:00:00+08:00', kind: 'login' }], "Your bank's record of logins, devices and alerts", "The institution's record of logins, devices and alerts"],
  ['A-2', 'card_auth_events', [{ timestamp: '2026-08-14T10:00:00+08:00', authentication: 'pin' }], "Your bank's record of how the card payments were approved", "The institution's record of how the card payments were approved"],
  ['A-3', 'device_recognition', [{ deviceRef: 'dev-ex', deviceLabel: null, firstSeenAt: null, answer: 'not_mine' }], 'Which devices in the records are yours', "Which devices in the records are the Complainant's"],
  ['A-4', 'access_record_requested', yes, 'Whether you asked your bank for its records of logins and devices', 'Whether the Complainant asked the institution for its records of logins and devices'],
  ['A-5', 'card_dispute_requested', yes, 'Whether you asked your bank to dispute the card payments', 'Whether the Complainant asked the institution to dispute the card payments'],
  ['A-6', 'card_dispute_response', { status: 'declined', date: '2026-08-21', reasonStated: null, outcome: null }, 'What your bank did about disputing the card payments', 'What the institution did about disputing the card payments'],
  ['A-7', 'institution_fault_label', { label: 'negligent', conduct: null }, 'The word your bank used to describe your actions', "The word the institution used to describe the Complainant's actions"],
  ['A-8', 'balance_before_first_disputed_payment', money, 'Your balance before the first payment you dispute', "The Complainant's balance before the first disputed payment"],
  ['A-9', 'transaction_alert_threshold', { amount: money, setBy: 'account_holder' }, 'The amount above which your bank sends a payment alert', 'The amount above which the institution sends a payment alert'],
  ['A-10', 'disputed_amount_payment_requests', [{ date: '2026-09-01', amount: money, source: 'reminder' }], "Your bank's requests to pay the disputed amount", "The institution's requests to pay the disputed amount"],
  ['A-11', 'fidrec_dispute_dates', { startedOn: '2026-10-01', institutionToldOn: null, completedOrClosedOn: null }, 'Dates of your dispute with FIDReC', "Dates of the Complainant's dispute with FIDReC"],
  ['A-12', 'credit_account_status', [{ statusText: 'Overdue', asOf: null, facility: null, bureau: null, source: 'institution_letter' }], "Your card account's status in a credit bureau report or your bank's letter", "The card account's status in a credit bureau report or the institution's letter"],
]

const linesFor = (key: string, value: unknown, voice: 'you' | 'complainant') => {
  const lists = evidenceLists({ [key]: fact(value) } as never, [], { voice })
  return [...lists.shown, ...lists.missing].join('\n')
}

test('A-1 to A-12: the pack’s labels as approved; the screen keeps its own', () => {
  for (const [id, key, value, screen, pack] of LABELS) {
    const printed = linesFor(key, value, 'complainant')
    assert.ok(printed.startsWith(`${pack}:`), `${id}: ${printed}`)
    const onScreen = linesFor(key, value, 'you')
    assert.ok(onScreen.startsWith(`${screen}:`), `${id} screen: ${onScreen}`)
  }
})

test('A-13 and A-14: the examples say the Complainant can ask', () => {
  const logins = linesFor('access_events', LABELS[0][2], 'complainant')
  assert.ok(logins.includes("the institution's own record of logins, devices and alerts for the dates of the payments; the Complainant can ask the institution for it in writing"), logins)
  const cards = linesFor('card_auth_events', LABELS[1][2], 'complainant')
  assert.ok(cards.includes("the institution's record of how each card payment was authenticated, including the device or token that approved it; the Complainant can ask the institution for it in writing"), cards)
  assert.ok(linesFor('access_events', LABELS[0][2], 'you').includes('you can ask the institution for it in writing'))
})

test('A-15: the police reply suggestion in a pack', () => {
  assert.deepEqual(policeReplyChecklistItem([], false), {
    label: "The police's reply on the outcome of the investigation: if the police have replied to the Complainant by email or letter about the investigation, a copy can be added. This is optional.",
    present: false,
    optional: true,
  })
})

test('A-16 and A-17: who set the alert amount, and the Complainant’s own statement', () => {
  const threshold = linesFor('transaction_alert_threshold', { amount: money, setBy: 'account_holder' }, 'complainant')
  assert.ok(threshold.includes('(set by the Complainant)'), threshold)
  const reports = [{ date: '2026-09-01', bureau: null, source: 'complainant_statement' }]
  const report = linesFor('credit_bureau_reports', reports, 'complainant')
  assert.ok(report.includes("(the Complainant's own statement)"), report)
  assert.ok(linesFor('credit_bureau_reports', reports, 'you').includes('(your own statement)'))
})

const SUGGESTION = "If the institution reported the disputed amount to a credit bureau, a copy of the Complainant's credit bureau report can show it. This is optional."
const facts = (accounts: string[]) => ({
  transactions: fact([{ date: '2026-08-14', amount: money, instrument: 'sg_card', payee: 'SAMPLE PAYEE' }]),
  account_types: fact(accounts),
}) as never
const pack = (accounts: string[], update: Awaited<ReturnType<typeof buildBankPackUpdate>> | null) =>
  assembleBankPack({ prose: bankPackFallback(facts(accounts)), source: 'fallback', facts: facts(accounts), findings: [], update })
const bankPack = async (accounts: string[], documentTypes: string[]) =>
  pack(accounts, await buildBankPackUpdate({ facts: facts(accounts), documentTypes, provider: createFakeClauseProvider(syntheticCorpus), generatedOn: '2026-12-01' }))
const suggested = (report: { evidence_checklist: Array<{ label: string; present: boolean }> }) => report.evidence_checklist.filter((i) => i.label === SUGGESTION)

test('A-18: the credit bureau suggestion shows in a credit card case, where no report was provided', async () => {
  assert.deepEqual(suggested(await bankPack(['credit_card'], [])), [{ label: SUGGESTION, present: false, optional: true }])
  assert.equal(suggested(await bankPack(['savings_or_current', 'debit_card'], [])).length, 0, 'credit card cases only')
  assert.equal(suggested(await bankPack(['credit_card'], ['CREDIT_BUREAU_REPORT'])).length, 0, 'one is already there')
})

test('A-18: with the switch off the pack is as before', () => {
  assert.equal(suggested(pack(['credit_card'], null)).length, 0)
})
