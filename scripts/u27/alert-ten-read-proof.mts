// U-27.6 (requirements 15.13): the ten-read proof. RUN ONLY ON ELENA'S GO, with new keys she places herself. Made-up
// file only. The US$3 ceiling stays: no read starts that could take the spend past it.
//
//   pnpm exec tsx scripts/u27/alert-ten-read-proof.mts <keys file> <made-up PDF> <output folder outside the repo>
//
// The keys file holds GEMINI_API_KEY=...; no key is ever printed. Prints the model and the thinking level it ran with,
// each read's count, cut-off count, first and last time, the spend, and the verdict. A page not transcribed is logged
// with the call's HTTP status and Gemini's error code. Every answer is saved to the output folder for the review.

import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PDFDocument } from 'pdf-lib'
import { readAlertFile } from '../../supabase/functions/_shared/facts/alerts/file'
import { ALERT_TRANSCRIPTION_MODEL, ALERT_TRANSCRIPTION_THINKING_LEVEL, transcribeAlertPages } from '../../supabase/functions/_shared/facts/alerts/transcribe'
import { estimateCostUsd, geminiUsage } from '../../supabase/functions/_shared/model-usage'
import { STATEMENT_PAYMENTS } from '../../tests/contracts/u27-fixtures/dbs-alerts'
import { CEILING_USD, READS, summary, verdict, type ProofRead } from './proof-lib'

const [keysFile, pdfFile, outDir] = process.argv.slice(2)
if (!keysFile || !pdfFile || !outDir) throw new Error('Give the keys file, the made-up PDF and an output folder outside the repo.')
const key = /^\s*GEMINI_API_KEY\s*=\s*["']?([^"'\s]+)["']?\s*$/m.exec(readFileSync(keysFile, 'utf8'))?.[1]
if (!key) throw new Error('the keys file has no GEMINI_API_KEY')

// One page per PDF file, as the upload reader cuts it.
const source = await PDFDocument.load(readFileSync(pdfFile))
const pages: string[] = []
for (let i = 0; i < source.getPageCount(); i++) {
  const one = await PDFDocument.create()
  const [copied] = await one.copyPages(source, [i])
  one.addPage(copied)
  pages.push(Buffer.from(await one.save()).toString('base64'))
}

// The most one call can cost: the page's input, generously, and the whole output cap.
const WORST_CALL = estimateCostUsd(ALERT_TRANSCRIPTION_MODEL, { inputTokens: 6_000, outputTokens: 8_192 })
let spent = 0
const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${ALERT_TRANSCRIPTION_MODEL}:generateContent`

// Spacing (Elena, 12 Dec, after the first run's refused calls): one call at a time, a pause between calls and between
// reads. No call is sent again: a refused page stays not transcribed and the read counts as it is.
const GAP_MS = 6_500
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

console.log(`model ${ALERT_TRANSCRIPTION_MODEL}, thinking_level ${ALERT_TRANSCRIPTION_THINKING_LEVEL}, ${pages.length} pages, ${READS} reads, ceiling US$${CEILING_USD}, one call at a time, ${GAP_MS} ms apart`)
const reads: ProofRead[] = []
const allFailures: Array<{ read: number; page: number; reason: string }> = []
for (let n = 1; n <= READS; n++) {
  if (spent + WORST_CALL * pages.length > CEILING_USD) {
    console.log(`stopped before read ${n}: it could take the spend past US$${CEILING_USD} (spent US$${spent.toFixed(4)})`)
    break
  }
  if (n > 1) await sleep(GAP_MS)
  const answers: unknown[] = []
  const failures: Array<{ page: number; reason: string }> = []
  const read = await transcribeAlertPages(pages, 'application/pdf', async (body) => {
    const res = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body) })
    const json = await res.json().catch(() => null)
    if (json) spent += estimateCostUsd(ALERT_TRANSCRIPTION_MODEL, geminiUsage(json))
    // The HTTP status and Gemini's own error code only; never the request, the key or the error's free text.
    if (!res.ok) throw new Error(`HTTP ${res.status} ${String(json?.error?.status ?? '')}`.trim())
    const finish = String(json?.candidates?.[0]?.finishReason ?? '')
    const text = String(json?.candidates?.[0]?.content?.parts?.[0]?.text ?? '')
    answers.push({ finishReason: finish, text })
    return text
  }, {
    concurrency: 1,
    gapMs: GAP_MS,
    sleep,
    onFailure: (page, reason) => {
      failures.push({ page, reason })
      allFailures.push({ read: n, page, reason })
      console.log(`  read ${n} page ${page} not transcribed: ${reason}`)
    },
  })
  const reading = readAlertFile({ institution: 'dbs', pages: read, statementPayments: STATEMENT_PAYMENTS })
  reads.push({ pages: read, reading })
  writeFileSync(join(outDir, `read-${String(n).padStart(2, '0')}.json`), JSON.stringify({ pages: read, reading, answers, failures }, null, 2))
  console.log(`read ${n}: ${JSON.stringify(summary({ pages: read, reading }))}, spent US$${spent.toFixed(4)}`)
}
const result = verdict(reads)
writeFileSync(join(outDir, 'verdict.json'), JSON.stringify({ model: ALERT_TRANSCRIPTION_MODEL, thinking_level: ALERT_TRANSCRIPTION_THINKING_LEVEL, spentUsd: spent, gapMs: GAP_MS, failures: allFailures, ...result }, null, 2))
console.log(result.pass ? 'PASS' : `FAIL: ${result.reasons.join('; ')}`)
