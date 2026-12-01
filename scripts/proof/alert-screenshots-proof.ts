// U-12's ten-read proof (requirements 15.3; go given by Elena, 1 Dec 2026): the made-up alerts file is read ten times by
// the app's own reading code, with a US$3 ceiling. It reads the made-up set only; there is no option to point it
// elsewhere. It prints counts, timings and cost, and whether each read's first and last time equal the first read's:
// never a key, a time, or any text from the file.
//
// Run from the repo, only once Elena has said the keys are in place:
//   npx tsx scripts/proof/alert-screenshots-proof.ts
// The keys file holds GEMINI_API_KEY and OPENAI_API_KEY, and where the environment's models differ from the code's
// defaults, EVIDENCE_GEMINI_MODEL, OPENAI_MODEL and OPENAI_REASONING_EFFORT.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"

import { createMeter, loadEvidenceReader, parseKeys, readAlertsOnce, READS, safeMessage, verdict, type Read } from "./alert-proof-lib"

const KEYS_FILE = "C:/guidebuoy-backups/proof-keys.env"
const SET = "C:/guidebuoy-backups/page-limit-test/real-shape-v2"
const OUT = "C:/guidebuoy-backups/page-limit-test/u12-proof"
const CEILING_USD = 3

async function main(): Promise<void> {
  if (!existsSync(KEYS_FILE)) throw new Error(`no keys file at ${KEYS_FILE}`)
  const keys = parseKeys(readFileSync(KEYS_FILE, "utf8"))
  const expected = JSON.parse(readFileSync(`${SET}/expected-values.json`, "utf8")).alerts as { file: string; pages: number; alerts: number }
  const bytes = new Uint8Array(readFileSync(`${SET}/${expected.file}`))
  const reader = await loadEvidenceReader()
  const meter = createMeter(CEILING_USD)
  globalThis.fetch = meter.fetch
  console.log(`made-up file: ${expected.pages} pages, ${expected.alerts} alerts. Models: ${reader.model(keys)}, ${keys.OPENAI_MODEL ?? "the code's default"}. Ceiling US$${CEILING_USD}.`)

  const reads: Read[] = []
  const rows: Array<Record<string, unknown>> = []
  let first: Read | null = null
  for (let n = 1; n <= READS; n++) {
    const started = Date.now()
    const before = meter.spentUsd
    let read: Read
    let error: string | null = null
    try {
      read = await readAlertsOnce({ reader, bytes, geminiKey: keys.GEMINI_API_KEY, openAiKey: keys.OPENAI_API_KEY, env: keys })
    } catch (e) {
      if (meter.stopped) {
        console.log(`read ${n}: stopped, the ceiling is reached`)
        break
      }
      read = { outcome: "failed" }
      error = safeMessage(e)
    }
    reads.push(read)
    if (read.outcome === "read" && !first) first = read
    const same = read.outcome === "read" && first?.outcome === "read" ? read.first === first.first && read.last === first.last : null
    const row = {
      read: n, outcome: read.outcome, count: read.outcome === "read" ? read.count : null, sameFirstAndLast: same,
      seconds: Math.round((Date.now() - started) / 1000), costUsd: Number((meter.spentUsd - before).toFixed(4)), error,
    }
    rows.push(row)
    console.log(JSON.stringify(row))
    // Written after every read, so a run that is cut short still leaves what it measured.
    mkdirSync(OUT, { recursive: true })
    writeFileSync(`${OUT}/last-run.json`, JSON.stringify({ ranAt: new Date().toISOString(), reads: rows, calls: meter.calls, totalUsd: Number(meter.spentUsd.toFixed(4)) }, null, 2))
  }

  const result = verdict(reads, expected.alerts)
  console.log(`${result.proved ? "PROVED" : "NOT PROVED"}: ${result.why}. ${meter.calls} calls, US$${meter.spentUsd.toFixed(4)}.`)
  if (!result.proved) process.exitCode = 1
}

main().catch((error) => {
  console.error(error instanceof Error && /keys file/.test(error.message) ? error.message : safeMessage(error))
  process.exit(1)
})
