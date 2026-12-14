import type { SupabaseClient } from "@supabase/supabase-js"

import {
  answerCandidates,
  type AnswerRow,
  buildFactExtractionPrompt as buildFactExtractionPromptV4,
  carryOverStatus,
  type CurrentFinding,
  documentTypeOf as documentTypeOfV4,
  FACT_EXTRACTION_PROMPT_VERSION as FACT_EXTRACTION_PROMPT_VERSION_V4,
  fidrecUpdateSectionsEnabled,
  MAX_PAYMENTS,
  type FactCandidate,
  type FactKey,
  type FindingStatus,
  parseFactExtraction as parseFactExtractionV4,
  reconcile,
  type Resolution,
  type SourceType,
  sha256Hex,
} from "@/lib/facts"
import { generateJson, getOpenAiModel } from "@/lib/server/ai/generate-json"
import { ModelServiceUnavailable } from "@/lib/server/ai/quota-refusal"
import { isEvidenceItem } from "@/lib/billing/evidence-minimums"
import { ModelBudgetExceeded, OUTPUT_CAPS } from "@/lib/server/model-usage"
import { logger } from "@/lib/logger"
import { safeErrorText } from "@/lib/server/safe-error"
import * as extractionV3 from "../../../supabase/functions/_shared/facts/extraction-v3"

const log = logger.withContext({ module: "facts-reconcile" })

import { DISPUTED_PAYMENTS_KEY, METHOD_ANSWER_KEY, type MethodAnswers, methodAnswers, rowCandidate, textWithoutRows, tickedPayments, withMethods, withTickedPayments } from "./statement-payments"
import type { RowPayment } from "../../../supabase/functions/_shared/statement-rows"
import { ALERT_FILE_MARKER, alertFileCandidates, statementPayments } from "../../../supabase/functions/_shared/facts/alerts/facts"
import { isDbsAlertFile, readAlertFile } from "../../../supabase/functions/_shared/facts/alerts/file"
import type { PageReading } from "../../../supabase/functions/_shared/facts/alerts/types"
import { completeRecordOnly, RECORD_UNREAD_MARKER } from "./record-lines"
import { completeAlertsOnly, documentTypeFromParts, inBatches, limitLines, mergeDocumentParts, paymentRows, PaymentsMissingError, readDocumentParts } from "./document-parts"

// The extraction prompt follows the FIDReC update's switch (FIDREC_UPDATE_SECTIONS_ENABLED, the setting the pack functions
// read; Elena, 24 Nov 2026). Off: main's fact-extract-v3 plus the card line, labelled v3.1 (Elena, 11 Dec), so every case is
// read once more after the patch; no document is read as a technical record. On: fact-extract-v4, and every case is
// extracted once more on its next read (model cost).
export function factExtraction(env: Record<string, string | undefined> = process.env) {
  return fidrecUpdateSectionsEnabled((name) => env[name])
    ? { version: FACT_EXTRACTION_PROMPT_VERSION_V4, buildPrompt: buildFactExtractionPromptV4, parse: parseFactExtractionV4, documentTypeOf: documentTypeOfV4 }
    : { version: extractionV3.FACT_EXTRACTION_PROMPT_VERSION, buildPrompt: extractionV3.buildFactExtractionPrompt, parse: extractionV3.parseFactExtraction, documentTypeOf: extractionV3.documentTypeOf }
}

const STORY_LIMIT = 20_000
// "All transactions must be pulled" (Elena, 27 Nov 2026): the whole of a long statement is read, and the answer has
// room for every payment (about 100 tokens each). An answer that is still cut off fails the check rather than losing
// payments quietly.
// About two pages, and never more than 60 payment lines (PART_PAYMENT_LINES), so the answer always fits.
const DOCUMENT_PART_CHARS = 5_000
const DOCUMENT_OUTPUT_CAP = 8_192
const DOCUMENT_TIMEOUT_MS = 90_000
const MODEL_CONCURRENCY = 4
// The confirm screen waits on this run, so each model call is bounded: 30 s and one retry, about two minutes at worst.
const MODEL_TIMEOUT_MS = 30_000
const MODEL_RETRIES = 1
const RUNNING_STALE_MS = 5 * 60_000
const SCANNED_MARKER = "_source_scanned"
// What a failed run had already read, so "Try again" does not start from nothing (requirements 12.2, 29 Nov 2026).
// Held with that run's candidates; no fact comes from these rows directly.
const SAVED_ANSWER = "_read_answer"

