// L-55 (requirements 15.13, U-27.2): the upload check sends gemini-3.8-flash a thinking level, not the superseded
// thinking budget, and no temperature (ignored from Gemini 3.6). The live check that uploads read the same before and
// after is a proof run on Elena's go, not this test.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { evidenceGenerationConfig, GEMINI_THINKING_LEVEL, OUTPUT_CAPS } from '../../supabase/functions/_shared/model-usage.ts'

test('the upload check\'s setting is named beside the model: thinking_level low', () => {
  assert.equal(GEMINI_THINKING_LEVEL.evidence, 'low')
})

test('the upload check\'s request config carries thinking_level, no thinking_budget and no temperature', () => {
  const config = evidenceGenerationConfig()
  assert.deepEqual(config, {
    response_mime_type: 'application/json',
    max_output_tokens: OUTPUT_CAPS.evidence,
    thinking_config: { thinking_level: 'low' },
  })
})

test('the upload reader builds its request from that config', () => {
  const source = readFileSync('supabase/functions/evidence_processed_v2/index.ts', 'utf8')
  assert.match(source, /generationConfig: evidenceGenerationConfig\(\)/)
  assert.doesNotMatch(source, /thinking_budget/)
  assert.doesNotMatch(source, /temperature: 0\.1/)
})
