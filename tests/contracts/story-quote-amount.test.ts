// Fix (a) (Elena, 12 Dec): a story's payment whose quote the model reworded is kept when its amount appears in a
// sentence of the story, and that sentence becomes its quote. The checking reads of 12 Dec lost 2 of 4 payments where
// the model split "two charges of S$350 and S$250 were made" into "a charge of S$350 was made". Made-up story only.
import assert from 'node:assert/strict'
import test from 'node:test'

import { parseFactExtraction as parseV4 } from '../../supabase/functions/_shared/facts/extraction'
import { parseFactExtraction as parseV3 } from '../../supabase/functions/_shared/facts/extraction-v3'
import { storySentenceWithAmount } from '../../supabase/functions/_shared/facts/story-amount'

const PAYMENTS_SENTENCE =
  'Minutes later S$2,400 and S$1,600 were transferred out of my savings account and two charges of S$350 and S$250 were made on my credit card.'
const STORY =
  'On 2 October 2026 I received an SMS that appeared to come from Kallang Bank saying my account was suspended. ' +
  `I clicked the link and entered my login details and OTP. ${PAYMENTS_SENTENCE} ` +
  'I reported it to the bank that evening. My balance had been S$3,500. I want the bank to refund the S$4,600.'

const tx = (amount: number, quote: string, instrument = 'sg_card') => ({ date: '2026-10-02', amount, currency: 'SGD', payee: null, card_last4: null, instrument, quote })
const answer = {
  transactions: [
    tx(2400, 'S$2,400 ... were transferred out of my savings account', 'account_transfer'),
    tx(1600, 'S$1,600 was transferred out of my savings account', 'account_transfer'),
    tx(350, 'a charge of S$350 was made on my credit card'),
    tx(250, 'a charge of S$250 was made on my credit card'),
  ],
}

type Source = { sourceType: 'story' | 'answer' | 'document'; sourceRef: Record<string, unknown> }
const transactionsOf = (parse: typeof parseV4, text: string, a: unknown, sourceType: Source['sourceType'] = 'story') => {
  const found = parse(a as never, text, { sourceType, sourceRef: { sourceKey: 'story:test' } } as never).find((c) => c.factKey === 'transactions')
  return {
    amounts: ((found?.value ?? []) as Array<{ amount: { amount: number } }>).map((t) => t.amount.amount),
    quotes: ((found?.sourceRef as { quotes?: string[] } | undefined)?.quotes ?? []),
  }
}

for (const [name, parse] of [['fact-extract-v4', parseV4], ['fact-extract-v3.1', parseV3]] as const) {
  test(`${name}: a reworded quote is kept by its amount's sentence of the story`, () => {
    const { amounts, quotes } = transactionsOf(parse, STORY, answer)
    assert.deepEqual(amounts, [2400, 1600, 350, 250])
    assert.equal(quotes[1], PAYMENTS_SENTENCE, 'the reworded quote becomes the story sentence')
    assert.equal(quotes[2], PAYMENTS_SENTENCE)
    assert.equal(quotes[0], 'S$2,400 ... were transferred out of my savings account', 'a quote found as it is stays')
  })

  test(`${name}: an amount in no sentence of the story is still left out`, () => {
    assert.deepEqual(transactionsOf(parse, STORY, { transactions: [tx(999, 'a charge of S$999 was made')] }).amounts, [])
  })

  test(`${name}: only the story: a document's reworded quote is still left out`, () => {
    assert.deepEqual(transactionsOf(parse, STORY, { transactions: [tx(350, 'a charge of S$350 was made on my credit card')] }, 'document').amounts, [])
  })
}

test('the amount is matched whole: S$350 is not found in S$3,500, nor S$4,600 in a total', () => {
  assert.equal(storySentenceWithAmount(STORY, 350), PAYMENTS_SENTENCE)
  assert.equal(storySentenceWithAmount('My balance had been S$3,500.', 350), null)
  assert.equal(storySentenceWithAmount('My balance had been S$3,500.', 3500), 'My balance had been S$3,500.')
  assert.equal(storySentenceWithAmount('Three card payments totalling S$2,549 were made.', 2549), null, 'a sentence stating a total')
  assert.equal(storySentenceWithAmount('S$1,600.00 left my account on 2 Oct.', 1600), 'S$1,600.00 left my account on 2 Oct.')
  assert.equal(storySentenceWithAmount('I paid 2400 dollars.', 2400), 'I paid 2400 dollars.')
})