export type ExtractJson = (prompt: string, schemaName: string) => Promise<unknown>

export class FactsUnavailableError extends Error {}
/** Today's model budget is used up (cost-controls spec §5 B4): the story is kept and checked once it reopens. */
export class FactsPausedError extends FactsUnavailableError {}
/** A reading did not finish in time (requirements 8.3). */
export class FactsTimedOutError extends FactsUnavailableError {}
/** The files hold more payment lines than a case may have: nothing is read (requirements 12.13). */
export class FactsTooManyPaymentsError extends FactsUnavailableError {}
/** It has failed as often as it may restart by itself; reading again is the person's choice (12.13). */
export class FactsRestartLimitError extends FactsUnavailableError {}
/** The case has had as many reading calls as it may (Elena, 29 Nov 2026). */
export class FactsCallCeilingError extends FactsUnavailableError {}
/** The AI service will not answer for now (its spending limit or quota is reached): try later (L-27). */
export class FactsServiceUnavailableError extends FactsUnavailableError {}
export class FactsInProgressError extends Error {}

/** The first reading, and two restarts the person did not ask for (Elena, 29 Nov 2026). */
const MAX_AUTOMATIC_READINGS = 3
// For the life of the case. A case ID listed in FACT_CALL_CEILING_RAISED_CASE_IDS is allowed as many again.
const FACT_CALL_CEILING = 300

// A card authentication record and a credit bureau report list approvals and balances, not payments: payments are read
// from statements only (12.44), so their dated lines do not count (Elena, 30 Nov 2026).
// A file of alert screenshots reports events, not statement rows (U-12).
const NOT_PAYMENT_LISTS: ReadonlySet<string> = new Set(["CARD_AUTHENTICATION_RECORD", "CREDIT_BUREAU_REPORT", "PAYMENT_ALERT_SCREENSHOTS"])

// Rows the code reads cost no AI call and do not count; the limit then applies to the payments ticked (12.16).
const paymentLineCount = (sources: readonly Source[]) =>
  sources
    .filter((s) => s.sourceType === "document" && !s.rows && !NOT_PAYMENT_LISTS.has(s.evidenceType ?? ""))
    .reduce((sum, s) => sum + limitLines(s.text), 0)

/** Whether the files read so far hold more payment lines than a case may have. No AI call. */
export async function overPaymentLimit(service: SupabaseClient, caseId: string): Promise<boolean> {
  return paymentLineCount((await loadSources(service, caseId)).sources) > MAX_PAYMENTS
}

interface Source {
  sourceKey: string
  sourceType: SourceType
  text: string
  sourceRef: Record<string, unknown>
  // Payment rows ordinary code read from the file's own columns, when it could.
  rows?: RowPayment[]
  /** U-27: an alerts file's page-by-page copy, made by the upload check; read by code, never sent to the model. */
  alertPages?: PageReading[]
  /** What the upload check read the document as (case_documents.verified_document_type). */
  evidenceType?: string | null
}

interface StoredFindingRow {
  id: string
  fact_key: string
  finding_type: CurrentFinding["findingType"]
  values: CurrentFinding["values"]
  values_hash: string
  status: FindingStatus
  resolution: Resolution | null
}

