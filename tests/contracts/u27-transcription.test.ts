// U-27.1, U-27.2 and U-27.7 (requirements 15.13): the model step only copies, one call per page, into a fixed schema,
// with reasoning at the lowest setting the model allows. These tests check the request and the answer's checks; no model
// is called. Made-up values only.

import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ALERT_TRANSCRIPTION_MODEL, ALERT_TRANSCRIPTION_THINKING_LEVEL, alertTranscriptionPrompt, alertTranscriptionRequest, parseAlertTranscription,
} from '../../supabase/functions/_shared/facts/alerts/transcribe.ts'

test('the model and its thinking setting are named in the code: gemini-3.8-flash at thinking_level low', () => {
  assert.equal(ALERT_TRANSCRIPTION_MODEL, 'gemini-3.8-flash')
  assert.equal(ALERT_TRANSCRIPTION_THINKING_LEVEL, 'low')
})

test('the request carries thinking_level low, a fixed JSON schema, one page, and no temperature', () => {
  const body = alertTranscriptionRequest({ base64: 'AAAA', mimeType: 'application/pdf', page: 3 })
  const config = body.generationConfig as Record<string, any>
  assert.deepEqual(config.thinking_config, { thinking_level: 'low' })
  assert.equal('temperature' in config, false)
  assert.equal('thinking_budget' in config.thinking_config, false)
  assert.equal(config.response_mime_type, 'application/json')
  const item = config.response_schema.properties.entries.items
  assert.deepEqual([...item.required].sort(), [
    'complete', 'order', 'page', 'phone_time_line', 'redacted', 'sender', 'sent_line', 'source_kind', 'subject', 'text',
  ])
  assert.deepEqual(item.properties.source_kind.enum, ['sms_screenshot', 'email_screenshot', 'app_notification'])
  assert.equal(body.contents.length, 1)
  assert.equal(body.contents[0].parts.filter((p: any) => p.inline_data).length, 1)
})

test('the prompt asks for copying only, and names what to leave out and what to redact', () => {
  const p = alertTranscriptionPrompt(3)
  assert.match(p, /page 3/i)
  assert.match(p, /word for word/i)
  assert.match(p, /status bar/i)
  assert.match(p, /\[code\]/)
  assert.match(p, /last four digits/i)
  assert.match(p, /\[id\]/)
  assert.match(p, /do not classify, summarise, correct, sort or remove/i)
})

const entry = (over: Record<string, unknown> = {}) => ({
  page: 3, order: 1, source_kind: 'sms_screenshot', complete: true, sender: 'DBS', subject: '', sent_line: '',
  phone_time_line: '', text: 'DBS: made-up message 02 Oct 10:02 SGT.', redacted: false, ...over,
})

test('an answer for the page is taken as copied', () => {
  const got = parseAlertTranscription(JSON.stringify({ entries: [entry(), entry({ order: 2 })] }), 3)
  assert.deepEqual(got, { page: 3, ok: true, entries: [entry(), entry({ order: 2 })] })
})

test('an answer that is not the fixed schema, or for another page, means the page was not transcribed', () => {
  for (const bad of [
    'not json',
    JSON.stringify({ entries: [entry({ page: 4 })] }),
    JSON.stringify({ entries: [{ ...entry(), text: undefined }] }),
    JSON.stringify({ entries: [entry({ source_kind: 'letter' })] }),
    JSON.stringify({ entries: [entry({ order: 1 }), entry({ order: 1 })] }),
    JSON.stringify({}),
  ]) {
    assert.deepEqual(parseAlertTranscription(bad, 3), { page: 3, ok: false, entries: [] }, bad)
  }
})

test('a page with no messages is a page transcribed', () => {
  assert.deepEqual(parseAlertTranscription(JSON.stringify({ entries: [] }), 3), { page: 3, ok: true, entries: [] })
})
