// U-12's proof script (requirements 15.3): the made-up alerts file is read ten times and every read must give the same
// first time, last time and count. These tests cover the script's parts with a synthetic file and made-up model
// answers: no key and no network.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { PDFDocument } from '@cantoo/pdf-lib'

import { createMeter, loadEvidenceReader, parseKeys, readAlertsOnce, READING, safeMessage, verdict } from '../../scripts/proof/alert-proof-lib.ts'

const GEMINI = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent?key=SECRET-G'
const lines = ['Synthetic Bank alerts',
  '14 Aug 2026 10:01 Synthetic Bank alert: you paid S$11.00 to SAMPLE PAYEE 1',
  '14 Aug 2026 10:05 Synthetic Bank alert: you paid S$12.00 to SAMPLE PAYEE 2']
const answer = {
  document_type: 'payment_alerts',
  transactions: [],
  access_events: [1, 2].map((i) => ({ timestamp: `2026-08-14T10:0${i === 1 ? 1 : 5}`, kind: 'alert_sent', payment_alert: true, quote: lines[i], confidence: 0.9 })),
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

/** Answers as the two providers do. `type` is what the reader says the file is. */
function fakeProviders(type = 'PAYMENT_ALERT_SCREENSHOTS') {
  const seen: string[] = []
  const fetcher = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input)
    seen.push(new URL(url).hostname)
    if (url.includes('generativelanguage')) {
      const later = String(init?.body).includes('These are later pages')
      const text = later ? { raw_text: lines[2] } : { predicted_document_type: type, confidence: 0.95, raw_text: lines.slice(0, 2).join('\n') }
      return json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(text) }] } }], usageMetadata: { promptTokenCount: 1000, candidatesTokenCount: 100 } })
    }
    return json({ id: 'resp_test', object: 'response', output: [{ type: 'message', role: 'assistant', content: [{ type: 'output_text', text: JSON.stringify(answer), annotations: [] }] }], usage: { input_tokens: 1000, output_tokens: 100 } })
  }) as typeof fetch
  return { fetcher, seen }
}

async function fourPages(): Promise<Uint8Array> {
  const pdf = await PDFDocument.create()
  for (let i = 0; i < 4; i++) pdf.addPage()
  return pdf.save()
}

test('keys are read from the file’s lines, and a missing one is named without any value', () => {
  assert.deepEqual(parseKeys('# note\nGEMINI_API_KEY="g-1"\nOPENAI_API_KEY=o-1\n'), { GEMINI_API_KEY: 'g-1', OPENAI_API_KEY: 'o-1' })
  assert.throws(() => parseKeys('GEMINI_API_KEY=g-1\n'), (e: Error) => /OPENAI_API_KEY/.test(e.message) && !e.message.includes('g-1'))
})

test('an error is reported without its message, so no key or address can show', () => {
  assert.equal(safeMessage(Object.assign(new Error('401 Incorrect API key provided: sk-abc'), { status: 401 })), 'Error (status 401)')
  assert.equal(safeMessage(new Error('Gemini failed: 400')), 'Gemini failed: 400')
  assert.equal(safeMessage(new Error('document_part_unreadable')), 'document_part_unreadable')
  assert.equal(safeMessage(new Error(`fetch failed for ${GEMINI}`)), 'Error')
})

test('the ceiling: no call starts that could take the spend over it', async () => {
  const { fetcher, seen } = fakeProviders()
  const meter = createMeter(0.01, fetcher)
  await assert.rejects(() => meter.fetch(GEMINI, { method: 'POST', body: '{"generationConfig":{"max_output_tokens":8192}}' }), /ceiling/)
  assert.equal(meter.stopped, true)
  assert.deepEqual(seen, [], 'nothing was sent')
})

test('the ceiling: the spend is counted from each answer’s own usage', async () => {
  const meter = createMeter(3, fakeProviders().fetcher)
  await meter.fetch(GEMINI, { method: 'POST', body: '{}' })
  assert.ok(meter.spentUsd > 0 && meter.spentUsd < 0.01, String(meter.spentUsd))
  assert.equal(meter.calls, 1)
})

test('only the two model providers are ever called', async () => {
  const meter = createMeter(3, fakeProviders().fetcher)
  await assert.rejects(() => meter.fetch('https://example.test/x'), /not a model provider/)
})

test('one read goes through the app’s own reader: the file, then the entries, then count, first and last', async () => {
  const { fetcher, seen } = fakeProviders()
  const meter = createMeter(3, fetcher)
  const reader = await loadEvidenceReader()
  const real = globalThis.fetch
  globalThis.fetch = meter.fetch
  try {
    const read = await readAlertsOnce({ reader, bytes: await fourPages(), geminiKey: 'SECRET-G', openAiKey: 'SECRET-O', env: {} })
    assert.deepEqual(read, { outcome: 'read', count: 2, first: '2026-08-14T10:01:00+08:00', last: '2026-08-14T10:05:00+08:00' })
  } finally {
    globalThis.fetch = real
  }
  assert.deepEqual(seen, ['generativelanguage.googleapis.com', 'generativelanguage.googleapis.com', 'api.openai.com'], 'two parts of the file, then one of its text')
})

test('a file not taken for alerts is a failed read', async () => {
  const meter = createMeter(3, fakeProviders('OTHER').fetcher)
  const reader = await loadEvidenceReader()
  const real = globalThis.fetch
  globalThis.fetch = meter.fetch
  try {
    const read = await readAlertsOnce({ reader, bytes: await fourPages(), geminiKey: 'SECRET-G', openAiKey: 'SECRET-O', env: {} })
    assert.equal(read.outcome, 'not read as alerts')
  } finally {
    globalThis.fetch = real
  }
})

test('proved only where all ten reads give the same count, first and last, and the count is the file’s', () => {
  const read = { outcome: 'read' as const, count: 143, first: '2026-08-14T10:01:00+08:00', last: '2026-08-14T23:05:00+08:00' }
  const ten = Array.from({ length: 10 }, () => read)
  assert.equal(verdict(ten, 143).proved, true)
  assert.equal(verdict(ten.slice(0, 9), 143).proved, false, 'fewer than ten')
  assert.equal(verdict([...ten.slice(0, 9), { ...read, count: 142 }], 143).proved, false)
  assert.equal(verdict([...ten.slice(0, 9), { ...read, last: read.first }], 143).proved, false)
  assert.equal(verdict([...ten.slice(0, 9), { outcome: 'not read in full' }], 143).proved, false)
  assert.equal(verdict(ten.map((r) => ({ ...r, count: 140 })), 143).proved, false, 'the same, and wrong')
})

test('the proof reads with the app’s own sizes and limits', () => {
  const app = readFileSync('lib/server/facts/run-reconcile.ts', 'utf8')
  const value = (name: string) => Number(new RegExp(`const ${name} = ([0-9_]+)`).exec(app)![1].replace(/_/g, ''))
  assert.deepEqual(READING, {
    partChars: value('DOCUMENT_PART_CHARS'), concurrency: value('MODEL_CONCURRENCY'), outputCap: value('DOCUMENT_OUTPUT_CAP'),
    timeoutMs: value('DOCUMENT_TIMEOUT_MS'), retries: value('MODEL_RETRIES'),
  })
})
