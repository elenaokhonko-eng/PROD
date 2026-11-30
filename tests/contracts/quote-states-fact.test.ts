import assert from 'node:assert/strict'
import test from 'node:test'
import { type FactCandidate, parseFactExtraction, withImpliedCandidates } from '../../lib/facts'

// Staging, 29 Nov 2026 (requirements 12.38 fault 4): an answer was accepted whenever its quoted words were in the
// source, whatever they said. Elena approved all three parts of the proposal. Synthetic sentences only.
const source = { sourceType: 'story' as const, sourceRef: { sourceKey: 'story:r1', storyRevision: 1 } }
const read = (out: object, text: string) => parseFactExtraction(out, text, source)
const keys = (candidates: FactCandidate[]) => candidates.map((c) => c.factKey).sort()
const all = (quote: string, value: 'yes' | 'no') => ({
  reported_to_bank: { value, quote },
  written_complaint: { value, quote },
  reported_to_police: { value, quote },
  bank_reply: { status: value === 'no' ? 'none' : 'final_reply', quote },
})

test('words that do not mention the subject state nothing', () => {
  const text = 'Money then left my account and card.'
  assert.deepEqual(read(all(text, 'no'), text), [])
  assert.deepEqual(read(all(text, 'yes'), text), [])
})

test('"No" and "no reply yet" need words that say so', () => {
  const told = 'I told my bank on 15 August 2026.'
  assert.deepEqual(keys(read({ reported_to_bank: { value: 'yes', quote: told }, written_complaint: { value: 'no', quote: told }, bank_reply: { status: 'none', quote: told } }, told)), ['reported_to_bank'])
  for (const [field, factKey, text] of [
    ['reported_to_bank', 'reported_to_bank', 'I have not told my bank.'],
    ['reported_to_police', 'reported_to_police', 'I haven’t been to the police.'],
    ['written_complaint', 'written_complaint_sent', "I didn't send a written complaint."],
  ]) assert.deepEqual(keys(read({ [field]: { value: 'no', quote: text } }, text)), [factKey], text)
  for (const text of ['The bank has not replied yet.', 'I have heard nothing from them.', 'The bank says it is still investigating.']) {
    assert.deepEqual(keys(read({ bank_reply: { status: 'none', quote: text } }, text)), ['bank_reply'], text)
  }
})

test('ordinary wording of a yes is still accepted', () => {
  for (const [field, factKey, text] of [
    ['reported_to_bank', 'reported_to_bank', 'The informant told the bank by phone on 14/08/2026'],
    ['reported_to_bank', 'reported_to_bank', 'I called the hotline straight away.'],
    ['reported_to_bank', 'reported_to_bank', 'We refer to your report of 14 August 2026.'],
    ['reported_to_police', 'reported_to_police', 'I made a police report on 15 August 2026.'],
    ['written_complaint', 'written_complaint_sent', 'We refer to your written complaint dated 1 September 2026.'],
  ]) assert.deepEqual(keys(read({ [field]: { value: 'yes', quote: text } }, text)), [factKey], text)
  const refusal = 'We are not able to offer a refund or goodwill payment. This is our final reply.'
  assert.deepEqual(keys(read({ bank_reply: { status: 'final_reply', quote: refusal }, reported_to_bank: { value: 'yes', quote: refusal } }, refusal)), ['bank_reply'])
  const police = 'I made a police report.'
  assert.deepEqual(read({ reported_to_bank: { value: 'yes', quote: police } }, police), [])
})

test("a bank letter's complaint date is not the date the bank was first told", () => {
  const text = 'We refer to your written complaint dated 1 September 2026.'
  const letter = parseFactExtraction({
    document_type: 'bank_correspondence',
    reported_to_bank: { value: 'yes', date: '2026-09-01', quote: text, confidence: 0.9 },
    written_complaint: { value: 'yes', date: '2026-09-01', quote: text, confidence: 0.9 },
  }, text, { sourceType: 'document', sourceRef: { documentId: 'letter' } })
  const dateOf = (key: string) => (letter.find((c) => c.factKey === key)!.value as { date: string | null }).date
  assert.equal(dateOf('reported_to_bank'), null)
  assert.equal(dateOf('written_complaint_sent'), '2026-09-01')
})

test("the bank's reply is not quoted under whether the bank was told", () => {
  const reply = { factKey: 'bank_reply', value: { status: 'final_reply', date: null }, sourceType: 'document', sourceRef: { documentId: 'letter', quotes: ['This is our final reply.'] } } as unknown as FactCandidate
  const implied = withImpliedCandidates([reply]).find((c) => c.factKey === 'reported_to_bank')!
  assert.deepEqual(implied.sourceRef.quotes, [])
  assert.equal(implied.sourceRef.documentId, 'letter')
})
