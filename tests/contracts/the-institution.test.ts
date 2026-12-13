// Elena, 30 Nov 2026, 14:51: the packs say "the institution", not "the bank", throughout; on screen "your bank" stays;
// the Bank dispute pack's letter speaks to the institution as "you". W-12 with it. Synthetic values only.

import assert from 'node:assert/strict'
import test from 'node:test'

import { assembleBankPack, BANK_PACK_CHECKS, bankPackFallback, bankPackSystem, bankPackTimeline } from '../../supabase/functions/_shared/facts/bank-pack.ts'
import { formatFactValue } from '../../supabase/functions/_shared/facts/display.ts'
import { evidenceLists, labelInPackVoice } from '../../supabase/functions/_shared/facts/free-sections.ts'
import { rulesInPackVoice, theInstitution } from '../../supabase/functions/_shared/facts/pack-voice.ts'
import { readFileSync } from 'node:fs'
import { validateOutput } from '../../supabase/functions/_shared/facts/validate-output.ts'

const BANK = /\b(?:the|your|a) bank(?:'s|’s)?\b(?!\s+(?:statement|account|transfer|card)s?\b)|Complainant[’']s bank\b/i
const strict = /\b(?:the|your) bank(?:'s|’s)?\b(?!\s+(?:statement|account|transfer|card)s?\b)|Complainant[’']s bank\b/i
const fact = (value: unknown) => ({ value, label: 'confirmed' })
const facts = {
  transactions: fact([{ date: '2026-08-14', amount: { amount: 100, currency: 'SGD', amountSgd: 100 }, instrument: 'account_transfer', payee: 'SAMPLE PAYEE' }]),
  institution_names: fact([{ name: 'Synthetic Bank', type: 'bank' }]),
  reported_to_bank: fact({ value: 'yes', date: '2026-08-14' }),
  bank_case_reference: fact('REF-1'),
  bank_reply: fact({ status: 'acknowledged', date: '2026-08-20' }),
  card_dispute_requested: fact({ value: 'yes' }),
  card_dispute_response: fact({ status: 'declined', date: '2026-08-21', reasonStated: 'the bank says "your bank" in its letter', outcome: null }),
  token_activation_method: fact('in_app'),
  credit_account_status: fact([{ statusText: 'Overdue with the bank', asOf: '2026-09-01', facility: null, bureau: null, source: 'institution_letter' }]),
} as never

test('GuideBuoy’s own words say "the institution"; quotations stay as written', () => {
  assert.equal(theInstitution("the bank's letter"), "the institution's letter")
  assert.equal(theInstitution('The bank raised a dispute'), 'The institution raised a dispute')
  assert.equal(theInstitution("The Complainant’s bank is the point of contact"), 'The institution is the point of contact')
  assert.equal(theInstitution('He wrote "I called the bank" to the bank'), 'He wrote "I called the bank" to the institution')
  assert.equal(theInstitution('“Overdue with the bank”, as at 1 Sep 2026, the bank’s letter'), '“Overdue with the bank”, as at 1 Sep 2026, the institution’s letter')
})

test('compound names, other banks and names with a capital stay', () => {
  for (const text of ['the bank statement shows it', 'the bank account', 'the central bank and regulator', 'banks and mobile operators', 'the Bank of Example', 'a bank or payment provider']) {
    assert.equal(theInstitution(text), text)
  }
})

test('the packs’ evidence lines and document names say "the institution"', () => {
  const lists = evidenceLists(facts, [], { voice: 'complainant' })
  const lines = [...lists.shown, ...lists.missing, ...lists.differs]
  assert.ok(lines.length > 0)
  for (const line of lines) assert.doesNotMatch(line.replace('the bank says "your bank" in its letter', '').replace(/[“"][^”"]*[”"]/g, ''), strict, line)
  assert.ok(lines.some((l) => l.includes("the institution's letter")), 'W-12')
  assert.equal(labelInPackVoice('your call log with the bank (uploaded)'), 'the call log with the institution (uploaded)')
  assert.equal(labelInPackVoice("the bank's login, device and IP records (uploaded)"), "the institution's login, device and IP records (uploaded)")
})

test('words a letter gave are copied, not reworded', () => {
  const lists = evidenceLists(facts, [], { voice: 'complainant' })
  const line = [...lists.shown, ...lists.missing].find((l) => l.includes('in its letter'))!
  assert.ok(line.includes('the bank says "your bank" in its letter'), line)
})

test('the screens keep "your bank"', () => {
  const screen = evidenceLists(facts, [], { voice: 'you' })
  assert.ok([...screen.shown, ...screen.missing].some((l) => /\byour bank\b/i.test(l)))
  assert.equal(formatFactValue('token_activation_method' as never, 'in_app'), "In the bank's app")
})

test('the rules text in pack voice names no "bank" of this case', () => {
  const source = readFileSync('supabase/functions/_shared/facts/rules/srf.ts', 'utf8')
  const texts = [...source.matchAll(/text: "((?:[^"\\]|\\.)*)"/g)].map((m) => m[1])
  assert.ok(texts.length > 5)
  for (const text of texts) assert.doesNotMatch(rulesInPackVoice(text), strict, text)
})

test('the bank letter speaks to the institution as "you"', () => {
  const fallback = bankPackFallback(facts)
  assert.equal(fallback.requested_resolution, 'I ask you to review the disputed payments and restore my funds, to give me the findings of your investigation, and to confirm which alerts, checks or holds applied to these payments.')
  assert.doesNotMatch(fallback.executive_summary, BANK)
  assert.match(fallback.executive_summary, /When I told you:/)
  const timeline = bankPackTimeline(facts).map((i) => i.event)
  assert.ok(timeline.includes('I reported the scam to you'), timeline.join(' | '))
  assert.ok(timeline.includes('You acknowledged my report.'), timeline.join(' | '))
  assert.match(bankPackSystem(null), /address the institution as "you"; never write "the bank"/)
})

test('the assembled bank pack: no "the bank" in its own words', () => {
  const pack = assembleBankPack({ prose: bankPackFallback(facts), source: 'fallback', facts, findings: [], update: null })
  // The screen's own list says "your bank" (Elena, 1 Dec 2026); it is never printed.
  const own = JSON.stringify({ ...pack, screen_checklist: undefined }).replace(/the bank says .{0,6}your bank.{0,6} in its letter/g, '').replace(/\\"[^"]*?\\"|[“][^”]*[”]/g, '')
  assert.doesNotMatch(own, strict, own)
})

test('the letter’s "you" is still checked as the institution: no report or reply it was not told of', () => {
  const never = { ...(facts as Record<string, unknown>), reported_to_bank: fact({ value: 'no' }) } as never
  for (const claim of ['I reported the scam to you.', 'I called you on the same day.', 'You rejected my claim.', 'Your final reply was a refusal.']) {
    const failures = validateOutput({ executive_summary: claim }, never, { ...BANK_PACK_CHECKS, userFacing: undefined })
    assert.ok(failures.some((f) => f.check === 'contradiction'), `${claim}: ${JSON.stringify(failures)}`)
  }
  const plain = validateOutput({ executive_summary: 'I ask you to review the disputed payments.' }, never, { ...BANK_PACK_CHECKS, userFacing: undefined })
  assert.deepEqual(plain.filter((f) => f.check === 'contradiction'), [])
})