export interface ReconcileResult {
  runId: string
  findings: CurrentFinding[]
  documentsProcessing: number
  // The text each document was read from, for the line counts on the confirm screen.
  documents: Array<{ sourceKey: string; name: string; text: string }>
  // The ids of the statement payments the person ticked as part of the dispute.
  ticked: string[]
  // How the person said each statement's payments were paid.
  methods: MethodAnswers
}

function toCurrent(row: StoredFindingRow): CurrentFinding {
  return {
    id: row.id,
    factKey: row.fact_key as FactKey,
    findingType: row.finding_type,
    values: row.values,
    status: row.status,
    resolution: row.resolution,
  }
}

async function loadSources(service: SupabaseClient, caseId: string) {
  const [story, responses, documents, extractions] = await Promise.all([
    service.from("case_story_revisions").select("id, revision, story_text").eq("case_id", caseId)
      .order("revision", { ascending: false }).limit(1).maybeSingle(),
    service.from("case_response_revisions").select("id, question_key, response_value, created_at").eq("case_id", caseId)
      .order("created_at", { ascending: true }),
    service.from("case_documents").select("id, original_filename, processing_status, content_latest_id, complainant_item, verified_document_type").eq("case_id", caseId),
    service.from("case_document_extractions").select("id, document_id, extracted_text, created_at").eq("case_id", caseId)
      .order("created_at", { ascending: false }),
  ])
  if (story.error || responses.error || documents.error || extractions.error) {
    throw new FactsUnavailableError("Failed to load case sources")
  }

  // The document's own parsed text. Extraction rows are a fallback only: some hold a pipeline-written summary and
  // structured extractions have no text, so they lose the document's actual words.
  const contentIds = (documents.data ?? []).map((d) => d.content_latest_id as string | null).filter((id): id is string => Boolean(id))
  const contents = contentIds.length
    ? await service.from("case_documents_content").select("id, text_content, content_json").in("id", contentIds)
    : { data: [] as Array<{ id: string; text_content: string | null; content_json: unknown }>, error: null }
  if (contents.error) throw new FactsUnavailableError("Failed to load document text")
  const contentText = new Map((contents.data ?? []).map((c) => [c.id as string, (c.text_content as string | null) ?? ""]))
  const contentRows = new Map((contents.data ?? []).map((c) => [c.id as string, (c.content_json as { statement_rows?: RowPayment[] } | null)?.statement_rows]))
  const contentAlerts = new Map((contents.data ?? []).map((c) => [c.id as string, (c.content_json as { alert_transcription?: PageReading[] } | null)?.alert_transcription]))

  const answers: AnswerRow[] = (responses.data ?? []).map((r) => ({
    questionKey: r.question_key as string,
    value: (r.response_value as string | null) ?? null,
    revisionId: r.id as string,
  }))
  const latestAnswers = new Map<string, AnswerRow>()
  for (const a of answers) latestAnswers.set(a.questionKey, a)

  const readyDocuments = (documents.data ?? []).filter((d) => d.processing_status === "ready")
  const documentsProcessing = (documents.data ?? []).filter(
    (d) => d.processing_status !== "ready" && d.processing_status !== "failed",
  ).length
  const latestExtraction = new Map<string, { id: string; text: string }>()
  for (const e of extractions.data ?? []) {
    if (!latestExtraction.has(e.document_id as string) && typeof e.extracted_text === "string" && e.extracted_text.trim()) {
      latestExtraction.set(e.document_id as string, { id: e.id as string, text: e.extracted_text })
    }
  }

  const sources: Source[] = []
  if (story.data?.story_text) {
    sources.push({
      sourceKey: `story:${story.data.id}`,
      sourceType: "story",
      text: String(story.data.story_text).slice(0, STORY_LIMIT),
      sourceRef: { sourceKey: `story:${story.data.id}`, storyRevision: story.data.revision },
    })
  }
  for (const doc of readyDocuments) {
    const contentId = doc.content_latest_id as string | null
    const parsed = contentId ? contentText.get(contentId)?.trim() : null
    const extraction = latestExtraction.get(doc.id as string)
    const text = parsed || extraction?.text
    if (!text) continue
    // PB-22 (Part B walk-through, 25 Nov): a document the person marked ("This is my police report") is read as that
    // kind of document. The mark is part of the source key, so marking it reads it again and the facts are checked.
    const complainantItem = isEvidenceItem(doc.complainant_item) ? doc.complainant_item : null
    const sourceKey = `${parsed ? `document:content:${contentId}` : `document:${extraction!.id}`}${complainantItem ? `:marked:${complainantItem}` : ""}`
    const rows = parsed && contentId ? contentRows.get(contentId) : null
    const alertPages = parsed && contentId ? contentAlerts.get(contentId) : null
    const dbsAlerts = Array.isArray(alertPages) && alertPages.length > 0 && doc.verified_document_type === "PAYMENT_ALERT_SCREENSHOTS" && isDbsAlertFile(alertPages)
    sources.push({
      sourceKey,
      sourceType: "document",
      text,
      ...(rows?.length ? { rows } : {}),
      ...(dbsAlerts ? { alertPages: alertPages! } : {}),
      evidenceType: (doc.verified_document_type as string | null) ?? null,
      sourceRef: {
        sourceKey,
        documentId: doc.id,
        documentName: doc.original_filename,
        ...(complainantItem ? { complainantItem } : {}),
      },
    })
  }

  const { candidates: answerFacts, freeText } = answerCandidates([...latestAnswers.values()])
  for (const row of freeText) {
    sources.push({
      sourceKey: `answer:${row.revisionId}`,
      sourceType: "answer",
      text: String(row.value),
      sourceRef: { sourceKey: `answer:${row.revisionId}`, questionKeys: [row.questionKey], revisionIds: [row.revisionId] },
    })
  }

  const inputHash = await sha256Hex(
    [
      factExtraction().version,
      ...sources.map((s) => s.sourceKey).sort(),
      ...[...latestAnswers.values()].map((a) => a.revisionId).sort(),
    ].join("\n"),
  )

  return {
    sources,
    answerFacts,
    ticked: tickedPayments(latestAnswers.get(DISPUTED_PAYMENTS_KEY)?.value),
    methods: methodAnswers(latestAnswers.get(METHOD_ANSWER_KEY)?.value),
    inputHash,
    storyRevision: (story.data?.revision as number | undefined) ?? null,
    documentsProcessing,
  }
}

