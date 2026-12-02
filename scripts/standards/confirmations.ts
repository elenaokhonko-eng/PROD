// A person's confirmations of the standards corpus, kept in the repo and tied to the exact content they cover.
//
// The loader and the seed step only write drafts. Verifying a version, reviewing what rests on it and approving a
// statement are a person's steps; this file reads their record (supabase/standards/confirmations/*.json), checks it
// still covers what the repo holds, and works out what can be applied to a database and what is still waiting.
//
// A record names content by hash: a version by its source file and the hashes of all its clauses, a statement by
// its wording. When the manifest or the seed changes, the record no longer covers it and is reported as stale; it
// is never applied to different content.

import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import type { Manifest } from "./manifest.ts"
import { isStatementNotInUse, isTermRequestNotInUse, type NotInUse, type RuleCitation, type SeedStatement, type SeedTermRequest } from "./seeds.ts"
import { sha256Hex } from "./segment.ts"

export const CONFIRMATIONS_DIR = "supabase/standards/confirmations"
export const REVIEW_OUTCOMES = ["unchanged", "reworded", "retired"] as const
export type ReviewOutcome = (typeof REVIEW_OUTCOMES)[number]

/** "The stored text matches the source and the dates are right", for one manifest as it stood. */
export interface VersionConfirmation {
  manifest: string
  content_sha256: string
  clauses_sha256: string
  note?: string | null
}

/** One statement checked against one version's wording of the clauses it rests on. */
export interface StatementReview {
  manifest: string
  statement_key: string
  revision: number
  text_sha256: string
  outcome: ReviewOutcome
  note?: string | null
}

/** One server rule checked against one version's wording of the clauses it cites. */
export interface RuleReview {
  manifest: string
  rule_id: string
  outcome: ReviewOutcome
  note?: string | null
}

/** A statement approved as written, to print for dates on which the wording read on clauses_as_of is in force. */
export interface StatementApproval {
  statement_key: string
  revision: number
  text_sha256: string
  clauses_as_of: string
}

/** What a bank's terms say for one request (C-2, step 1), with the clauses the person read. */
export interface TermConfirmation {
  institution: string
  product: string
  purpose: string
  /** termRequestSha256 of the request as it stood. */
  request_sha256: string
  outcome: TermOutcome
  /** The term the clauses define or use; null when the outcome is not_used. */
  term?: string | null
  /** The clauses read, which become the request's clauses. Empty only where no clause was found. */
  clauses: Array<{ manifest: string; clause_key: string; text_sha256: string }>
  wallet_waiting_period_stated?: boolean | null
  wallet_waiting_period_hours?: number | null
  wallet_authentication_required?: string | null
  wallet_applies_from?: string | null
  note?: string | null
}

/** One confirmed request checked against one version of its document (C-2, step 2). */
export interface TermReview {
  manifest: string
  institution: string
  product: string
  purpose: string
  /** The version's clausesSha256, as reviewed. */
  clauses_sha256: string
  outcome: ReviewOutcome
  note?: string | null
}

export const TERM_OUTCOMES = ["defines", "uses_undefined", "not_used"] as const
export type TermOutcome = (typeof TERM_OUTCOMES)[number]
const WALLET_AUTHENTICATION = ["sms_otp", "in_app", "digital_token", "not_known", "none_stated"]

export interface ConfirmationFile {
  $comment?: string
  /** Who checked. Recorded as verified_by, reviewed_by and approved_by. */
  by: string
  /** When they checked, with an offset, e.g. 2026-11-25T17:40:00+08:00. Recorded as it is, never "now". */
  at: string
  versions?: VersionConfirmation[]
  statement_reviews?: StatementReview[]
  rule_reviews?: RuleReview[]
  statements?: StatementApproval[]
  term_confirmations?: TermConfirmation[]
  term_reviews?: TermReview[]
}

export interface NamedManifest {
  file: string
  manifest: Manifest
}

/** One hash for every clause a version holds: its keys and text hashes, in key order. */
export function clausesSha256(manifest: Manifest): string {
  return sha256Hex(manifest.clauses.map((c) => `${c.clause_key}:${c.text_sha256}`).sort().join("\n"))
}

export function statementTextSha256(text: string): string {
  return sha256Hex(text)
}

