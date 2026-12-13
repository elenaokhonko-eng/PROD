// U-26: the parts of each records request (Q3, approved by Elena 13 Dec: 53 parts) and the approved sentences of Q10
// (2, 3, 4 and 5; 13 Dec). Made-up values only.

import assert from 'node:assert/strict'
import test from 'node:test'
import { RECORD_REQUESTS } from '../../supabase/functions/_shared/facts/update/record-requests.ts'
import { RECORD_PARTS } from '../../supabase/functions/_shared/facts/update/record-parts.ts'
import {
  DOCUMENT_NOT_READ_LINE,
  FIDREC_FILED_QUESTION,
  PREFILLED_ANSWER_LINE,
  QUOTE_WITHHELD_LINE,
  REPLY_AFTER_FILING_LINE,
  STATED_IN_LETTER_LINE,
} from '../../supabase/functions/_shared/facts/update/record-sentences.ts'

test('53 parts: 51 approved, with 5.1 split into alerts, one-time codes and approval requests', () => {
  assert.equal(RECORD_PARTS.length, 53)
  const perRequest = RECORD_REQUESTS.map((_, i) => RECORD_PARTS.filter((p) => p.request === i + 1).length)
  assert.deepEqual(perRequest, [5, 4, 5, 7, 8, 6, 11, 2, 2, 1, 2])
  assert.deepEqual(RECORD_PARTS.filter((p) => p.request === 5).slice(0, 3).map((p) => p.short), ['Alerts sent', 'One-time codes sent', 'Approval requests sent'])
})

test('every part is cut word for word from its request', () => {
  for (const p of RECORD_PARTS) assert.ok(RECORD_REQUESTS[p.request - 1].includes(p.words), `${p.id}: ${p.words}`)
})

test('part IDs are unique and in order; short names are unique within a request', () => {
  assert.equal(new Set(RECORD_PARTS.map((p) => p.id)).size, RECORD_PARTS.length)
  for (let r = 1; r <= RECORD_REQUESTS.length; r++) {
    const parts = RECORD_PARTS.filter((p) => p.request === r)
    assert.deepEqual(parts.map((p) => p.id), parts.map((_, i) => `${r}.${i + 1}`))
    assert.equal(new Set(parts.map((p) => p.short)).size, parts.length)
  }
})

test('request 9 is named in the pack voice', () => {
  assert.deepEqual(RECORD_PARTS.filter((p) => p.request === 9).map((p) => p.short), ['When the report was recorded', 'How the report was made'])
})

test('Q10 sentences 2 to 5 and Q6 read as approved', () => {
  assert.equal(PREFILLED_ANSWER_LINE('3 March 2026', 'Declined'), 'From your bank\'s letter of 3 March 2026: Declined. You can change this if it is not right.')
  assert.equal(STATED_IN_LETTER_LINE('Login times', '3 March 2026', 'E4'), 'Login times: stated in the institution’s letter of 3 March 2026 (E4), not in the records provided.')
  assert.equal(REPLY_AFTER_FILING_LINE('1 April 2026'), 'This reply is dated after you filed with FIDReC on 1 April 2026. It will be used when you make the pack again.')
  assert.equal(QUOTE_WITHHELD_LINE('3 March 2026', 'E4'), 'The sentence in the institution’s letter of 3 March 2026 (E4) that answers this request is not quoted, because it contains a card number, an identity number or a one-time code.')
  assert.equal(FIDREC_FILED_QUESTION, 'When did you file with FIDReC?')
})

test('Q10 sentence 1 reads as approved, for a letter and for records', () => {
  assert.equal(DOCUMENT_NOT_READ_LINE({ kind: 'letter', date: '3 March 2026' }, 'E4'), 'The institution’s letter of 3 March 2026 (E4) could not be read in full, so it is not used for this row.')
  assert.equal(DOCUMENT_NOT_READ_LINE({ kind: 'records' }, 'E5'), 'The records provided (E5) could not be read in full, so they are not used for this row.')
})
