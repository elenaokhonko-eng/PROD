// U-26 until L-57 (Elena, 13 Dec): refuse only, no masking. Every row and printed line is checked with the U-27.7
// check (leftoverSensitive). A deciding sentence that fails is dropped, the row falls back to its approved default and
// names the document; every drop is counted. Made-up values only.

import assert from 'node:assert/strict'
import test from 'node:test'
import {
  emptyRefusals,
  guardLines,
  guardRow,
  RECORD_ROW_DEFAULT,
  type RecordRowDraft,
} from '../../supabase/functions/_shared/facts/update/records-refuse.ts'

const declined = (sentence: string): RecordRowDraft => ({
  request: 1,
  answer: 'declined',
  decidedBy: { documentId: 'doc-made-up-1', sentence },
  printed: ['Logins', '1 March 2026'],
})

test('a clean deciding sentence is kept, and nothing is counted', () => {
  const tally = emptyRefusals()
  const row = guardRow(declined('We are unable to provide the login records as they are internal.'), tally)
  assert.ok(row)
  assert.equal(row.answer, 'declined')
  assert.equal(row.decidedBy?.sentence, 'We are unable to provide the login records as they are internal.')
  assert.deepEqual(tally, emptyRefusals())
})

test('a deciding sentence holding an identity or card number is dropped; the row takes its default and names the document', () => {
  for (const sentence of [
    'For NRIC S0000001A we are unable to provide the login records.',
    'Passport No: X0000001 — we are unable to provide the login records.',
    'Card 4000 0000 0000 0002: we do not hold a record of the logins.',
  ]) {
    const tally = emptyRefusals()
    const row = guardRow(declined(sentence), tally)
    assert.ok(row, sentence)
    assert.equal(row.answer, RECORD_ROW_DEFAULT)
    assert.equal(row.decidedBy, undefined)
    assert.deepEqual(row.fellBackFrom, { documentId: 'doc-made-up-1' })
    assert.equal(tally.quotesDropped, 1)
    assert.deepEqual(tally.documentIds, ['doc-made-up-1'])
    assert.ok(!JSON.stringify(row).includes(sentence), 'the sentence is gone from the row')
  }
})

test('the default is Not provided', () => {
  assert.equal(RECORD_ROW_DEFAULT, 'not_provided')
})

test('a row whose own printed cells still hold a number is refused whole, and counted', () => {
  const tally = emptyRefusals()
  const row = guardRow({ ...declined('We are unable to provide the login records.'), printed: ['Logins', 'ID number 000000001'] }, tally)
  assert.equal(row, null)
  assert.equal(tally.rowsRefused, 1)
  assert.equal(tally.quotesDropped, 0)
})

test('drops are counted across rows, and each document is named once', () => {
  const tally = emptyRefusals()
  guardRow(declined('For NRIC S0000001A we cannot provide this.'), tally)
  guardRow({ ...declined('Passport K0000001Z: no record held.'), request: 2 }, tally)
  guardRow({ ...declined('Passport K0000001Z: no record held.'), request: 3, decidedBy: { documentId: 'doc-made-up-2', sentence: 'IC 000101-00-0001 — declined.' } }, tally)
  assert.equal(tally.quotesDropped, 3)
  assert.deepEqual(tally.documentIds, ['doc-made-up-1', 'doc-made-up-2'])
})

test('printed lines that hold a number are refused and counted; the rest are kept in order', () => {
  const tally = emptyRefusals()
  const kept = guardLines(['Logins: for each login, the date and time.', 'Your OTP is 000123', 'The balance.'], tally)
  assert.deepEqual(kept, ['Logins: for each login, the date and time.', 'The balance.'])
  assert.equal(tally.linesRefused, 1)
})