/** One hash for what a term request asks: the document, how clauses are chosen, and whether they are quoted. */
export function termRequestSha256(r: Pick<SeedTermRequest, "document_key" | "selector" | "quote_mode">): string {
  return sha256Hex(JSON.stringify([r.document_key, r.selector, r.quote_mode]))
}

const termName = (t: { institution: string; product: string; purpose: string }) => `${t.institution}/${t.product}/${t.purpose}`

export function readConfirmations(dir = CONFIRMATIONS_DIR): Array<ConfirmationFile & { file: string }> {
  let files: string[]
  try {
    files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort()
  } catch {
    return []
  }
  return files.map((file) => ({ ...(JSON.parse(readFileSync(join(dir, file), "utf8")) as ConfirmationFile), file }))
}

const SHA = /^[0-9a-f]{64}$/
const AT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/
const DATE = /^\d{4}-\d{2}-\d{2}$/

/** Shape only: what a record must hold before it is compared with the repo. */
export function validateConfirmationFile(f: ConfirmationFile & { file: string }): string[] {
  const errors: string[] = []
  const bad = (message: string) => errors.push(`${f.file}: ${message}`)
  if (typeof f.by !== "string" || !f.by.trim()) bad("by is missing")
  if (typeof f.at !== "string" || !AT.test(f.at) || Number.isNaN(Date.parse(f.at))) bad("at must be a date and time with an offset")
  for (const v of f.versions ?? []) {
    if (!v.manifest || !SHA.test(v.content_sha256 ?? "") || !SHA.test(v.clauses_sha256 ?? "")) bad(`version ${v.manifest ?? "?"}: manifest, content_sha256 and clauses_sha256 are required`)
  }
  for (const r of f.statement_reviews ?? []) {
    if (!r.manifest || !r.statement_key || !Number.isInteger(r.revision) || !SHA.test(r.text_sha256 ?? "")) bad(`statement review ${r.statement_key ?? "?"}: manifest, statement_key, revision and text_sha256 are required`)
    if (!REVIEW_OUTCOMES.includes(r.outcome)) bad(`statement review ${r.statement_key}: outcome must be one of ${REVIEW_OUTCOMES.join(", ")}`)
  }
  for (const r of f.rule_reviews ?? []) {
    if (!r.manifest || !r.rule_id) bad(`rule review ${r.rule_id ?? "?"}: manifest and rule_id are required`)
    if (!REVIEW_OUTCOMES.includes(r.outcome)) bad(`rule review ${r.rule_id}: outcome must be one of ${REVIEW_OUTCOMES.join(", ")}`)
  }
  for (const s of f.statements ?? []) {
    if (!s.statement_key || !Number.isInteger(s.revision) || !SHA.test(s.text_sha256 ?? "") || !DATE.test(s.clauses_as_of ?? "")) bad(`statement ${s.statement_key ?? "?"}: statement_key, revision, text_sha256 and clauses_as_of are required`)
  }
  for (const t of f.term_confirmations ?? []) {
    const name = `term request ${termName(t)}`
    if (!t.institution || !t.product || !t.purpose || !SHA.test(t.request_sha256 ?? "") || !Array.isArray(t.clauses)) {
      bad(`${name}: institution, product, purpose, request_sha256 and clauses are required`)
      continue
    }
    if (!TERM_OUTCOMES.includes(t.outcome)) bad(`${name}: outcome must be one of ${TERM_OUTCOMES.join(", ")}`)
    if (t.outcome !== "not_used" && !t.term?.trim()) bad(`${name}: a term is required unless the outcome is not_used`)
    if (!t.clauses.length && (t.outcome !== "not_used" || t.purpose === "wallet_provisioning")) bad(`${name}: names no clause that was read`)
    if (t.clauses.some((c) => !c.manifest || !c.clause_key || !SHA.test(c.text_sha256 ?? ""))) bad(`${name}: each clause needs manifest, clause_key and text_sha256`)
    if (t.purpose === "wallet_provisioning") {
      const auth = t.wallet_authentication_required
      if (typeof t.wallet_waiting_period_stated !== "boolean" || !auth) bad(`${name}: wallet_waiting_period_stated and wallet_authentication_required are required`)
      else if (!WALLET_AUTHENTICATION.includes(auth)) bad(`${name}: wallet_authentication_required must be one of ${WALLET_AUTHENTICATION.join(", ")}`)
      if ((t.wallet_waiting_period_stated === true) !== (typeof t.wallet_waiting_period_hours === "number")) bad(`${name}: wallet_waiting_period_hours is given exactly when a waiting period is stated`)
    }
  }
  for (const r of f.term_reviews ?? []) {
    const name = `term review ${termName(r)}`
    if (!r.manifest || !r.institution || !r.product || !r.purpose || !SHA.test(r.clauses_sha256 ?? "")) bad(`${name}: manifest, institution, product, purpose and clauses_sha256 are required`)
    if (!REVIEW_OUTCOMES.includes(r.outcome)) bad(`${name}: outcome must be one of ${REVIEW_OUTCOMES.join(", ")}`)
  }
  return errors
}

