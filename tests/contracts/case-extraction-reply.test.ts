import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { cutOffAtCap, templateForModel } from '../../supabase/functions/_shared/extraction-reply'
import { OUTPUT_CAPS } from '../../supabase/functions/_shared/model-usage'

// Staging, 29 Nov 2026 (requirements 12.38 fault 2): with 11 files the case analysis answered 500 "malformed JSON".
// The model was made to repeat every file's name inside a reply capped at 400 tokens. Synthetic names only.
const template = (files: number) => ({
  losses: [],
  evidence_status: { confidence: 0.5, missing_facts: [], documents_missing: [], documents_present: Array.from({ length: files }, (_, i) => `UNKNOWN: synthetic-${i}.pdf`) },
})

test('the reply the model is asked for does not grow with the number of files', () => {
  assert.equal(JSON.stringify(templateForModel(template(15))), JSON.stringify(templateForModel(template(1))))
  assert.ok(!('documents_present' in templateForModel(template(15)).evidence_status))
  assert.equal(template(15).evidence_status.documents_present.length, 15, 'the server keeps its own list')
  assert.ok(OUTPUT_CAPS.case_extraction >= 800)
})

test('a reply cut off at the cap is recognised', () => {
  assert.equal(cutOffAtCap({ status: 'incomplete', incomplete_details: { reason: 'max_output_tokens' } }), true)
  assert.equal(cutOffAtCap({ status: 'completed' }), false)
  assert.equal(cutOffAtCap(null), false)
})

test('the case analysis uses both, and its errors name the step that failed', () => {
  const source = readFileSync('supabase/functions/run_case_extract_v4/index.ts', 'utf8')
  assert.match(source, /template: templateForModel\(schemaTemplate\)/)
  assert.match(source, /ejRaw\.evidence_status = \{ \.\.\.ejRaw\.evidence_status, documents_present: schemaTemplate\.evidence_status\.documents_present \}/)
  assert.match(source, /if \(cutOffAtCap\(payload\)\) throw new Error\(/)
  assert.doesNotMatch(source, /const \{ stage, marks, mark \} = createStageMarker\(\)/)
})
