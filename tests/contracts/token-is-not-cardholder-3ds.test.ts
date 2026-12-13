// U-6 (requirements section 15, Elena, 30 Nov 2026): "she did not authenticate 3DS. she authenticated the token. these are
// two different things". A payment approved with a digital token on a device the person says is not theirs is not
// treated as 3-D Secure approved by the cardholder: nothing written about 3-D Secure approvals prints because of it.
// Synthetic cases only (the card-only fixture: three token-approved Visa payments). The card scheme comparison's own
// check is in card-dispute-checks.test.ts.

import assert from 'node:assert/strict'
import test from 'node:test'

import { buildAccountAccessSequence } from '../../supabase/functions/_shared/facts/rules/account-access-sequence.ts'
import { buildCustomerFaultDefinitions } from '../../supabase/functions/_shared/facts/rules/customer-fault-definitions.ts'
import { createFakeClauseProvider, type SectionBuilder, type SectionResult } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { cardOnlyCase } from '../fixtures/fidrec-update/index.ts'
import { H, lane4Corpus, statement } from './sequence-fault-corpus.ts'

const THREE_DS = /^(visa\.3ds\.|mc\.authenticated|mas\.reply\.20250107\.3ds)/
const provider = createFakeClauseProvider(lane4Corpus([statement('visa.3ds.authenticated', 'scheme', [['visa.core_rules/11.8.5', H.visa]])]))

/** The card-only case with the person's answer about the device the token was set up on. */
function answered(answer: 'mine' | 'not_mine' | 'not_sure') {
  const facts = structuredClone(cardOnlyCase.data.facts) as any
  for (const device of facts.device_recognition.value) device.answer = answer
  return { ...cardOnlyCase.data, facts, provider }
}

// The 3-D Secure statements each section asked for, printed or held back as unreviewed.
async function threeDsStatements(builder: SectionBuilder, answer: 'mine' | 'not_mine' | 'not_sure'): Promise<string[]> {
  const result: SectionResult = await builder(answered(answer))
  const asked = [
    ...result.lines.flatMap((l) => (l.kind === 'statement' ? [l.statement.statementKey] : [])),
    ...result.flags.map((f: any) => String(f.statementKey ?? '')),
  ]
  return [...new Set(asked.filter((key) => THREE_DS.test(key)))]
}

const sections: Array<[string, SectionBuilder]> = [
  ['the sequence', buildAccountAccessSequence],
  ['the customer fault definitions', buildCustomerFaultDefinitions],
]

for (const [name, builder] of sections) {
  test(`${name}: a token on a device that is not theirs brings in nothing about 3-D Secure approval`, async () => {
    assert.notDeepEqual(await threeDsStatements(builder, 'mine'), [], 'control: their own device')
    assert.deepEqual(await threeDsStatements(builder, 'not_mine'), [])
  })

  test(`${name}: "not sure" is not taken as "not mine"`, async () => {
    assert.deepEqual(await threeDsStatements(builder, 'not_sure'), await threeDsStatements(builder, 'mine'))
  })
}