/** A term request as confirmed, to be written onto its row. */
export interface PlannedTerm {
  institution: string
  product: string
  purpose: string
  document_key: string
  outcome: TermOutcome
  term: string | null
  clauseKeys: string[]
  clauses: Array<{ clause_key: string; text_sha256: string }>
  wallet: { waiting_period_stated: boolean | null; waiting_period_hours: number | null; authentication_required: string | null; applies_from: string | null } | null
  by: string
  at: string
}

export interface PlannedReview {
  kind: "statement" | "rule" | "term"
  /** statement_key, rule_id, or institution/product/purpose */
  id: string
  revision: number | null
  text_sha256: string | null
  outcome: ReviewOutcome
  by: string
  at: string
  note: string | null
  /** The version's hashes of the clauses the dependant rests on. */
  clause_text_sha256: string[]
}

export interface PlannedVersion {
  file: string
  manifest: Manifest
  by: string
  at: string
  note: string | null
  /** The clauses that differ from the confirmed version before it; every clause for a document's first one. */
  changedKeys: string[]
  reviews: PlannedReview[]
  /** What the database will ask for and no record gives yet. Empty means the version can be verified. */
  waitingOn: string[]
}

export interface PlannedApproval {
  statement: SeedStatement
  by: string
  at: string
  clauses_as_of: string
  text_sha256: string
  /** Empty means the statement can be approved. */
  waitingOn: string[]
}

export interface ConfirmationPlan {
  /** Malformed records, and records that contradict each other. Nothing is applied while there are any. */
  errors: string[]
  /** Records whose content has changed since: they cover nothing now and are skipped. */
  stale: string[]
  versions: PlannedVersion[]
  approvals: PlannedApproval[]
  terms: PlannedTerm[]
  /** Set aside by the platform: shown with the plan, never written as a review. */
  notInUse?: NotInUse
}

function byDateThenFile(a: NamedManifest, b: NamedManifest): number {
  const x = a.manifest.version.effective_from ?? ""
  const y = b.manifest.version.effective_from ?? ""
  return x < y ? -1 : x > y ? 1 : a.file < b.file ? -1 : 1
}

/**
 * What the records allow. A version is ready when it is confirmed and every statement and server rule that rests on
 * a clause it changes has a review for it; that is what the database's own check asks for. A statement is ready when
 * every clause it rests on is held by a ready version in force on clauses_as_of.
 */
