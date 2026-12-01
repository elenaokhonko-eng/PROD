import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { APPROVED, qualifyUnsupportedStatements, tier0System, withLossSentence } from '../../lib/facts'

// Staging, 30 Nov 2026: "You told us that you say your total loss was S$1,200…". Elena's wording, approved the same day.
// Synthetic values only.

const facts = (label: 'claimant_only' | 'confirmed' = 'claimant_only') =>
  ({ total_loss: { value: { amount: 1200, currency: 'SGD', amountSgd: 1200 }, label } }) as any
const approved = 'You told us your total loss was S$1,200. No document you uploaded shows this total.'
const before = 'Between 1 and 28 Oct 2026, you made 150 payments totalling S$7,372.50.'
const after = 'You have not reported the matter to the police.'

test('the sentence reads as approved', () => {
  assert.equal(APPROVED.lossWithoutDocument('S$1,200'), approved)
})

for (const written of [
  'You told us that you say your total loss was S$1,200, but you do not have a document for that amount.',
  'You say your total loss was S$1,200.',
  'You told us that your total loss was S$1,200, and there is no document for it.',
  'You say you lost S$1,200 in total.',
]) {
  test(`"${written}" is replaced by the approved sentences`, () => {
    assert.equal(withLossSentence(`${before} ${written} ${after}`, facts(), []), `${before} ${approved} ${after}`)
  })
}

test('it is said once, and a total typed without a document counts too', () => {
  const twice = 'You say your total loss was S$1,200. Your total loss was S$1,200.'
  assert.equal(withLossSentence(twice, facts('confirmed'), []), approved)
})

test('a total a document shows, and a sentence about something else, are left as written', () => {
  const text = 'You say your total loss was S$1,200.'
  assert.equal(withLossSentence(text, facts(), ['total_loss']), text)
  for (const other of [before, 'You made one payment of S$1,200 to Sample Shop.', 'Your total loss was S$1,200 of the S$7,372.50 you paid.']) {
    assert.equal(withLossSentence(other, facts(), []), other)
  }
})

test('"you say" is attribution already, so nothing is put in front of it', () => {
  const sentence = 'You say you lost S$1,200 after the call.'
  assert.equal(qualifyUnsupportedStatements(sentence, facts(), []), sentence)
})

test('the free evaluation saves the summary with the approved sentences', () => {
  assert.match(readFileSync('supabase/functions/bright-function/index.ts', 'utf8'), /text_content: withLossSentence\(result\.summary, facts, checks\.documented\)/)
})

// The cause: one instruction offered "you say", the next required "You told us that", and the model wrote both.
test('the model is given one way to attribute, and a doubled one is made single', () => {
  assert.doesNotMatch(tier0System(null), /"according to you", "you say"/)
  assert.equal(withLossSentence('You told us that you say your bank has not replied.', facts(), ['total_loss']), 'You told us that your bank has not replied.')
})

test('a sentence that also gives a date is not replaced, so nothing is lost', () => {
  const text = 'On 3 Oct 2026 you lost S$1,200 in total after a call.'
  assert.equal(withLossSentence(text, facts(), []), text)
})
