import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { emptyAnswerShape } from '../../lib/server/ai/answer-shape'

// Elena's condition of 29 Nov 2026: for an empty AI answer, log its size and why it stopped, as counts only.
const response = { status: 'incomplete', incomplete_details: { reason: 'max_output_tokens' }, usage: { output_tokens: 197 } }

test('a document answer with no payments is described by counts only', () => {
  const raw = '{"document_type":"bank_statement","transactions":[],"note":"SECRET"}'
  assert.deepEqual(emptyAnswerShape('facts_document', JSON.parse(raw), response, raw), {
    status: 'incomplete', stopReason: 'max_output_tokens', outputTokens: 197, outputChars: raw.length,
  })
  assert.ok(!JSON.stringify(emptyAnswerShape('facts_document', {}, response, raw)).includes('SECRET'))
})

test('an answer with payments, and other kinds of answer, are not logged', () => {
  assert.equal(emptyAnswerShape('facts_document', { transactions: [{}] }, response, '{}'), null)
  assert.equal(emptyAnswerShape('facts_story', { transactions: [] }, response, '{}'), null)
  assert.match(readFileSync('lib/server/ai/generate-json.ts', 'utf8'), /emptyAnswerShape\(schemaName, /)
})
