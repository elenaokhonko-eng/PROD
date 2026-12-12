// U-26, 15.10 (d), (e) and (g) (Elena, 8 Dec): the bank letter lists only the records requests that apply to the kind
// of account the disputed payments were made from. The approved sentences are unchanged. Made-up case data only.
import assert from 'node:assert/strict'
import test from 'node:test'

import { buildBankPackUpdate, RECORD_REQUESTS } from '../../supabase/functions/_shared/facts/update/bank-pack-update.ts'
import { createFakeClauseProvider } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { accountKindsOf, requestsFor } from '../../supabase/functions/_shared/facts/update/record-requests.ts'
import type { SnapshotFacts } from '../../supabase/functions/_shared/facts/validate-output.ts'
import { accountSrfCase, syntheticCorpus } from '../fixtures/fidrec-update/index.ts'

const [LOGINS, DEVICES, TOKEN, CHANGES, ALERTS, ACCOUNT_PAYMENTS, CARD_PAYMENTS, HOLDS, REPORT, BALANCE, MEANING] = RECORD_REQUESTS
const ALWAYS = [LOGINS, DEVICES, CHANGES, ALERTS, HOLDS, REPORT, MEANING]
const inOrder = (list: string[]) => RECORD_REQUESTS.filter((r) => list.includes(r))

test('15.10(g): the requests for each kind of account, in the letter order', () => {
  assert.deepEqual(requestsFor(new Set(['bank_account'])), inOrder([...ALWAYS, TOKEN, ACCOUNT_PAYMENTS, BALANCE]))
  assert.deepEqual(requestsFor(new Set(['card'])), inOrder([...ALWAYS, TOKEN, CARD_PAYMENTS]))
  assert.deepEqual(requestsFor(new Set(['card_in_wallet'])), inOrder([...ALWAYS, TOKEN, CARD_PAYMENTS]), 'the wallet part is in the card request')
  assert.deepEqual(requestsFor(new Set(['ewallet'])), inOrder([...ALWAYS, ACCOUNT_PAYMENTS, BALANCE]), '15.10(e): no digital token row')
  assert.deepEqual(requestsFor(new Set(['bank_account', 'card'])), [...RECORD_REQUESTS])
  assert.deepEqual(requestsFor(new Set(['ewallet', 'card'])), inOrder([...ALWAYS, TOKEN, ACCOUNT_PAYMENTS, CARD_PAYMENTS, BALANCE]))
  assert.deepEqual(requestsFor(new Set()), [...RECORD_REQUESTS], 'no kind known: every request, as before')
})

const pay = (instrument: string | null) => ({ instrument, date: '2026-10-02', amount: { amount: 100, currency: 'SGD' } })

test('the kinds come from the disputed payments, and the account types only for a payment of no known kind', () => {
  assert.deepEqual([...accountKindsOf([pay('account_transfer')], [])], ['bank_account'])
  assert.deepEqual([...accountKindsOf([pay('sg_card')], [])], ['card'])
  assert.deepEqual([...accountKindsOf([pay('ewallet')], [])], ['ewallet'])
  assert.deepEqual([...accountKindsOf([pay('sg_card')], ['savings_or_current', 'credit_card'])], ['card'], 'an account not paid from is not a kind')
  assert.deepEqual([...accountKindsOf([pay(null)], ['savings_or_current'])].sort(), ['bank_account'])
  assert.deepEqual([...accountKindsOf([pay('other')], ['credit_card', 'ewallet'])].sort(), ['card', 'ewallet'])
  assert.deepEqual([...accountKindsOf([pay(null)], ['investment'])], [], 'nothing known')
})

test('the bank letter of an account-only case leaves out the card request', async () => {
  const update = await buildBankPackUpdate({
    facts: accountSrfCase.data.facts as unknown as SnapshotFacts,
    documentTypes: [],
    provider: createFakeClauseProvider(syntheticCorpus),
    generatedOn: '2026-12-01',
  })
  assert.deepEqual(update.requests, inOrder([...ALWAYS, TOKEN, ACCOUNT_PAYMENTS, BALANCE]))
})
