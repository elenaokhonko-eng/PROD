// U-6, B-13 to B-15 (approved by Elena, 1 Dec 2026): a token approval is described as "approved with the digital token",
// never as 3-D Secure authentication. The count takes authenticated payments only and names the device by its label, or
// by its number where the record gives none. Synthetic values only.

import assert from 'node:assert/strict'
import test from 'node:test'

import { buildAccountAccessSequence } from '../../supabase/functions/_shared/facts/rules/account-access-sequence.ts'
import { buildCardDisputeComparison } from '../../supabase/functions/_shared/facts/rules/card-dispute-checks.ts'
import { createCustomerConductBuilder } from '../../supabase/functions/_shared/facts/rules/customer-conduct.ts'
import { type AccessEvent, type CardAuthEvent, createFakeClauseProvider, type SectionBuilder } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { printedText, renderUpdateSections } from '../../supabase/functions/_shared/facts/update/render.ts'
import { cardOnlyCase, type CaseSectionData, syntheticCorpus } from '../fixtures/fidrec-update/index.ts'
import { lane4Corpus } from './sequence-fault-corpus.ts'

const provider = createFakeClauseProvider(lane4Corpus())
const OLD = /3-D Secure with the digital token|authenticated through 3-D Secure|3-D Secure approved with a digital token/
const text = async (builder: SectionBuilder, data: CaseSectionData) =>
  printedText(renderUpdateSections([await builder({ ...data, provider })]))

const change = (patch: (e: CardAuthEvent, i: number) => Partial<CardAuthEvent>, access?: (a: AccessEvent) => Partial<AccessEvent>) => {
  const data = structuredClone(cardOnlyCase.data)
  ;(data.facts.card_auth_events!.value as CardAuthEvent[]).filter((e) => e.transactionIndex !== null).forEach((e, i) => Object.assign(e, patch(e, i)))
  if (access) for (const a of data.facts.access_events!.value as AccessEvent[]) Object.assign(a, access(a))
  return data
}
const all = [buildAccountAccessSequence, createCustomerConductBuilder({}), buildCardDisputeComparison]

test('nowhere is a token approval described as 3-D Secure', async () => {
  for (const builder of all) {
    for (const answer of ['not_mine', 'mine'] as const) {
      const data = structuredClone(cardOnlyCase.data)
      for (const d of data.facts.device_recognition!.value!) Object.assign(d, { answer })
      const lines = await text(builder, data)
      for (const line of lines) {
        if (/Placeholder|Applicable Standard|The institution's letter states/.test(line)) continue
        assert.doesNotMatch(line.replace(/Factual Record: /, ''), OLD, line)
      }
    }
  }
})

test('B-13: the sequence and the conduct say "approved with the digital token"', async () => {
  const sequence = (await text(buildAccountAccessSequence, cardOnlyCase.data)).join('\n')
  assert.match(sequence, /00:15 on 13 September 2025, approved with the digital token\./)
  const conduct = (await text(createCustomerConductBuilder({}), cardOnlyCase.data)).join('\n')
  assert.match(conduct, /The record shows 3 card payments approved with the digital token on the device labelled 'Phone model EX-300'\./)
})

const COUNTED = (n: number, on: string) =>
  `On the records provided, ${n} of these payments ${n === 1 ? 'was' : 'were'} approved with the digital token activated at 20:10 on 12 September 2025 on ${on}.`

test('B-14: authenticated payments only, and the device by its label', async () => {
  const data = change((_e, i) => ({ authenticationResult: i === 2 ? 'attempted' : 'authenticated' }))
  const lines = (await text(buildAccountAccessSequence, data)).join('\n')
  assert.ok(lines.includes(COUNTED(2, "the device labelled 'Phone model EX-300'")), lines)
})

test('B-14: where the record gives no label, the device by its number', async () => {
  const data = change(() => ({ deviceLabel: null, walletDeviceLabel: null }), () => ({ deviceLabel: null }))
  for (const e of data.facts.card_auth_events!.value as CardAuthEvent[]) Object.assign(e, { deviceLabel: null, walletDeviceLabel: null })
  const lines = (await text(buildAccountAccessSequence, data)).join('\n')
  assert.match(lines, /approved with the digital token activated at 20:10 on 12 September 2025 on Device \d+\./)
})

test('B-15: the card scheme record and comparison', async () => {
  const lines = (await text(buildCardDisputeComparison, cardOnlyCase.data)).join('\n')
  assert.match(lines, /Authentication: approved with a digital token; Authentication result: authenticated/)
  assert.match(lines, /The record shows the payment approved with a digital token, result 'authenticated'\./)
})

test('where the device is stated not to be theirs, the comparison line says so', async () => {
  const lines = (await text(buildCardDisputeComparison, cardOnlyCase.data)).filter((l) => /approved with a digital token, result 'authenticated'/.test(l))
  assert.ok(lines.length > 0)
  for (const line of lines) assert.match(line, /device labelled 'Phone model EX-300' is not theirs/, line)
})

test('an attempted or failed token payment is never called approved', async () => {
  for (const authenticationResult of ['attempted', 'failed'] as const) {
    const data = change(() => ({ authenticationResult }))
    const rows = (await text(buildCardDisputeComparison, data)).filter((l) => l.includes('Authentication result:'))
    for (const row of rows) assert.match(row, /Authentication: digital token;/, row)
    const sequence = (await text(buildAccountAccessSequence, data)).join('\n')
    assert.doesNotMatch(sequence, /approved with the digital token/, `${authenticationResult}: ${sequence}`)
  }
})
