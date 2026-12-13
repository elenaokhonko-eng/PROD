// Elena, 1 Dec 2026: MAS's reply on 3-D Secure is not brought into the customer fault section for payments that were
// only attempted. Only authenticated payments decide whether it prints. Synthetic values
// only (the card-only fixture's three payments, with made-up results).

import assert from 'node:assert/strict'
import test from 'node:test'

import { ABS_MAS_REPLY_CLOSING_LINE, buildCustomerFaultDefinitions } from '../../supabase/functions/_shared/facts/rules/customer-fault-definitions.ts'
import { type CardAuthEvent, createFakeClauseProvider, type SectionResult } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { cardOnlyCase, syntheticCorpus } from '../fixtures/fidrec-update/index.ts'

const provider = createFakeClauseProvider(syntheticCorpus)
const REPLY = 'mas.reply.20250107.3ds'

/** One result for each of the three card payments, all by 3-D Secure with a one-time code. */
async function section(results: CardAuthEvent['authenticationResult'][]): Promise<SectionResult> {
  const data = structuredClone(cardOnlyCase.data)
  const paid = (data.facts.card_auth_events!.value as CardAuthEvent[]).filter((e) => e.transactionIndex !== null)
  assert.equal(paid.length, results.length)
  paid.forEach((e, i) => Object.assign(e, { authentication: 'three_ds_otp', authenticationResult: results[i] }))
  return buildCustomerFaultDefinitions({ ...data, provider })
}

const replyDates = (r: SectionResult) => r.lines.flatMap((l) => (l.kind === 'statement' && l.statement.statementKey === REPLY ? [l.statement.onDate] : []))

/** Everything of the reply's that the section carries: its statement, its flags, its cited clause. */
const ofTheReply = (r: SectionResult) => [
  ...replyDates(r).map(() => 'statement'),
  ...r.flags.filter((f) => JSON.stringify(f).includes('mas.reply.20250107')).map(() => 'flag'),
  ...r.citations.filter((c) => c.clauseKey.startsWith('mas.reply.20250107')).map(() => 'citation'),
  ...r.lines.filter((l) => l.kind === 'text' && l.text === ABS_MAS_REPLY_CLOSING_LINE).map(() => 'closing line'),
]

test('only attempted payments: nothing of MAS’s reply on 3-D Secure is brought in', async () => {
  const r = await section(['attempted', 'attempted', 'attempted'])
  assert.deepEqual(ofTheReply(r), [])
})

test('an authenticated payment brings it in (control)', async () => {
  const r = await section(['authenticated', 'authenticated', 'authenticated'])
  assert.notDeepEqual(replyDates(r), [])
})

test('one authenticated payment among attempted ones is enough', async () => {
  assert.equal(replyDates(await section(['attempted', 'attempted', 'authenticated'])).length, 1)
})