export function planConfirmations(input: {
  files: Array<ConfirmationFile & { file: string }>
  manifests: NamedManifest[]
  statements: SeedStatement[]
  citations: RuleCitation[]
  termRequests?: SeedTermRequest[]
  notInUse?: NotInUse
}): ConfirmationPlan {
  const errors = input.files.flatMap(validateConfirmationFile)
  const stale: string[] = []
  // Nothing can be recorded for what is not in use: remove its line from the register first.
  const { notInUse } = input
  const setAside = (file: string, label: string) => errors.push(`${file}: ${label} is not in use: nothing can be recorded for it`)
  for (const f of input.files) {
    for (const t of [...(f.term_confirmations ?? []), ...(f.term_reviews ?? [])]) {
      if (isTermRequestNotInUse(notInUse, t)) setAside(f.file, `term request ${termName(t)}`)
    }
    for (const s of [...(f.statement_reviews ?? []), ...(f.statements ?? [])]) {
      if (isStatementNotInUse(notInUse, s)) setAside(f.file, `statement ${s.statement_key} r${s.revision}`)
    }
  }
  if (errors.length) return { errors, stale, versions: [], approvals: [], terms: [], notInUse }

  const manifestByFile = new Map(input.manifests.map((m) => [m.file, m]))
  const statementByKey = new Map(input.statements.map((s) => [`${s.statement_key} r${s.revision}`, s]))
  const ruleIds = new Set(input.citations.map((c) => c.rule_id))
  // Confirmed versions, one per manifest.
  const confirmed = new Map<string, { by: string; at: string; note: string | null }>()
  for (const f of input.files) {
    for (const v of f.versions ?? []) {
      const named = manifestByFile.get(v.manifest)
      if (!named) {
        stale.push(`${f.file}: version ${v.manifest}: no such manifest`)
        continue
      }
      if (named.manifest.version.content_sha256 !== v.content_sha256 || clausesSha256(named.manifest) !== v.clauses_sha256) {
        stale.push(`${f.file}: version ${v.manifest}: the manifest has changed since it was confirmed`)
        continue
      }
      const before = confirmed.get(v.manifest)
      if (before && (before.by !== f.by || before.at !== f.at)) {
        errors.push(`${f.file}: version ${v.manifest} is confirmed twice, by ${before.by} at ${before.at} and by ${f.by} at ${f.at}`)
        continue
      }
      confirmed.set(v.manifest, { by: f.by, at: f.at, note: v.note ?? null })
    }
  }

  // Reviews, by version and dependant.
  const reviews = new Map<string, PlannedReview>()
  const reviewKey = (manifest: string, kind: string, id: string, revision: number | null) => `${manifest}|${kind}|${id}|${revision ?? ""}`
  const addReview = (file: string, manifest: string, review: Omit<PlannedReview, "clause_text_sha256">, label: string) => {
    const key = reviewKey(manifest, review.kind, review.id, review.revision)
    const before = reviews.get(key)
    if (before && (before.outcome !== review.outcome || before.by !== review.by || before.at !== review.at)) {
      errors.push(`${file}: ${label} is reviewed twice for ${manifest}, with different results`)
      return
    }
    reviews.set(key, { ...review, clause_text_sha256: [] })
  }
  for (const f of input.files) {
    for (const r of f.statement_reviews ?? []) {
      const label = `statement ${r.statement_key} r${r.revision}`
      const statement = statementByKey.get(`${r.statement_key} r${r.revision}`)
      if (!manifestByFile.has(r.manifest) || !statement) {
        stale.push(`${f.file}: ${label} for ${r.manifest}: no such ${statement ? "manifest" : "statement"}`)
      } else if (statementTextSha256(statement.text) !== r.text_sha256) {
        stale.push(`${f.file}: ${label} for ${r.manifest}: the statement's wording has changed since it was reviewed`)
      } else {
        addReview(f.file, r.manifest, { kind: "statement", id: r.statement_key, revision: r.revision, text_sha256: r.text_sha256, outcome: r.outcome, by: f.by, at: f.at, note: r.note ?? null }, label)
      }
    }
    for (const r of f.rule_reviews ?? []) {
      const label = `rule ${r.rule_id}`
      if (!manifestByFile.has(r.manifest) || !ruleIds.has(r.rule_id)) {
        stale.push(`${f.file}: ${label} for ${r.manifest}: no such ${ruleIds.has(r.rule_id) ? "manifest" : "rule"}`)
      } else {
        addReview(f.file, r.manifest, { kind: "rule", id: r.rule_id, revision: null, text_sha256: null, outcome: r.outcome, by: f.by, at: f.at, note: r.note ?? null }, label)
      }
    }
  }

  // Bank term requests: what was confirmed (still covering the request and the clauses read), then its reviews.
  const requests = input.termRequests ?? []
  const requestByName = new Map(requests.map((r) => [termName(r), r]))
  const terms = new Map<string, PlannedTerm>()
  const seenTerms = new Map<string, string>()
  for (const f of input.files) {
    for (const t of f.term_confirmations ?? []) {
      const name = termName(t)
      const request = requestByName.get(name)
      if (!request) {
        stale.push(`${f.file}: term request ${name}: no such request`)
        continue
      }
      const record = JSON.stringify([f.by, f.at, t.outcome, t.term ?? null, t.clauses])
      const before = seenTerms.get(name)
      if (before) {
        if (before !== record) errors.push(`${f.file}: term request ${name} is confirmed twice, with different results`)
        continue
      }
      seenTerms.set(name, record)
      if (termRequestSha256(request) !== t.request_sha256) {
        stale.push(`${f.file}: term request ${name}: the request has changed since it was confirmed`)
        continue
      }
      const changed = t.clauses.filter((c) => {
        const m = manifestByFile.get(c.manifest)?.manifest
        return m?.document.document_key !== request.document_key || m.clauses.find((x) => x.clause_key === c.clause_key)?.text_sha256 !== c.text_sha256
      })
      if (changed.length) {
        for (const c of changed) stale.push(`${f.file}: term request ${name}: clause ${c.clause_key} of ${c.manifest} has changed since it was read`)
        continue
      }
      terms.set(name, {
        institution: t.institution, product: t.product, purpose: t.purpose, document_key: request.document_key,
        outcome: t.outcome, term: t.outcome === "not_used" ? null : t.term ?? null,
        clauseKeys: [...new Set(t.clauses.map((c) => c.clause_key))],
        clauses: t.clauses.map((c) => ({ clause_key: c.clause_key, text_sha256: c.text_sha256 })),
        wallet: t.purpose === "wallet_provisioning"
          ? {
            waiting_period_stated: t.wallet_waiting_period_stated ?? null, waiting_period_hours: t.wallet_waiting_period_hours ?? null,
            authentication_required: t.wallet_authentication_required ?? null, applies_from: t.wallet_applies_from ?? null,
          }
          : null,
        by: f.by, at: f.at,
      })
    }
  }
  for (const f of input.files) {
    for (const r of f.term_reviews ?? []) {
      const name = termName(r)
      const named = manifestByFile.get(r.manifest)
      if (!named || !requestByName.has(name)) {
        stale.push(`${f.file}: term request ${name} for ${r.manifest}: no such ${named ? "request" : "manifest"}`)
      } else if (clausesSha256(named.manifest) !== r.clauses_sha256) {
        stale.push(`${f.file}: term request ${name} for ${r.manifest}: the manifest has changed since it was reviewed`)
      } else {
        addReview(f.file, r.manifest, { kind: "term", id: name, revision: null, text_sha256: null, outcome: r.outcome, by: f.by, at: f.at, note: r.note ?? null }, `term request ${name}`)
      }
    }
  }

  // Versions in the order they come into force, so each is compared with the confirmed one before it.
  const versions: PlannedVersion[] = []
  const previousByDocument = new Map<string, Manifest>()
  for (const named of [...input.manifests].sort(byDateThenFile)) {
    const who = confirmed.get(named.file)
    if (!who) continue
    const m = named.manifest
    const before = previousByDocument.get(m.document.document_key)
    const oldHashes = new Map((before?.clauses ?? []).map((c) => [c.clause_key, c.text_sha256]))
    const newHashes = new Map(m.clauses.map((c) => [c.clause_key, c.text_sha256]))
    const changed = new Set<string>()
    for (const [key, hash] of newHashes) if (oldHashes.get(key) !== hash) changed.add(key)
    for (const key of oldHashes.keys()) if (!newHashes.has(key)) changed.add(key)

    const planned: PlannedReview[] = []
    const waitingOn: string[] = []
    if (!m.version.effective_from) waitingOn.push("an in-force date (the manifest has none, and a version cannot be verified without one)")
    const hashesFor = (keys: string[]) => keys.filter((k) => newHashes.has(k)).sort().map((k) => newHashes.get(k)!)
    for (const s of input.statements) {
      if (isStatementNotInUse(notInUse, s)) continue
      const review = reviews.get(reviewKey(named.file, "statement", s.statement_key, s.revision))
      if (review) planned.push({ ...review, clause_text_sha256: hashesFor(s.clause_keys) })
      // A card scheme statement counts for an edition only where it was reviewed against that edition (C-1), so every
      // edition that holds its clauses waits on it, whether or not it changes them.
      else if (s.clause_keys.some((k) => (s.framework === "scheme" ? newHashes.has(k) || changed.has(k) : changed.has(k)))) {
        waitingOn.push(`statement ${s.statement_key} r${s.revision}`)
      }
    }
    const citedByRule = new Map<string, string[]>()
    for (const c of input.citations) citedByRule.set(c.rule_id, [...(citedByRule.get(c.rule_id) ?? []), c.clause_key])
    for (const [ruleId, keys] of [...citedByRule].sort()) {
      const review = reviews.get(reviewKey(named.file, "rule", ruleId, null))
      if (review) planned.push({ ...review, clause_text_sha256: hashesFor(keys) })
      else if (keys.some((k) => changed.has(k))) waitingOn.push(`rule ${ruleId}`)
    }
    for (const request of requests) {
      if (request.document_key !== m.document.document_key || isTermRequestNotInUse(notInUse, request)) continue
      const name = termName(request)
      const term = terms.get(name)
      const review = reviews.get(reviewKey(named.file, "term", name, null))
      // The database's own rule: a request that names its clauses is asked again only where one of them changes; one
      // that chooses by tag (nothing confirmed, or no clause found) is asked for every change.
      const keys = term?.clauseKeys.length ? term.clauseKeys : "clause_keys" in request.selector ? request.selector.clause_keys : null
      const asked = keys ? keys.some((k) => changed.has(k)) : changed.size > 0
      if (review && term) planned.push({ ...review, clause_text_sha256: hashesFor(keys ?? []) })
      else if (review) waitingOn.push(`term request ${name} (not confirmed)`)
      else if (asked) waitingOn.push(`term request ${name}`)
    }
    versions.push({ file: named.file, manifest: m, by: who.by, at: who.at, note: who.note, changedKeys: [...changed].sort(), reviews: planned, waitingOn })
    if (!waitingOn.length) previousByDocument.set(m.document.document_key, m)
  }

  // Approvals: every clause must be in a ready version in force on clauses_as_of.
  const ready = versions.filter((v) => !v.waitingOn.length)
  const approvals: PlannedApproval[] = []
  const seen = new Set<string>()
  for (const f of input.files) {
    for (const a of f.statements ?? []) {
      const label = `statement ${a.statement_key} r${a.revision}`
      const statement = statementByKey.get(`${a.statement_key} r${a.revision}`)
      if (!statement) {
        stale.push(`${f.file}: ${label}: no such statement`)
        continue
      }
      if (statementTextSha256(statement.text) !== a.text_sha256) {
        stale.push(`${f.file}: ${label}: the statement's wording has changed since it was approved`)
        continue
      }
      if (seen.has(label)) {
        errors.push(`${f.file}: ${label} is approved twice`)
        continue
      }
      seen.add(label)
      const waitingOn: string[] = []
      for (const key of statement.clause_keys) {
        const document = key.split("/")[0]
        const holds = ready.some((v) =>
          v.manifest.document.document_key === document &&
          v.manifest.clauses.some((c) => c.clause_key === key && (c.effective_from_override ?? v.manifest.version.effective_from ?? "9999") <= a.clauses_as_of))
        if (!holds) waitingOn.push(`${key} (no verified version of ${document} holds it on ${a.clauses_as_of})`)
      }
      approvals.push({ statement, by: f.by, at: f.at, clauses_as_of: a.clauses_as_of, text_sha256: a.text_sha256, waitingOn })
    }
  }
  return { errors, stale, versions, approvals, terms: [...terms.values()], notInUse }
}

