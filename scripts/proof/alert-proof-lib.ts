// The parts of U-12's proof (requirements 15.3): the app's own reading of an alerts file, run on this machine.
// Stage 1 is the upload check in evidence_processed_v2 (the file read by pages), stage 2 the fact extraction in
// lib/server/facts. Neither is copied: the Edge Function is loaded as it is, and the same helpers are called in the
// same order as ensureReconciled calls them. Nothing is stored in any database, and no usage row is written.

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import OpenAI from "openai"

import { FIDREC_UPDATE_SECTIONS_ENV, reconcile, type FactCandidate } from "../../lib/facts"
import { completeAlertsOnly, mergeDocumentParts, readDocumentParts } from "../../lib/server/facts/document-parts"
import { factExtraction } from "../../lib/server/facts/run-reconcile"
import { paymentAlertSummary, PAYMENT_ALERTS_EVIDENCE_TYPE } from "../../supabase/functions/_shared/facts/update/alerts.ts"
import { estimateCostUsd, geminiUsage, openAiUsage, OUTPUT_CAPS, GEMINI_THINKING_BUDGET } from "../../supabase/functions/_shared/model-usage"
import { DEFAULT_OPENAI_MODEL, responsesParams } from "../../supabase/functions/_shared/openai-params"

const ROOT = resolve(__dirname, "../..")

// As in lib/server/facts/run-reconcile.ts, which does not export them. A test keeps them equal.
export const READING = { partChars: 5_000, concurrency: 4, outputCap: 8_192, timeoutMs: 90_000, retries: 1 } as const

// ------------------------------------------------------------------------------------------------------------ keys
const NEEDED = ["GEMINI_API_KEY", "OPENAI_API_KEY"] as const

/** NAME=value lines. A missing key is named; no value is ever put in a message. */
export function parseKeys(text: string): Record<string, string> {
  const keys: Record<string, string> = {}
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line)
    if (m && m[2]) keys[m[1]] = m[2].replace(/^(["'])(.*)\1$/, "$2")
  }
  const missing = NEEDED.filter((name) => !keys[name])
  if (missing.length) throw new Error(`the keys file has no ${missing.join(" and no ")}`)
  return keys
}

/** What may be printed about an error: the reader's own codes, else the kind of error and the status. */
export function safeMessage(error: unknown): string {
  const e = error as { message?: unknown; name?: unknown; status?: unknown }
  const message = typeof e?.message === "string" ? e.message : ""
  if (/^(?:document_[a-z_]+|Gemini failed: \d{3}|Gemini failed after retries)$/.test(message)) return message
  const name = typeof e?.name === "string" && /^[A-Za-z]+$/.test(e.name) ? e.name : "Error"
  return typeof e?.status === "number" ? `${name} (status ${e.status})` : name
}

// ------------------------------------------------------------------------------------------------------------ cost
const HOSTS = new Set(["generativelanguage.googleapis.com", "api.openai.com"])

export interface Meter {
  fetch: typeof fetch
  readonly spentUsd: number
  readonly calls: number
  readonly stopped: boolean
}

/**
 * Wraps fetch. Before a call, its largest possible cost is set aside; where that would take the total over the ceiling,
 * nothing is sent and every later call is refused. After it, the cost is what the answer's own usage says. A call that
 * gets no answer is counted at its largest possible cost.
 */
export function createMeter(ceilingUsd: number, send: typeof fetch = globalThis.fetch): Meter {
  let spent = 0
  let reserved = 0
  let calls = 0
  let stopped = false
  const meter = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(String(input instanceof Request ? input.url : input))
    if (!HOSTS.has(url.hostname)) throw new Error(`${url.hostname} is not a model provider`)
    const gemini = url.hostname === "generativelanguage.googleapis.com"
    const body = typeof init?.body === "string" ? init.body : ""
    let request: { model?: string; max_output_tokens?: number } = {}
    try {
      request = JSON.parse(body || "{}")
    } catch {
      // Not JSON: the defaults below stand.
    }
    const model = gemini ? /models\/([^:]+):/.exec(url.pathname)?.[1] ?? "gemini" : request.model ?? "unknown"
    // Gemini is sent pages, so its input is not the body's length: 20,000 tokens is far above three pages.
    const worst = estimateCostUsd(model, gemini
      ? { inputTokens: 20_000, outputTokens: OUTPUT_CAPS.evidence + GEMINI_THINKING_BUDGET.evidence }
      : { inputTokens: Math.ceil(body.length / 2), outputTokens: request.max_output_tokens ?? READING.outputCap })
    if (stopped || spent + reserved + worst > ceilingUsd) {
      stopped = true
      throw new Error("the spend ceiling is reached")
    }
    reserved += worst
    calls += 1
    let counted = worst
    try {
      const response = await send(input, init)
      if (!response.ok) counted = 0
      else {
        const answer = await response.clone().json()
        counted = estimateCostUsd(model, gemini ? geminiUsage(answer) : openAiUsage(answer))
      }
      return response
    } finally {
      reserved -= worst
      spent += counted
    }
  }
  return {
    fetch: meter as typeof fetch,
    get spentUsd() { return spent },
    get calls() { return calls },
    get stopped() { return stopped },
  }
}

// ------------------------------------------------------------------------------------------------------------ stage 1
export interface EvidenceReader {
  model: (env: Record<string, string>) => string
  run: (args: Record<string, unknown>) => Promise<{ parsed: Record<string, unknown>; rawText: string }>
  typeOf: (predicted: unknown) => string
}

