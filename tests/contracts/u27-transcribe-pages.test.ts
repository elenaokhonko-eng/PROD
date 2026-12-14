// U-27.1 (requirements 15.13): one call for each page of an alerts file. A page whose call fails or whose answer is not
// the fixed schema is a page not transcribed; whole or nothing then decides (file.ts). The model is a stand-in.

import assert from 'node:assert/strict'
import test from 'node:test'
import { transcribeAlertPages } from '../../supabase/functions/_shared/facts/alerts/transcribe.ts'

const entry = (page: number) => ({
  page, order: 1, source_kind: 'sms_screenshot', complete: true, sender: 'DBS', subject: '', sent_line: '',
  phone_time_line: '', text: `DBS: made-up message on page ${page}, 02 Oct 10:0${page} SGT.`, redacted: false,
})

test('one call per page, each with its own page number and only that page', async () => {
  const asked: Array<{ page: string; data: string }> = []
  const pages = await transcribeAlertPages(['p1', 'p2', 'p3', 'p4'], 'application/pdf', async (body: any) => {
    const page = /page (\d+)/.exec(body.contents[0].parts[0].text)![1]
    asked.push({ page, data: body.contents[0].parts[1].inline_data.data })
    return JSON.stringify({ entries: [entry(Number(page))] })
  })
  assert.deepEqual(asked.map((a) => `${a.page}:${a.data}`).sort(), ['1:p1', '2:p2', '3:p3', '4:p4'])
  assert.deepEqual(pages.map((p) => [p.page, p.ok, p.entries.length]), [[1, true, 1], [2, true, 1], [3, true, 1], [4, true, 1]])
})

test('at most three calls at a time', async () => {
  let running = 0
  let most = 0
  await transcribeAlertPages(Array.from({ length: 7 }, (_, i) => `p${i + 1}`), 'application/pdf', async (body: any) => {
    running++
    most = Math.max(most, running)
    await new Promise((r) => setTimeout(r, 5))
    running--
    const page = Number(/page (\d+)/.exec(body.contents[0].parts[0].text)![1])
    return JSON.stringify({ entries: [entry(page)] })
  })
  assert.ok(most <= 3, `most at once: ${most}`)
})

test('each page not transcribed is reported with its reason: the call\'s error, or a broken answer', async () => {
  const failures: Array<[number, string]> = []
  await transcribeAlertPages(['p1', 'p2', 'p3'], 'image/png', async (body: any) => {
    const page = Number(/page (\d+)/.exec(body.contents[0].parts[0].text)![1])
    if (page === 2) throw new Error('Gemini failed: 429 RESOURCE_EXHAUSTED')
    if (page === 3) return '{"entries": [{"page": 3}]}'
    return JSON.stringify({ entries: [entry(page)] })
  }, { onFailure: (page, reason) => failures.push([page, reason]) })
  assert.deepEqual(failures.sort(), [[2, 'Gemini failed: 429 RESOURCE_EXHAUSTED'], [3, 'answer not in the fixed schema']])
})

test('spacing: one call at a time with a pause before each call after the first', async () => {
  const events: string[] = []
  let running = 0
  let most = 0
  await transcribeAlertPages(['p1', 'p2', 'p3'], 'application/pdf', async (body: any) => {
    running++
    most = Math.max(most, running)
    const page = Number(/page (\d+)/.exec(body.contents[0].parts[0].text)![1])
    events.push(`call ${page}`)
    await new Promise((r) => setTimeout(r, 2))
    running--
    return JSON.stringify({ entries: [entry(page)] })
  }, { concurrency: 1, gapMs: 4000, sleep: async (ms) => { events.push(`wait ${ms}`) } })
  assert.equal(most, 1)
  assert.deepEqual(events, ['call 1', 'wait 4000', 'call 2', 'wait 4000', 'call 3'])
})

test('with no options, three calls at a time and no pause, as the upload reader runs', async () => {
  let waited = false
  let most = 0
  let running = 0
  await transcribeAlertPages(['p1', 'p2', 'p3', 'p4'], 'application/pdf', async (body: any) => {
    running++
    most = Math.max(most, running)
    await new Promise((r) => setTimeout(r, 5))
    running--
    const page = Number(/page (\d+)/.exec(body.contents[0].parts[0].text)![1])
    return JSON.stringify({ entries: [entry(page)] })
  }, { sleep: async () => { waited = true } })
  assert.equal(most, 3)
  assert.equal(waited, false)
})

test('a failed call or a broken answer leaves that page not transcribed, and the others as read', async () => {
  const pages = await transcribeAlertPages(['p1', 'p2', 'p3'], 'image/png', async (body: any) => {
    const page = Number(/page (\d+)/.exec(body.contents[0].parts[0].text)![1])
    if (page === 2) throw new Error('made-up failure')
    if (page === 3) return '{"entries": [{"page": 3}]}'
    return JSON.stringify({ entries: [entry(page)] })
  })
  assert.deepEqual(pages.map((p) => [p.page, p.ok]), [[1, true], [2, false], [3, false]])
})