/** The plan in words, for the person who made the records. */
export function describePlan(plan: ConfirmationPlan): string {
  const lines: string[] = []
  for (const e of plan.errors) lines.push(`ERROR  ${e}`)
  for (const s of plan.stale) lines.push(`STALE  ${s}`)
  for (const t of plan.terms) lines.push(`READY  term request ${termName(t)}: confirmed by ${t.by} at ${t.at}`)
  for (const v of plan.versions) {
    const name = `${v.manifest.document.document_key}, ${v.manifest.version.version_label}`
    if (v.waitingOn.length) lines.push(`WAIT   ${name}: text confirmed by ${v.by}; waiting on ${v.waitingOn.length}: ${v.waitingOn.join("; ")}`)
    else lines.push(`READY  ${name}: verified by ${v.by} at ${v.at}, with ${v.reviews.length} review(s)`)
  }
  for (const a of plan.approvals) {
    const name = `${a.statement.statement_key} r${a.statement.revision}`
    if (a.waitingOn.length) lines.push(`WAIT   statement ${name}: waiting on ${a.waitingOn.join("; ")}`)
    else lines.push(`READY  statement ${name}: approved by ${a.by} at ${a.at}, as of ${a.clauses_as_of}`)
  }
  if (!lines.length) lines.push("No confirmations recorded.")
  if (plan.notInUse) {
    const mark = `marked by the platform on ${plan.notInUse.marked_on}; no review recorded`
    for (const t of plan.notInUse.term_requests) lines.push(`NOT IN USE  term request ${termName(t)}: ${mark}`)
    for (const s of plan.notInUse.statements) lines.push(`NOT IN USE  statement ${s.statement_key} r${s.revision}: ${mark}`)
  }
  return lines.join("\n")
}
