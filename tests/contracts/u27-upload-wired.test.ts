// U-27 (requirements 15.13): the upload reader copies an alerts file page by page, only with the update's switch on,
// and only for a file it classed as alert screenshots. A source check, as the other upload-reader tests are.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const fn = readFileSync('supabase/functions/evidence_processed_v2/index.ts', 'utf8')

test('the transcription runs only with the switch on, for alert screenshots, and is stored with the content', () => {
  assert.match(fn, /if \(UPDATE_SECTIONS && normalizeEvidenceType\(parsed\.predicted_document_type\) === "PAYMENT_ALERT_SCREENSHOTS"\) \{\s*parsed\.alert_transcription = await transcribeAlertFile\(/)
})

test('it calls the transcription model, and records each call\'s usage under that model', () => {
  assert.match(fn, /models\/\$\{ALERT_TRANSCRIPTION_MODEL\}:generateContent/)
  assert.match(fn, /onAttempt: recordAttempt\(ALERT_TRANSCRIPTION_MODEL\)/)
  assert.match(fn, /transcribeAlertPages\(pages, args\.mime_type,/)
})

test('a PDF is cut into single pages for it', () => {
  assert.match(fn, /cutPdf\(PDFDocument, args\.bytes, \(n: number\) => Array\.from\(\{ length: n \}, \(_, i\) => \[i\]\)\)/)
})
