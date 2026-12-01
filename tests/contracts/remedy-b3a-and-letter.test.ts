// Elena, 1 Dec 2026: B-3a in the singular, from the verified SRF clause, quoted as it is; and the bank letter keeps its
// approved request for the findings, after the refund sentence ("a pack is never reduced"). Synthetic values only.

import assert from 'node:assert/strict'
import test from 'node:test'

import { assembleBankPack, bankPackFallback } from '../../supabase/functions/_shared/facts/bank-pack.ts'
import { assembleFidrecPack, fidrecPackFallback, fidrecRouteFromFacts } from '../../supabase/functions/_shared/facts/fidrec-pack.ts'
import { BANK_FINDINGS_SENTENCE, BANK_REQUEST_SENTENCE, srfTermSentence } from '../../supabase/functions/_shared/facts/remedy.ts'
import { buildFidrecUpdate } from '../../supabase/functions/_shared/facts/update/assemble.ts'
import { buildBankPackUpdate } from '../../supabase/functions/_shared/facts/update/bank-pack-update.ts'
import { createFakeClauseProvider, type FakeCorpus } from '../../supabase/functions/_shared/facts/update/contract.ts'
import type { SnapshotFacts } from '../../supabase/functions/_shared/facts/validate-output.ts'
import { accountSrfCase, cardOnlyCase, type FidrecUpdateCase } from '../fixtures/fidrec-update/index.ts'
import { corpus, evidenceIndex, GENERATED_ON, snapshotFacts } from './fidrec-pack-update-cases.ts'

const SENTENCE = "The SRF Guidelines call a payment of this kind a 'seemingly authorised transaction' (paragraph 2.1)."
const KEY = 'mas.srf/2.1(seemingly-authorised-transaction)'
const TEXT = '“seemingly authorised transaction” in relation to any protected account, means any payment transaction which fulfils limbs (a) to (d)'

test('B-3a: the clause’s own term, singular and unaltered, with its paragraph number', () => {
  assert.equal(srfTermSentence({ clause_ref: '2.1 "seemingly authorised transaction"', text_content: TEXT } as never), SENTENCE)
  assert.equal(srfTermSentence({ clause_ref: '2.4', text_content: '“some other term” means' } as never),
    "The SRF Guidelines call a payment of this kind a 'some other term' (paragraph 2.4).")
  assert.equal(srfTermSentence({ clause_ref: '2.1', text_content: 'No quoted term.' } as never), null)
})

const withTerm = (): FakeCorpus => {
  const copy = structuredClone(corpus)
  const srf = copy.versions.find((v) => v.document_key === 'mas.srf')!
  srf.clauses.push({ clause_id: 'cl-srf-term', clause_key: KEY, clause_ref: '2.1 "seemingly authorised transaction"', text_content: TEXT, text_sha256: 'c'.repeat(64) })
  return copy
}
const build = async (c: FidrecUpdateCase) => {
  const facts = snapshotFacts(c)
  const built = await buildFidrecUpdate({ facts, evidenceIndex: evidenceIndex(c), institutionCode: c.data.institution?.code ?? null, ipLocations: c.data.ipLocations, provider: createFakeClauseProvider(withTerm()), generatedOn: GENERATED_ON, firstClauseNumber: 1 })
  const pack = assembleFidrecPack({ prose: fidrecPackFallback(facts), source: 'fallback', facts, findings: [], evidenceIndex: [], route: fidrecRouteFromFacts(facts, GENERATED_ON), finalReplyUsed: false, update: built.rendered })
  return { rendered: built.rendered, pack }
}

test('B-3a prints where the SRF applies, with the switch on, and its clause is pinned', async () => {
  const { rendered, pack } = await build(accountSrfCase)
  assert.ok(pack.remedy_sought!.includes(SENTENCE), pack.remedy_sought!.join(' | '))
  const pinned = rendered.citations.filter((c) => c.clauseKey === KEY)
  assert.equal(pinned.length, 1)
  assert.equal(pinned[0].id, `R${rendered.citations.length}`)
})

test('not where the SRF does not apply', async () => {
  const { rendered, pack } = await build(cardOnlyCase)
  assert.ok(!pack.remedy_sought!.some((line) => line.startsWith('The SRF Guidelines call')))
  assert.ok(!rendered.citations.some((c) => c.clauseKey === KEY))
})

const EXISTING = 'I ask you to review the disputed payments and restore my funds, to give me the findings of your investigation, and to confirm which alerts, checks or holds applied to these payments.'

// The shorter line, approved by Elena on 1 Dec 2026, so the letter does not ask for the money twice. Without "Remedy
// sought" the letter's request is the full sentence, as before.
test('the bank letter asks for the findings after the refund sentence, without asking for the money twice', async () => {
  assert.equal(BANK_FINDINGS_SENTENCE, 'I also ask you to give me the findings of your investigation, and to confirm which alerts, checks or holds applied to these payments.')
  assert.equal(BANK_REQUEST_SENTENCE, EXISTING)
  const facts = { transactions: { value: [{ date: '2026-08-14', amount: { amount: 100, currency: 'SGD', amountSgd: 100 }, instrument: 'account_transfer', payee: 'SAMPLE' }], label: 'confirmed' } } as unknown as SnapshotFacts
  assert.equal(bankPackFallback(facts).requested_resolution, EXISTING)
  const update = await buildBankPackUpdate({ facts, documentTypes: [], provider: createFakeClauseProvider(corpus), generatedOn: '2026-12-01' })
  const report = assembleBankPack({ prose: bankPackFallback(facts), source: 'fallback', facts, findings: [], update })
  assert.deepEqual(report.remedy_sought, ['I ask for a full refund of all the disputed payments, totalling S$100: S$100 from my bank account.', BANK_FINDINGS_SENTENCE])
})