/**
 * evidence_processed_v2 as written, loaded into Node: its npm: imports are pointed at the installed packages, Deno is
 * stood in for (the update switch on, no server started), and three of its functions are handed out.
 */
export async function loadEvidenceReader(): Promise<EvidenceReader> {
  const file = join(ROOT, "supabase/functions/evidence_processed_v2/index.ts")
  const require = createRequire(join(ROOT, "package.json"))
  const source = readFileSync(file, "utf8")
    .replace(/from\s+"npm:((?:@[^/"]+\/)?[^@/"]+)@[^"]+"/g, (_, name: string) => `from ${JSON.stringify(pathToFileURL(require.resolve(name)).href)}`)
    .replace(/from\s+"(\.\.?\/[^"]+)"/g, (_, path: string) => `from ${JSON.stringify(pathToFileURL(resolve(file, "..", path)).href)}`)
  const dir = mkdtempSync(join(tmpdir(), "alert-proof-"))
  const copy = join(dir, "evidence-reader.mts")
  writeFileSync(copy, `${source}\nexport { runGemini, normalizeEvidenceType, DEFAULT_EVIDENCE_GEMINI_MODEL }\n`)
  const env: Record<string, string> = { [FIDREC_UPDATE_SECTIONS_ENV]: "true" }
  const global = globalThis as { Deno?: unknown }
  const before = global.Deno
  global.Deno = { env: { get: (name: string) => env[name], toObject: () => ({ ...env }) }, serve: () => ({}) }
  try {
    const loaded = await import(pathToFileURL(copy).href)
    return {
      model: (keys) => keys.EVIDENCE_GEMINI_MODEL ?? loaded.DEFAULT_EVIDENCE_GEMINI_MODEL,
      run: loaded.runGemini,
      typeOf: loaded.normalizeEvidenceType,
    }
  } finally {
    global.Deno = before
    rmSync(dir, { recursive: true, force: true })
  }
}

// ------------------------------------------------------------------------------------------------------------ one read
export type Read =
  | { outcome: "read"; count: number; first: string; last: string }
  | { outcome: "not read as alerts" | "not read in full" | "failed" }

export async function readAlertsOnce(args: {
  reader: EvidenceReader
  bytes: Uint8Array
  geminiKey: string
  openAiKey: string
  /** The keys file's other lines: model names, where they differ from the code's defaults. */
  env: Record<string, string>
}): Promise<Read> {
  const { reader, env } = args
  const stage1 = await reader.run({
    geminiKey: args.geminiKey, model: reader.model(env), bytes: args.bytes, mime_type: "application/pdf",
    declared_document_type: null, file_name: "01-payment-alerts-screenshots.pdf", onAttempt: () => {},
  })
  if (reader.typeOf(stage1.parsed.predicted_document_type) !== PAYMENT_ALERTS_EVIDENCE_TYPE) return { outcome: "not read as alerts" }

  const extraction = factExtraction({ [FIDREC_UPDATE_SECTIONS_ENV]: "true" })
  const client = new OpenAI({ apiKey: args.openAiKey, timeout: READING.timeoutMs, maxRetries: READING.retries, fetch: globalThis.fetch })
  const model = env.OPENAI_MODEL?.toLowerCase() || DEFAULT_OPENAI_MODEL
  const effort = (env.OPENAI_REASONING_EFFORT?.toLowerCase() || "none") as "none" | "low" | "medium" | "high"
  const ask = async (partText: string) => {
    const response = await client.responses.create({
      model,
      input: extraction.buildPrompt("document", partText),
      text: { format: { type: "json_object" } },
      ...responsesParams(model, { effort, maxOutputTokens: READING.outputCap }),
    })
    return JSON.parse(response.output_text.trim().replace(/^```(?:json)?\s*|\s*```$/g, "")) as Record<string, unknown>
  }
  const source = { sourceType: "document" as const, sourceRef: { sourceKey: "document:proof", documentId: "proof" } }
  const { parts, answers } = await readDocumentParts(stage1.rawText, READING.partChars, READING.concurrency, ask, { described: "a list of alert messages, not a statement" })
  const merged = mergeDocumentParts(answers.map((raw, i) => extraction.parse({ ...raw, document_type: "payment_alerts" }, parts[i], source)))
  const candidates: FactCandidate[] = completeAlertsOnly(merged, "payment_alerts", stage1.rawText)
  const found = (await reconcile(candidates)).find((f) => f.factKey === "access_events")
  const summary = found ? paymentAlertSummary(found.values[0].value as Parameters<typeof paymentAlertSummary>[0]) : null
  return summary ? { outcome: "read", ...summary } : { outcome: "not read in full" }
}

// ------------------------------------------------------------------------------------------------------------ verdict
export const READS = 10

export function verdict(reads: ReadonlyArray<Read>, expectedCount: number): { proved: boolean; why: string } {
  if (reads.length < READS) return { proved: false, why: `only ${reads.length} of ${READS} reads finished` }
  const bad = reads.filter((r) => r.outcome !== "read").length
  if (bad) return { proved: false, why: `${bad} of ${READS} reads gave no times` }
  const seen = new Set(reads.map((r) => (r.outcome === "read" ? `${r.count}|${r.first}|${r.last}` : "")))
  if (seen.size > 1) return { proved: false, why: `the reads differ: ${seen.size} different results` }
  const count = reads[0].outcome === "read" ? reads[0].count : 0
  if (count !== expectedCount) return { proved: false, why: `every read counted ${count}; the file holds ${expectedCount}` }
  return { proved: true, why: `${READS} reads, the same count, first and last` }
}