async function loadCurrentFindings(service: SupabaseClient, caseId: string, runId: string) {
  const { data, error } = await service
    .from("case_fact_findings")
    .select("id, fact_key, finding_type, values, values_hash, status, resolution")
    .eq("case_id", caseId)
    .eq("run_id", runId)
    .is("invalidated_at", null)
  if (error) throw new FactsUnavailableError("Failed to load findings")
  return (data ?? []) as StoredFindingRow[]
}

// Another request is already checking this case (for example the user left the page and came back). Callers answer
// "still checking" instead of starting a second run; a run older than RUNNING_STALE_MS is treated as abandoned.
async function assertNoRunningRun(service: SupabaseClient, caseId: string) {
  const { data, error } = await service
    .from("case_fact_reconcile_runs")
    .select("id")
    .eq("case_id", caseId)
    .eq("status", "running")
    .gte("created_at", new Date(Date.now() - RUNNING_STALE_MS).toISOString())
    .limit(1)
  if (error) throw new FactsUnavailableError("Failed to load reconcile runs")
  if (data?.length) throw new FactsInProgressError("Facts are still being checked")
}

/** The run that goes ahead when several start together: the earliest, then the lowest id. */
export function firstRunningRun(rows: Array<{ id: string; created_at: string }>): string | null {
  const sorted = [...rows].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || a.id.localeCompare(b.id))
  return sorted[0]?.id ?? null
}

