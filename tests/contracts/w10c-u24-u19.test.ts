// W-10c, U-24 and switching U-19 on (Elena, 1 Dec 2026). Synthetic values only.

import assert from 'node:assert/strict'
import test from 'node:test'

import { institutionsIn, institutionsMentioned, issuerInHeading, normaliseInstitution } from '../../supabase/functions/_shared/facts/institutions.ts'
import { buildAccountAccessSequence, schemeStatementKeys } from '../../supabase/functions/_shared/facts/rules/account-access-sequence.ts'
import { buildCardDisputeComparison, CARD_DISPUTE_CLAUSE_KEYS } from '../../supabase/functions/_shared/facts/rules/card-dispute-checks.ts'
import { JUNE_2022_LINE_ON, RELEASE_MEASURE_LINES_ON } from '../../supabase/functions/_shared/facts/rules/industry-practice-checks.ts'
import { noticeClassOf } from '../../supabase/functions/_shared/facts/rules/mas-notice-checks.ts'
import { type CardAuthEvent, createFakeClauseProvider } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { printedText, renderUpdateSections } from '../../supabase/functions/_shared/facts/update/render.ts'
import { readInstitutions } from '../../scripts/standards/seeds.ts'
import { cardOnlyCase, syntheticCorpus } from '../fixtures/fidrec-update/index.ts'
import { lane4Corpus } from './sequence-fault-corpus.ts'

const events = (patch: Partial<CardAuthEvent>) => {
  const data = structuredClone(cardOnlyCase.data)
  for (const e of data.facts.card_auth_events!.value as CardAuthEvent[]) if (e.transactionIndex !== null) Object.assign(e, patch)
  return data
}

test('W-10c: the sequence marks a failed authentication as failed, never as authenticated', async () => {
  for (const [authentication, method] of [['three_ds_otp', 'one-time code'], ['three_ds_digital_token', 'digital token'], ['pin', 'PIN']] as const) {
    const data = events({ authentication, authenticationResult: 'failed' })
    const r = await buildAccountAccessSequence({ ...data, provider: createFakeClauseProvider(syntheticCorpus) })
    const said = printedText(renderUpdateSections([r])).filter((l) => /record shows \d+ card payment/.test(l)).join('\n')
    assert.ok(said.includes(`The record shows 3 card payments totalling S$7,550 between 20:48 on 12 September 2025 and 00:15 on 13 September 2025. It marks the ${method} authentication as failed.`), said)
    assert.doesNotMatch(said, /authenticated by|approved with/)
  }
})

test('W-10c: every card scheme line for a failed payment takes the sentence', async () => {
  const mc = CARD_DISPUTE_CLAUSE_KEYS.mastercard
  for (const scheme of ['visa', 'mastercard'] as const) {
    for (const c of [{ entryMode: 'ecommerce', authentication: 'three_ds_otp' }, { entryMode: 'ecommerce', authentication: 'three_ds_digital_token' }, { entryMode: 'chip', authentication: 'pin' }, { entryMode: 'ecommerce', authentication: 'pin' }] as const) {
      const data = events({ cardScheme: scheme, authenticationResult: 'failed', ...c })
      const r = await buildCardDisputeComparison({ ...data, provider: createFakeClauseProvider(lane4Corpus()) })
      for (const line of r.lines) {
        if (line.kind !== 'comparison') continue
        const where = `${scheme} ${c.entryMode} ${c.authentication}: ${line.comparison.record}`
        assert.doesNotMatch(line.comparison.record, /authenticated by|approved with|3-D Secure approved|result 'failed'/, where)
        if (line.comparison.clauseKey === mc.ineligible && c.authentication === 'pin') assert.notEqual(line.comparison.outcome, 'differs', where)
      }
    }
  }
})

test('an attempted or failed PIN payment brings in no PIN statement', () => {
  for (const authenticationResult of ['attempted', 'failed'] as const) {
    const paid = (events({ authentication: 'pin', entryMode: 'chip', authenticationResult }).facts.card_auth_events!.value as CardAuthEvent[]).filter((e) => e.transactionIndex !== null)
    assert.ok(!schemeStatementKeys('mastercard', paid).includes('mc.pin'), authenticationResult)
  }
  const verified = (events({ authentication: 'pin', entryMode: 'chip', authenticationResult: 'authenticated' }).facts.card_auth_events!.value as CardAuthEvent[]).filter((e) => e.transactionIndex !== null)
  assert.ok(schemeStatementKeys('mastercard', verified).includes('mc.pin'))
})

const DBS = { name: 'DBS/POSB', type: 'bank' }

test('U-24: DBS PayLah! is DBS, a bank, however it is written', () => {
  for (const written of ['DBS PayLah!', 'PayLah!', 'PayLah', 'Pay Lah']) assert.deepEqual(normaliseInstitution(written), DBS, written)
  assert.deepEqual(institutionsIn('DBS PayLah! and DBS'), [DBS])
  assert.deepEqual(institutionsMentioned('The transfer left my DBS PayLah! wallet.'), [DBS])
  assert.deepEqual(issuerInHeading('DBS PayLah! transaction history 12 Aug 2026')?.institution, DBS)
  assert.equal(noticeClassOf({ ...normaliseInstitution('PayLah!')!, code: 'dbs' } as never), 'bank')
})

test('U-24: the institutions list has no separate PayLah! entry; its names belong to DBS', () => {
  const list = readInstitutions()
  assert.ok(!list.some((i) => i.code === 'dbs_paylah'))
  const dbs = list.find((i) => i.code === 'dbs')!
  assert.equal(dbs.type, 'bank')
  for (const alias of ['DBS PayLah!', 'DBS PayLah', 'PayLah!', 'PayLah']) assert.ok(dbs.aliases.includes(alias), alias)
})

test('U-19 is on, behind the update’s switch; the June 2022 line stays off', () => {
  assert.deepEqual([RELEASE_MEASURE_LINES_ON, JUNE_2022_LINE_ON], [true, false])
})
