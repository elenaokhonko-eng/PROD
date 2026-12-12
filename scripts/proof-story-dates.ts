// Proof run for the patch (Elena, 11 Dec): why does fact-extract-v4 drop the payment dates of a story that gives its
// date in an earlier sentence? Ten reads each of one made-up story under the v3 and v4 prompts, as written and with
// the date moved into the payment sentence: 40 calls, US$1 ceiling. Same request as the app (generate-json.ts): the
// Responses API, json_object, store false, reasoning effort none, the fact_extraction output cap.
//
// Usage: pnpm exec tsx scripts/proof-story-dates.ts <env file holding OPENAI_API_KEY> <output dir outside the repo>
// The key is read from the file at run time and never printed. Made-up content only; outputs stay outside the repo.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import OpenAI from "openai"

import * as v4 from "../supabase/functions/_shared/facts/extraction"
import * as v3 from "../supabase/functions/_shared/facts/extraction-v3"
import { OUTPUT_CAPS } from "../supabase/functions/_shared/model-usage"
import { DEFAULT_OPENAI_MODEL, responsesParams } from "../supabase/functions/_shared/openai-params"

const READS = 10
const CEILING_USD = 1
// gpt-6-luna, US$ per million tokens (supabase/functions/_shared/model-usage.ts).
const PRICE = { input: 0.1, cachedInput: 0.01, output: 0.5 }

// The made-up story of staging step 7.1 (Kallang Bank; every value made up).
const AS_WRITTEN =
  "On 2 October 2026 I received an SMS that appeared to come from Kallang Bank saying my account was suspended. I " +
  "clicked the link and entered my login details and OTP. Minutes later S$2,400 and S$1,600 were transferred out of " +
  "my savings account and two charges of S$350 and S$250 were made on my credit card. I reported it to the bank that " +
  "evening and to the police the next day. The bank refused to refund me, saying I gave away my OTP. I want the bank " +
  "to refund the S$4,600."
const DATE_MOVED =
  "I received an SMS that appeared to come from Kallang Bank saying my account was suspended. I clicked the link and " +
  "entered my login details and OTP. On 2 October 2026, minutes later, S$2,400 and S$1,600 were transferred out of " +
  "my savings account and two charges of S$350 and S$250 were made on my credit card. I reported it to the bank that " +
  "evening and to the police the next day. The bank refused to refund me, saying I gave away my OTP. I want the bank " +
  "to refund the S$4,600."

function keyFrom(envFile: string): string {
  const line = readFileSync(envFile, "utf8").split(/\r?\n/).find((l) => /^\s*OPENAI_API_KEY\s*=/.test(l))
  const value = line?.slice(line.indexOf("=") + 1).trim().replace(/^["']|["']$/g, "") ?? ""
  if (!value) throw new Error("No OPENAI_API_KEY in the env file.")
  return value
}

async function main() {
  const [envFile, outDir] = process.argv.slice(2)
  if (!envFile || !outDir) throw new Error("Usage: proof-story-dates.ts <env file> <output dir>")
  mkdirSync(outDir, { recursive: true })
  const client = new OpenAI({ apiKey: keyFrom(envFile), maxRetries: 1, timeout: 60_000 })
  const model = DEFAULT_OPENAI_MODEL
  const prompts = { "fact-extract-v3.x": v3, "fact-extract-v4": v4 } as const
  const stories = { "as-written": AS_WRITTEN, "date-moved": DATE_MOVED } as const
  let spent = 0
  const rows: Array<Record<string, unknown>> = []
  for (const [version, mod] of Object.entries(prompts)) {
    for (const [variant, story] of Object.entries(stories)) {
      for (let read = 1; read <= READS; read++) {
        if (spent >= CEILING_USD) throw new Error(`Ceiling reached: US$${spent.toFixed(4)}`)
        const prompt = mod.buildFactExtractionPrompt("story", story)
        const response = await client.responses.create({
          model,
          input: prompt,
          text: { format: { type: "json_object" } },
          ...responsesParams(model, { effort: "none", maxOutputTokens: OUTPUT_CAPS.fact_extraction }),
        } as never) as { output_text?: string; usage?: { input_tokens?: number; output_tokens?: number; input_tokens_details?: { cached_tokens?: number } } }
        const u = response.usage ?? {}
        const cached = u.input_tokens_details?.cached_tokens ?? 0
        const cost = (((u.input_tokens ?? 0) - cached) * PRICE.input + cached * PRICE.cachedInput + (u.output_tokens ?? 0) * PRICE.output) / 1e6
        spent += cost
        const answer = JSON.parse(response.output_text ?? "{}") as Record<string, unknown>
        const candidates = mod.parseFactExtraction(answer, story, { sourceType: "story", sourceRef: { sourceKey: "story:proof", storyRevision: 1 } } as never)
        const payments = candidates.filter((c) => c.factKey === "transactions").flatMap((c) => c.value as Array<{ date: string | null }>)
        const row = { version, variant, read, payments: payments.length, dated: payments.filter((p) => p.date).length, dates: payments.map((p) => p.date), costUsd: Number(cost.toFixed(6)) }
        rows.push(row)
        writeFileSync(join(outDir, `${version}-${variant}-${String(read).padStart(2, "0")}.json`), JSON.stringify({ row, answer }, null, 2))
        console.log(`${version} ${variant} read ${read}: ${row.dated} of ${row.payments} payments dated`)
      }
    }
  }
  const summary = Object.entries(prompts).flatMap(([version]) => Object.keys(stories).map((variant) => {
    const r = rows.filter((x) => x.version === version && x.variant === variant)
    return { version, variant, reads: r.length, readsAllDated: r.filter((x) => (x.payments as number) > 0 && x.dated === x.payments).length, readsNoneDated: r.filter((x) => x.dated === 0).length }
  }))
  writeFileSync(join(outDir, "summary.json"), JSON.stringify({ model, totalCostUsd: Number(spent.toFixed(6)), summary }, null, 2))
  console.table(summary)
  console.log(`Total cost: US$${spent.toFixed(4)} (ceiling US$${CEILING_USD})`)
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(1)
})