// Two requests can pass assertNoRunningRun together: removing a document refetched the facts twice, and the later run
// found the earlier one's findings already retired, so it lost every resolution and the user had to confirm conflicts
// again (G3b re-check, 11 Nov). Only the first run goes on; the others stand down and the caller answers "still checking".
async function standDownUnlessFirst(service: SupabaseClient, caseId: string, runId: string) {
  const { data, error } = await service
    .from("case_fact_reconcile_runs")
    .select("id, created_at")
    .eq("case_id", caseId)
    .eq("status", "running")
    .gte("created_at", new Date(Date.now() - RUNNING_STALE_MS).toISOString())
  if (error) throw new FactsUnavailableError("Failed to load reconcile runs")
  const first = firstRunningRun((data ?? []) as Array<{ id: string; created_at: string }>)
  if (first && first !== runId) {
    await service
      .from("case_fact_reconcile_runs")
      .update({ status: "failed", error_code: "superseded", completed_at: new Date().toISOString() })
      .eq("id", runId)
    throw new FactsInProgressError("Facts are still being checked")
  }
}

// Reconciles the case if its story, answers or documents changed since the last completed run, then returns the
// current findings. Unchanged sources reuse their earlier candidates, so the model sees each source once.
export async function ensureReconciled(
  service: SupabaseClient,
  caseId: string,
  extractJson: ExtractJson = (prompt, schemaName) =>
    generateJson({
      prompt,
      schemaName,
      timeoutMs: schemaName === "facts_document" ? DOCUMENT_TIMEOUT_MS : MODEL_TIMEOUT_MS,
      maxRetries: MODEL_RETRIES,
      usage: { purpose: "fact_extraction", caseId, maxOutputTokens: schemaName === "facts_document" ? DOCUMENT_OUTPUT_CAP : OUTPUT_CAPS.fact_extraction },
    }),
  // automatic: the page asked by itself, not the person.
  options: { automatic?: boolean } = {},
): Promise<ReconcileResult> {
  await assertNoRunningRun(service, caseId)
  const { sources, answerFacts, inputHash, storyRevision, documentsProcessing, ticked, methods } = await loadSources(service, caseId)
  const documents = sources
    .filter((s) => s.sourceType === "document")
    .map((s) => ({ sourceKey: s.sourceKey, name: String(s.sourceRef.documentName ?? ""), text: s.text }))

  const { data: lastRun, error: lastRunError } = await service
    .from("case_fact_reconcile_runs")
    .select("id, input_hash, prompt_version")
    .eq("case_id", caseId)
    .eq("status", "completed")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()
  if (lastRunError) throw new FactsUnavailableError("Failed to load reconcile runs")

  // A run from an earlier extraction prompt is neither reused nor its candidates: the prompt decides what a document
  // may contradict (finding A7), so old candidates would skip the relevance filter.
  const extraction = factExtraction()
  const sameExtraction = lastRun?.prompt_version === extraction.version
  if (lastRun && sameExtraction && lastRun.input_hash === inputHash) {
    const rows = await loadCurrentFindings(service, caseId, lastRun.id as string)
    return { runId: lastRun.id as string, findings: rows.map(toCurrent), documentsProcessing, documents, ticked, methods }
  }

  // Payment lines are counted without the AI, so a case over the limit is stopped before anything is read (12.13).
  const paymentLines = paymentLineCount(sources)
  if (paymentLines > MAX_PAYMENTS) throw new FactsTooManyPaymentsError(`${paymentLines} payment lines`)

  if (options.automatic) {
    // Readings of these same files and answers that did not finish, a crashed one included.
    const { data: earlier, error } = await service
      .from("case_fact_reconcile_runs")
      .select("id, status, error_code")
      .eq("case_id", caseId)
      .eq("input_hash", inputHash)
      .in("status", ["failed", "running"])
    if (error) throw new FactsUnavailableError("Failed to load reconcile runs")
    if ((earlier ?? []).filter((r) => r.error_code !== "superseded").length >= MAX_AUTOMATIC_READINGS) {
      throw new FactsRestartLimitError("Reading has failed too often to restart by itself")
    }
  }

  const raised = (process.env.FACT_CALL_CEILING_RAISED_CASE_IDS ?? "").split(",").map((id) => id.trim()).includes(caseId)
  const { count: callsSoFar, error: countError } = await service
    .from("model_usage")
    .select("id", { count: "exact", head: true })
    .eq("case_id", caseId)
    .eq("purpose", "fact_extraction")
    .in("outcome", ["ok", "error", "retry"])
  // A failed count lets the reading go on: a fault in the records must not lock a person out.
  if (!countError && (callsSoFar ?? 0) >= FACT_CALL_CEILING * (raised ? 2 : 1)) {
    throw new FactsCallCeilingError("Reading call ceiling reached for this case")
  }

  const model = getOpenAiModel()
  const { data: run, error: runError } = await service
    .from("case_fact_reconcile_runs")
    .insert({ case_id: caseId, input_hash: inputHash, story_revision: storyRevision, model, prompt_version: extraction.version })
    .select("id")
    .single()
  if (runError || !run) throw new FactsUnavailableError("Failed to start reconcile run")
  const runId = run.id as string
  await standDownUnlessFirst(service, caseId, runId)

  // The model's answers of this run, by what was asked.
  const answered: Array<{ key: string; answer: unknown; source: Source }> = []

  try {
    const reusable = new Map<string, FactCandidate[]>()
    if (lastRun && sameExtraction) {
      const { data: previous, error } = await service
        .from("case_fact_candidates")
        .select("fact_key, value, source_type, source_ref")
        .eq("run_id", lastRun.id)
      if (error) throw new FactsUnavailableError("Failed to load earlier candidates")
      for (const row of previous ?? []) {
        const key = (row.source_ref as { sourceKey?: string })?.sourceKey
        if (!key) continue
        const list = reusable.get(key) ?? []
        list.push({ factKey: row.fact_key, value: row.value, sourceType: row.source_type, sourceRef: row.source_ref } as FactCandidate)
        reusable.set(key, list)
      }
    }

    const { data: savedRows, error: savedError } = await service
      .from("case_fact_candidates")
      .select("value")
      .eq("case_id", caseId)
      .eq("fact_key", SAVED_ANSWER)
      .eq("prompt_version", extraction.version)
    if (savedError) throw new FactsUnavailableError("Failed to load saved answers")
    const saved = new Map((savedRows ?? []).map((r) => {
      const value = r.value as { key: string; answer: Record<string, unknown> }
      return [value.key, value.answer]
    }))

    const extracted = await inBatches(sources, MODEL_CONCURRENCY, async (source) => {
      // U-27: read after the others, by code, once the statements' dates are known. Never reused: a statement added
      // later can give the year.
      if (source.alertPages) return []
      const cached = reusable.get(source.sourceKey)
      if (cached) return cached
      const keys = new Map<string, string>()
      const read = async (text: string) => {
        const prompt = extraction.buildPrompt(source.sourceType, text)
        const key = await sha256Hex(`${model}\n${prompt}`)
        keys.set(text, key)
        return saved.get(key) ?? ((await extractJson(prompt, `facts_${source.sourceType}`)) as Record<string, unknown>)
      }
      const keep = (asked: string, answer: Record<string, unknown>) => {
        const key = keys.get(asked)!
        if (!saved.has(key)) answered.push({ key, answer, source })
      }
      const listed = (answer: Record<string, unknown>, part: string, index: number, total: number) => {
        const candidates = extraction.parse(answer, part, { sourceType: source.sourceType, sourceRef: source.sourceRef })
        const count = candidates.filter((c) => c.factKey === "transactions").reduce((sum, c) => sum + (c.value as unknown[]).length, 0)
        // Counts only: enough to see where payments went missing, with nothing from the document.
        console.log(`[facts] case ${caseId} part ${index + 1} of ${total}: ${paymentRows(part)} payment lines, ${count} payments, ${((answer.transactions ?? []) as unknown[]).length} answered`)
        return count
      }
      // Where the code read the rows, the AI is sent everything else (and a few rows, to name the kind of document).
      if (source.sourceType === "document" && source.rows) {
        const head = await readDocumentParts(textWithoutRows(source.text), DOCUMENT_PART_CHARS, MODEL_CONCURRENCY, read, { keep })
        const kind = head.answers[0]?.document_type
        if (kind === "bank_statement" || kind === "card_statement") {
          const others = mergeDocumentParts(head.answers.map((raw, i) =>
            extraction.parse({ ...raw, transactions: [], document_type: kind }, head.parts[i], { sourceType: source.sourceType, sourceRef: source.sourceRef })))
          return [...others, rowCandidate(source, kind, source.rows)]
        }
      }
      const alerts = source.evidenceType === "PAYMENT_ALERT_SCREENSHOTS" && extraction.version !== extractionV3.FACT_EXTRACTION_PROMPT_VERSION
      let parts: string[]
      let answers: Array<Record<string, unknown>>
      if (source.sourceType === "document") {
        // U-12: an alerts file's lines hold dates and amounts and none is a payment, so no payment is "lost" from it.
        const checks = alerts ? { keep, described: "a list of alert messages, not a statement" } : { listed, keep }
        ;({ parts, answers } = await readDocumentParts(source.text, DOCUMENT_PART_CHARS, MODEL_CONCURRENCY, read, checks))
      } else {
        parts = [source.text]
        answers = [await read(source.text)]
        keep(source.text, answers[0])
      }
      // One kind for the whole document, usually the first part's; later pages are read as that kind.
      // The upload check's own decision, not one part's answer, says that a file is alerts.
      const kind = alerts ? "payment_alerts" : documentTypeFromParts(answers.map((a) => a?.document_type), source.text)
      const merged = mergeDocumentParts(answers.map((raw, i) =>
        extraction.parse({ ...raw, document_type: kind }, parts[i], { sourceType: source.sourceType, sourceRef: source.sourceRef })))
      // L-56: the institution's record is used whole or not at all, and a record not read in full is marked for the pack.
      const record = completeRecordOnly(completeAlertsOnly(merged, kind, source.text), kind, source.text)
      const parsed = record.candidates
      const unread = record.unread ? [{ factKey: RECORD_UNREAD_MARKER, value: {}, sourceType: source.sourceType, sourceRef: { ...source.sourceRef, documentType: kind } } as unknown as FactCandidate] : []
      // A source with no facts records a marker so it is not sent to the model again.
      // With the kind the document was read as, so that a file with payment lines can still be named to the person.
      const read_as = source.sourceType === "document" ? { documentType: extraction.documentTypeOf(kind, source.text) } : {}
      return [...(parsed.length ? parsed : [{ factKey: SCANNED_MARKER, value: {}, sourceType: source.sourceType, sourceRef: { ...source.sourceRef, ...read_as } } as unknown as FactCandidate]), ...unread]
    })
    const payments = statementPayments(extracted.flat())
    const alertFacts = sources.filter((s) => s.alertPages).flatMap((s) =>
      alertFileCandidates(readAlertFile({ institution: "dbs", pages: s.alertPages!, statementPayments: payments }), s.sourceRef) as unknown as FactCandidate[])
    const stored = [...answerFacts, ...extracted.flat(), ...alertFacts]
    const candidates = stored.filter((c) => (c.factKey as string) !== SCANNED_MARKER && (c.factKey as string) !== RECORD_UNREAD_MARKER && (c.factKey as string) !== ALERT_FILE_MARKER)

    if (stored.length) {
      const { error } = await service.from("case_fact_candidates").insert(
        stored.map((c) => ({
          case_id: caseId,
          run_id: runId,
          fact_key: c.factKey,
          value: c.value,
          source_type: c.sourceType,
          source_ref: c.sourceRef,
          model: (c.sourceRef as { sourceKey?: string }).sourceKey ? model : null,
          prompt_version: extraction.version,
        })),
      )
      if (error) throw new FactsUnavailableError("Failed to store candidates")
    }

    const previousRows = lastRun ? await loadCurrentFindings(service, caseId, lastRun.id as string) : []
    const previous = previousRows.map((r) => ({
      factKey: r.fact_key as FactKey,
      valuesHash: r.values_hash,
      status: r.status,
      resolution: r.resolution,
    }))
    // The candidates are stored as read; what the person ticked is applied only to what is compared.
    const reconciled = await reconcile(withTickedPayments(withMethods(candidates, methods), ticked))
    const now = new Date().toISOString()
    const rows = reconciled.map((finding) => {
      const carried = carryOverStatus(finding, previous)
      return {
        row: {
          case_id: caseId,
          run_id: runId,
          fact_key: finding.factKey,
          finding_type: finding.findingType,
          values: finding.values,
          values_hash: finding.valuesHash,
          status: carried.status,
          resolution: carried.resolution,
          resolved_at: carried.status === "open" ? null : now,
        },
        reopened: carried.reopened,
      }
    })

    if (previousRows.length) {
      const { error } = await service
        .from("case_fact_findings")
        .update({ invalidated_at: now })
        .eq("case_id", caseId)
        .is("invalidated_at", null)
      if (error) throw new FactsUnavailableError("Failed to retire earlier findings")
    }
    const { data: inserted, error: insertError } = await service
      .from("case_fact_findings")
      .insert(rows.map((r) => r.row))
      .select("id, fact_key, finding_type, values, values_hash, status, resolution")
    if (insertError || !inserted) throw new FactsUnavailableError("Failed to store findings")

    const reopened: string[] = rows.filter((r) => r.reopened).map((r) => r.row.fact_key)
    if (reopened.length) {
      await service.from("case_fact_confirmation_events").insert(
        (inserted as StoredFindingRow[])
          .filter((f) => reopened.includes(f.fact_key))
          .map((f) => ({ case_id: caseId, finding_id: f.id, event: "reopened", payload: { fact_key: f.fact_key } })),
      )
    }

    await service.from("case_fact_reconcile_runs").update({ status: "completed", completed_at: now }).eq("id", runId)
    return { runId, findings: (inserted as StoredFindingRow[]).map(toCurrent), documentsProcessing, documents, ticked, methods }
  } catch (error) {
    // Scrubbed: a document's values (record lines with device references and IP addresses) never reach the logs.
    log.error("Fact reconciliation failed", { caseId, runId, error: safeErrorText(error) })
    if (answered.length) {
      const { error: keepError } = await service.from("case_fact_candidates").insert(
        answered.map(({ key, answer, source }) => ({
          case_id: caseId,
          run_id: runId,
          fact_key: SAVED_ANSWER,
          value: { key, answer },
          source_type: source.sourceType,
          source_ref: { sourceKey: source.sourceKey },
          model,
          prompt_version: extraction.version,
        })),
      )
      if (keepError) log.error("Could not keep what a failed run read", { caseId, runId })
    }
    await service
      .from("case_fact_reconcile_runs")
      .update({ status: "failed", error_code: "reconcile_failed", completed_at: new Date().toISOString() })
      .eq("id", runId)
    if (error instanceof ModelBudgetExceeded) throw new FactsPausedError("Daily model budget reached")
    if (error instanceof ModelServiceUnavailable) throw new FactsServiceUnavailableError("AI service unavailable")
    if (error instanceof Error && /timed out|timeout/i.test(error.message)) throw new FactsTimedOutError("Fact reading timed out")
    if (error instanceof PaymentsMissingError) throw new FactsUnavailableError(error.message)
    throw error instanceof FactsUnavailableError ? error : new FactsUnavailableError("Fact reconciliation failed")
  }
}
