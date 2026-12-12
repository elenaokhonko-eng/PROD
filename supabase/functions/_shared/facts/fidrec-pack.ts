// The FIDReC pack (S$188): the case for FIDReC's case officer, written in the third person from the confirmed "fidrec"
// facts (stage2-plan §3a, milestone 3; design C4). Built like the bank pack (bank-pack.ts): the model writes the summary,
// each side's position and the arguments for each side, each argument tied to evidence IDs from the index below; the
// rest is built here from the confirmed facts. The same ladder (summary-ladder.ts produceChecked) checks, repairs,
// regenerates once, and otherwise uses fixed wording. Shared by run_fidrec_pack_v1 and its tests.

import { EVIDENCE_RULES, type EvidenceItem, isEvidenceItem } from "../evidence-minimums.ts";
import { APPROVED } from "./approved-wording.ts";
import { differenceNote } from "./difference.ts";
import { formatDate, formatMoney } from "./display.ts";
import { DOCUMENT_CONFIDENCE_THRESHOLD } from "./extraction.ts";
import { COMPLAINANT_ITEM_LABELS, DOCUMENT_LABELS, documentsShowing, type EvidenceFinding, evidenceLists, labelInPackVoice, CREDIT_BUREAU_REPORT_SUGGESTION, POLICE_REPLY_SUGGESTION, POLICE_REPLY_SUGGESTION_PACK, suggestsCreditBureauReport } from "./free-sections.ts";
import { isCreditBureauReportType } from "./rules/dispute-charges-checks.ts";
import { creditLimitLine, remedyLines } from "./remedy.ts";
import type { ChargeOnDisputedAmount } from "./update/contract.ts";
import { type AccountType, type BankReply, FACT_LABELS, type FactKey, type Instrument, type Money, type ReportedEvent, type Transaction } from "./keys.ts";
import { ACCOUNT_SENTENCE_RULE, moneyTakenFrom, withAccountSentence, givenWords, keepingGivenWords, theInstitution, withCapitalComplainant, withoutAccountFact } from "./pack-voice.ts";
import { appliesToCase, appliesToLabel, instrumentsOf } from "./rules/instrument-scope.ts";
import { type FidrecPackCheck, fidrecPackCheck, FIDREC_RULES } from "./rules/fidrec.ts";
import { FINAL_REPLY_EXPIRED_NOTE } from "./recommend.ts";
import { assessSrf, type SrfAssessment, srfAssessmentText, srfFactsFromSnapshot } from "./rules/srf.ts";
import { bankPackTransactions, paymentTimelineItem, withDisplayDates } from "./bank-pack.ts";
import { buildTier0Input, SRF_VERDICT, TIER0_EXTRA_DATES, type Tier0Finding } from "./tier0.ts";
import { addMonths, normaliseDate } from "./normalise.ts";
import { factsForModel, isServerOnlyDocument, redactServerOnly, withoutDeviceAnswers } from "./update/model-guard.ts";
import type { PinnedCitation, PinnedStatement, PrintedSection, RenderedUpdate } from "./update/render.ts";
import { POLICE_REPLY_DOCUMENT_TYPE, POLICE_REPLY_EVIDENCE_TYPE } from "./update/contract.ts";
import {
  DATE_PATTERN,
  MONEY_PATTERN,
  type OutputFailure,
  referencesMentioned,
  type SnapshotFacts,
  validateOutput,
  type ValidateOptions,
} from "./validate-output.ts";

export const FIDREC_PACK_VERSION = "fidrec_pack_v1";
export const FIDREC_PACK_MIN_WORDS = 250;
export const FIDREC_PACK_MAX_WORDS = 1_600;
// The letter text the model may quote is capped: the institution's position needs the reasons, not the whole file.

// Amounts FIDReC's rules put in the text (the S$50 fee, the S$150,000 award cap).
const RULE_AMOUNTS = [FIDREC_RULES.adjudicationFeeSgd.individual, FIDREC_RULES.awardCapSgd.value];

export function fidrecPackChecks(extraDates: string[], documents: DocumentQuotables = EMPTY_QUOTABLES): ValidateOptions {
  return {
    extraAmounts: [...RULE_AMOUNTS, ...documents.amounts],
    extraDates: [...TIER0_EXTRA_DATES, ...extraDates, ...documents.dates],
    extraReferences: documents.references,
    thirdPerson: true,
    forbidden: [{ pattern: SRF_VERDICT, detail: "the rules section is written by the server" }],
    userFacing: { minWords: FIDREC_PACK_MIN_WORDS, maxWords: FIDREC_PACK_MAX_WORDS },
  };
}

export interface FidrecArgument {
  text: string;
  evidence_ids: string[];
  /** Only with the update's sections on (FIDREC_UPDATE_SECTIONS_ENABLED; brief 4h): the clause IDs (R…) it cites. */
  clause_ids?: string[];
}

/** A duty the institution had, from a retrieved clause (R1…), set against what the evidence (E1…) shows. */
export interface FidrecDuty {
  text: string;
  clause_ids: string[];
  evidence_ids: string[];
}

/** The parts the model writes. */
export interface FidrecPackProse {
  title: string;
  executive_summary: string;
  claimant_position: string;
  institution_position: string;
  arguments_for_claimant: FidrecArgument[];
  arguments_for_institution: FidrecArgument[];
  institution_duties: FidrecDuty[];
}

function parseDuties(value: unknown): FidrecDuty[] {
  if (!Array.isArray(value)) return [];
  const ids = (v: unknown) =>
    Array.isArray(v) ? [...new Set(v.filter((id): id is string => typeof id === "string").map((id) => id.trim().toUpperCase()))] : [];
  return value.flatMap((item) => {
    const row = (item ?? {}) as Record<string, unknown>;
    const text = typeof row.text === "string" ? row.text.trim() : "";
    return text ? [{ text, clause_ids: ids(row.clause_ids), evidence_ids: ids(row.evidence_ids) }] : [];
  });
}

function parseArguments(value: unknown, clauseIds = false): FidrecArgument[] | null {
  if (!Array.isArray(value)) return null;
  const out: FidrecArgument[] = [];
  const idList = (v: unknown) =>
    [...new Set((Array.isArray(v) ? v.filter((id): id is string => typeof id === "string") : []).map((id) => id.trim().toUpperCase()))];
  for (const item of value) {
    const row = (item ?? {}) as Record<string, unknown>;
    const text = typeof row.text === "string" ? row.text.trim() : "";
    if (!text) continue;
    const ids = Array.isArray(row.evidence_ids) ? row.evidence_ids.filter((id): id is string => typeof id === "string") : [];
    const argument: FidrecArgument = { text, evidence_ids: [...new Set(ids.map((id) => id.trim().toUpperCase()))] };
    if (clauseIds) argument.clause_ids = idList(row.clause_ids);
    out.push(argument);
  }
  return out;
}

/** With `{ clauseIds: true }` (the update's sections on) each argument also keeps the clause IDs it cites. */
export function parseFidrecPackProse(parsed: unknown, options: { clauseIds?: boolean } = {}): FidrecPackProse | null {
  const row = (parsed ?? {}) as Record<string, unknown>;
  const text = (key: string) => (typeof row[key] === "string" ? (row[key] as string).trim() : "");
  const forClaimant = parseArguments(row.arguments_for_claimant, options.clauseIds === true);
  const forInstitution = parseArguments(row.arguments_for_institution, options.clauseIds === true);
  const prose = {
    title: text("title"),
    executive_summary: text("executive_summary"),
    claimant_position: text("claimant_position"),
    institution_position: text("institution_position"),
  };
  if (!prose.title || !prose.executive_summary || !prose.claimant_position || !prose.institution_position) return null;
  if (!forClaimant?.length || !forInstitution) return null;
  return {
    ...prose,
    arguments_for_claimant: forClaimant,
    arguments_for_institution: forInstitution,
    institution_duties: parseDuties(row.institution_duties),
  };
}

export const mapFidrecPackProse = (prose: FidrecPackProse, fn: (text: string) => string): FidrecPackProse => ({
  title: fn(prose.title),
  executive_summary: fn(prose.executive_summary),
  claimant_position: fn(prose.claimant_position),
  institution_position: fn(prose.institution_position),
  arguments_for_claimant: prose.arguments_for_claimant.map((a) => ({ ...a, text: fn(a.text) })),
  arguments_for_institution: prose.arguments_for_institution.map((a) => ({ ...a, text: fn(a.text) })),
  institution_duties: prose.institution_duties.map((d) => ({ ...d, text: fn(d.text) })),
});

export const fidrecPackTexts = (prose: FidrecPackProse) => [
  prose.title,
  prose.executive_summary,
  prose.claimant_position,
  prose.institution_position,
  ...prose.arguments_for_claimant.map((a) => a.text),
  ...prose.arguments_for_institution.map((a) => a.text),
];

export const MAX_ARGUMENTS_PER_SIDE = 12;
export const MAX_DUTIES = 10;

/** Item 20: a longer list is rewritten by the AI, never cut. */
export function listLengthFailures(prose: FidrecPackProse): OutputFailure[] {
  const failures: OutputFailure[] = [];
  for (const [name, list, max] of [
    ["points for the Complainant", prose.arguments_for_claimant, MAX_ARGUMENTS_PER_SIDE],
    ["points for the institution", prose.arguments_for_institution, MAX_ARGUMENTS_PER_SIDE],
    ["institution duties", prose.institution_duties, MAX_DUTIES],
  ] as const) {
    if (list.length > max) failures.push({ check: "length", detail: `${list.length} ${name}; write at most ${max}, keeping everything that matters` });
  }
  return failures;
}

/** Every argument cites at least one evidence ID, and only IDs from the index (design: arguments tied to evidence). */
export function evidenceIdFailures(prose: FidrecPackProse, index: readonly EvidenceIndexEntry[]): OutputFailure[] {
  const known = new Set(index.map((e) => e.id));
  const failures: OutputFailure[] = [];
  for (const argument of [...prose.arguments_for_claimant, ...prose.arguments_for_institution, ...prose.institution_duties]) {
    const unknown = argument.evidence_ids.filter((id) => !known.has(id));
    if (unknown.length) failures.push({ check: "evidence_id_unknown", detail: `evidence IDs not in the index: ${unknown.join(", ")}` });
    if (known.size && !argument.evidence_ids.length) {
      failures.push({ check: "citation_missing", detail: `argument without evidence IDs: ${argument.text.slice(0, 120)}` });
    }
  }
  return failures;
}

/** With the update's sections on: an argument cites only clause IDs the pack prints (R…). */
export function argumentClauseIdFailures(prose: FidrecPackProse, knownClauseIds: readonly string[]): OutputFailure[] {
  const known = new Set(knownClauseIds);
  return [...prose.arguments_for_claimant, ...prose.arguments_for_institution].flatMap((argument) => {
    const unknown = (argument.clause_ids ?? []).filter((id) => !known.has(id));
    return unknown.length ? [{ check: "reference" as const, detail: `clause IDs not in the pack: ${unknown.join(", ")}` }] : [];
  });
}

// The duties section may name the SRF, the E-Payments Guidelines and the MAS notices: that is its job. It may not
// decide the dispute: FIDReC does.
export const DUTY_CONCLUSION = /\b(?:is|was|are|were)\s+(?:therefore\s+)?liable\b|\bmust\s+(?:refund|reimburse|repay|compensate)\b|\bis entitled to (?:a )?(?:refund|reimbursement)\b/i;

/**
 * Clauses were given and the model set out no duty (requirements 4.8: 18 of 73 staging packs). A retry-once check
 * (Elena, 8 Dec 2026): the model is asked once more with this named; a second empty answer is delivered, and the pack
 * prints the approved "No duty could be set out" sentence. With no clause given there is nothing to ask for.
 */
export function dutiesMissing(prose: FidrecPackProse, clauses: readonly RegulatoryClause[]): OutputFailure[] {
  if (!clauses.length || prose.institution_duties.length) return [];
  return [{ check: "duties_missing", detail: `${clauses.length} clause(s) given, no duty set out` }];
}

export function dutyFailures(
  prose: FidrecPackProse,
  clauses: readonly RegulatoryClause[],
  facts: SnapshotFacts,
  options: ValidateOptions,
): OutputFailure[] {
  const known = new Set(clauses.map((c) => c.id));
  const failures: OutputFailure[] = [];
  for (const duty of prose.institution_duties) {
    const unknown = duty.clause_ids.filter((id) => !known.has(id));
    if (unknown.length) failures.push({ check: "clause_unknown", detail: `clause IDs not provided: ${unknown.join(", ")}` });
    if (!duty.clause_ids.length) failures.push({ check: "citation_missing", detail: `duty without a clause: ${duty.text.slice(0, 120)}` });
  }
  const texts = prose.institution_duties.map((d) => d.text);
  if (!texts.length) return failures;
  const dutyOptions: ValidateOptions = {
    ...options,
    forbidden: [{ pattern: DUTY_CONCLUSION, detail: "describe the duty and what the records show; FIDReC decides liability" }],
    userFacing: undefined,
  };
  return [...failures, ...validateOutput(texts, facts, dutyOptions)];
}

// ---------------------------------------------------------------------------------------------------------------
// Regulatory clauses (the regulatory_clauses table: SRF, E-Payments Guidelines, ABS Code, MAS notices)
// ---------------------------------------------------------------------------------------------------------------

export interface RegulatoryClause {
  /** R1, R2, … for the duties to cite. */
  id: string;
  source: string;
  clause_ref: string | null;
  title: string | null;
  text: string;
  /** The source document's issue and effective dates, which the duties may state (measured 20 Nov 2026: the model
   * cited the ABS safeguards' start date and the pack was refused). */
  dates: string[];
  /** The case's payments this clause covers, in plain words ("card payments", "all payments"; instrument-scope.ts). */
  applies_to: string;
}

export const CLAUSE_TEXT_MAX_CHARS = 1_500;

export function caseInstruments(facts: SnapshotFacts): Array<Instrument | null> {
  return instrumentsOf((facts.transactions?.value as Transaction[] | null) ?? []);
}

/** What the retrieval asks for: the institution's duties on the confirmed facts of this case, routed by payment kind
 * (brief v5 Phase 0b): a card-only case does not ask for the account duties (cooling-off, token alerts), which do not
 * apply to cards, and no case asks for a new-device trigger, which applies only to payment service providers. */
export function regulatoryQuery(facts: SnapshotFacts): string {
  const instruments = [...new Set(caseInstruments(facts).filter(Boolean))];
  const cardOnly = instruments.length > 0 && instruments.every((i) => i === "sg_card");
  const card = instruments.includes("sg_card");
  const parts = cardOnly
    ? ["Duties of a card issuer to a cardholder over disputed card payments: transaction alerts, reporting and blocking the card,",
      "the issuer's investigation, and the cardholder's liability for disputed card transactions."]
    : ["Duties of a bank or payment institution to protect customer accounts from unauthorised access, scams and fraud:",
      "authentication, digital token activation, cooling-off before high-risk activities, transaction and limit alerts,",
      "fraud surveillance and blocking of suspicious transactions, kill switch, handling of customer reports and disputes."];
  const scam = facts.scam_type?.value;
  if (Array.isArray(scam) && scam.length) parts.push(`Scam type: ${scam.join(", ")}.`);
  const channel = facts.phishing_channel?.value;
  if (typeof channel === "string") parts.push(`First contact by ${channel}.`);
  if (instruments.length) parts.push(`Payment types: ${instruments.join(", ")}.`);
  if (card && !cardOnly) parts.push("Card transactions: alerts, reporting and blocking the card, cardholder liability.");
  return parts.join(" ");
}

export function numberClauses(
  rows: ReadonlyArray<{ clause_ref: string | null; title: string | null; text_content: string; source: string; dates?: Array<string | null>; applies_to?: string }>,
): RegulatoryClause[] {
  return rows.map((row, i) => ({
    id: `R${i + 1}`,
    source: row.source,
    clause_ref: row.clause_ref,
    title: row.title,
    text: row.text_content.slice(0, CLAUSE_TEXT_MAX_CHARS),
    dates: (row.dates ?? []).filter((d): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)),
    applies_to: row.applies_to ?? "all payments",
  }));
}

/** The retrieval's filter (brief v5 Phase 0b): keep only clauses that apply to at least one of the case's payment
 * kinds, label each with the payments it covers, and keep the first `limit` in similarity order. */
export function routeClauses<T extends { clause_ref: string | null; title: string | null; text_content: string; source: string }>(
  rows: readonly T[],
  instruments: ReadonlyArray<Instrument | null>,
  limit: number,
): Array<T & { applies_to: string }> {
  return rows
    .filter((r) => appliesToCase({ source: r.source, title: r.title, clause_ref: r.clause_ref, text: r.text_content }, instruments))
    .slice(0, limit)
    .map((r) => ({ ...r, applies_to: appliesToLabel({ source: r.source, title: r.title, clause_ref: r.clause_ref, text: r.text_content }, instruments) }));
}

// ---------------------------------------------------------------------------------------------------------------
// Evidence index and the final reply
// ---------------------------------------------------------------------------------------------------------------

export interface EvidenceIndexEntry {
  /** E1, E2, … in the order the documents first support a confirmed fact. */
  id: string;
  documentId: string;
  /** The document's kind, never its file name (file names can carry other people's names; free-sections.ts). */
  label: string;
  facts: FactKey[];
}

type StoredSource = { sourceType?: string; sourceRef?: Record<string, unknown> };
type StoredValue = { value?: unknown; sources?: StoredSource[] };

function chosenValues(finding: Tier0Finding): StoredValue[] {
  const values = (finding.values ?? []) as StoredValue[];
  const r = finding.resolution as { kind?: string; index?: number; indices?: number[] } | null;
  if (!r || r.kind === "agreed" || r.kind === "acknowledged") return values.slice(0, 1);
  if (r.kind === "choice") return values[r.index ?? -1] ? [values[r.index ?? -1]] : [];
  if (r.kind === "choices") return (r.indices ?? []).map((i) => values[i]).filter(Boolean);
  return [];
}

// The evidence pipeline's document types (evidence_processed_v2), named by kind.
const EVIDENCE_KIND_LABELS: Record<string, string> = {
  PHISHING_EMAIL_COPY_OR_DESCRIPTION: "the scam message (uploaded)",
  // E-6.
  PAYMENT_ALERT_SCREENSHOTS: "screenshots of payment alerts (uploaded)",
  BANK_ACCOUNT_STATEMENT_SHOWING_TRANSACTIONS: "your bank statement (uploaded)",
  CREDIT_CARD_STATEMENT_SHOWING_TRANSACTIONS: "your card statement (uploaded)",
  SMS_LOG_ALL_TRANSACTION_NOTIFICATIONS: "your SMS alerts (uploaded)",
  SMS_LOG_TOKEN_BINDING_NOTIFICATIONS: "your SMS alerts (uploaded)",
  SMS_LOG_BANK_ACCOUNT_LIMIT_NOTIFICATIONS: "your SMS alerts (uploaded)",
  SMS_LOG_CREDIT_CARD_BLOCKING_NOTIFICATIONS: "your SMS alerts (uploaded)",
  BANK_SCAM_FRAUD_HOTLINE_CALL_LOG: "your call log with the bank (uploaded)",
  POLICE_REPORT_OF_FRAUD_SCAM: "your police report (uploaded)",
  TRANSACTIONS_DISPUTE_REPORT_RAISED_WITH_BANK: "your transaction dispute with the bank (uploaded)",
  BANK_DISPUTED_TRANSACTIONS_OFFICIAL_RESPONSE_COPY: "the bank's reply on the disputed transactions (uploaded)",
  BANK_SRF_INVESTIGATION_REPORT_OR_OFFICIAL_RESPONSE: "the bank's investigation reply (uploaded)",
  BANK_EMAILS_OR_COMMUNICATIONS_ADDITIONAL: "a letter or email from your bank (uploaded)",
  RAW_BANK_ACCOUNT_LOGIN_AND_IP_DATA: "the bank's login, device and IP records (uploaded)",
  TIMELINE_NOTES: "your timeline notes (uploaded)",
  CYBER_EXPERT_REPORT: "a technical expert's report (uploaded)",
  // CR-1: typed only with FIDREC_UPDATE_SECTIONS_ENABLED on; the same label as the facts extraction's police_reply.
  [POLICE_REPLY_EVIDENCE_TYPE]: DOCUMENT_LABELS[POLICE_REPLY_DOCUMENT_TYPE],
};

export interface CaseDocument {
  id: string;
  /** evidence_processed_v2's type, when known. */
  evidenceType: string | null;
  /** The pack evidence item the customer marked it as (evidence-minimums.ts), when known. */
  complainantItem?: string | null;
  text: string | null;
}

// A document counted only because the customer said what it is: the pack says so, not what the pipeline read it as
// (COMPLAINANT_ITEM_LABELS, shared with the evidence lists in free-sections.ts).

function complainantLabel(document: CaseDocument): string | null {
  const item = document.complainantItem;
  if (!isEvidenceItem(item)) return null;
  if (document.evidenceType && EVIDENCE_RULES[item].types.includes(document.evidenceType)) return null;
  return COMPLAINANT_ITEM_LABELS[item];
}

/**
 * The documents behind the confirmed facts, numbered E1… for the arguments to cite, then every other ready document
 * (such as the bank's device and IP records, which support no single fact but show who accessed the account).
 */
export function buildEvidenceIndex(findings: readonly Tier0Finding[], documents: readonly CaseDocument[] = []): EvidenceIndexEntry[] {
  const byDocument = new Map<string, EvidenceIndexEntry>();
  for (const finding of findings) {
    for (const value of chosenValues(finding)) {
      for (const source of value.sources ?? []) {
        const documentId = source.sourceType === "document" ? source.sourceRef?.documentId : null;
        if (typeof documentId !== "string" || !documentId) continue;
        let entry = byDocument.get(documentId);
        if (!entry) {
          const type = String(source.sourceRef?.documentType ?? "");
          const marked = source.sourceRef?.complainantItem;
          const label = source.sourceRef?.typeFromMark === true && isEvidenceItem(marked)
            ? COMPLAINANT_ITEM_LABELS[marked]
            : DOCUMENT_LABELS[type] ?? "an uploaded document";
          entry = { id: `E${byDocument.size + 1}`, documentId, label, facts: [] };
          byDocument.set(documentId, entry);
        }
        const key = finding.fact_key as FactKey;
        if (!entry.facts.includes(key)) entry.facts.push(key);
      }
    }
  }
  for (const document of documents) {
    if (byDocument.has(document.id)) continue;
    const label = (document.evidenceType && EVIDENCE_KIND_LABELS[document.evidenceType]) ?? "an uploaded document";
    byDocument.set(document.id, { id: `E${byDocument.size + 1}`, documentId: document.id, label, facts: [] });
  }
  for (const document of documents) {
    const label = complainantLabel(document);
    const entry = byDocument.get(document.id);
    if (label && entry) entry.label = label;
  }
  return [...byDocument.values()].map((entry) => ({ ...entry, label: labelInPackVoice(entry.label) }));
}

/**
 * CR-1: the E-numbers of the documents in the index read as the police's reply on the investigation, by the evidence
 * pipeline's type or by the facts extraction (a reply fact taken from it, or its kind's label), in index order.
 */
export function policeReplyEvidenceIds(index: readonly EvidenceIndexEntry[], documents: readonly CaseDocument[] = []): string[] {
  const label = DOCUMENT_LABELS[POLICE_REPLY_DOCUMENT_TYPE];
  return index
    .filter((e) =>
      e.facts.includes("police_investigation_reply") || e.label === label ||
      documents.some((d) => d.id === e.documentId && d.evidenceType === POLICE_REPLY_EVIDENCE_TYPE)
    )
    .map((e) => e.id);
}

/**
 * CR-1: the evidence checklist's line for the police's reply, with the update's sections on. Optional: shown when a
 * reply was provided (unless the confirmed facts already list it), suggested as optional when none was. It never
 * blocks generation (evidence-minimums.ts does not list it).
 */
export function policeReplyChecklistItem(
  shown: readonly string[],
  provided: boolean,
  suggestion: string = POLICE_REPLY_SUGGESTION_PACK,
): { label: string; present: boolean; optional?: boolean } | null {
  const factLabel = FACT_LABELS.police_investigation_reply;
  if (!provided) return { label: suggestion, present: false, optional: true };
  if (shown.some((s) => s.startsWith(`${factLabel}:`))) return null;
  // W-11, approved by Elena, 30 Nov 2026.
  return { label: `${factLabel}: shown by ${DOCUMENT_LABELS[POLICE_REPLY_DOCUMENT_TYPE]}.`, present: true };
}

// Requirements 8.1: every document is read in full. This is the most all of them together may hold; beyond it the pack
// is not written from part of them. The size that works in time is still to be measured with the real model.
export const DOCUMENTS_TOTAL_MAX_CHARS = 400_000;

/** The documents' own words for the model, each whole; a document that would not fit is left out, never shortened. */
export function documentExcerpts(index: readonly EvidenceIndexEntry[], documents: readonly CaseDocument[]) {
  let budget = DOCUMENTS_TOTAL_MAX_CHARS;
  return index.flatMap((entry) => {
    const text = documents.find((d) => d.id === entry.documentId)?.text?.trim();
    if (!text || text.length > budget) return [];
    const excerpt = text;
    budget -= excerpt.length;
    return [{ id: entry.id, document: entry.label, excerpt }];
  });
}

/** Whether every document with text went to the model whole. */
export function allDocumentsRead(index: readonly EvidenceIndexEntry[], excerpts: ReadonlyArray<{ id: string }>, documents: readonly CaseDocument[]): boolean {
  return index.every((entry) => !documents.find((d) => d.id === entry.documentId)?.text?.trim() || excerpts.some((e) => e.id === entry.id));
}

export interface DocumentQuotables {
  dates: string[];
  amounts: number[];
  references: string[];
}

const EMPTY_QUOTABLES: DocumentQuotables = { dates: [], amounts: [], references: [] };

/** Dates, amounts and reference codes written in the documents the model was given, which it may quote. */
export function documentQuotables(excerpts: ReadonlyArray<{ excerpt: string }>): DocumentQuotables {
  const text = excerpts.map((e) => e.excerpt).join("\n");
  const dates = [...text.matchAll(DATE_PATTERN)]
    .map((m) => normaliseDate(m[1].replace(/(\d)(st|nd|rd|th)/, "$1")))
    .filter((d): d is string => Boolean(d));
  const amounts = [...text.matchAll(MONEY_PATTERN)].map((m) => Number(m[1].replace(/,/g, ""))).filter(Number.isFinite);
  return { dates: [...new Set(dates)], amounts: [...new Set(amounts)], references: referencesMentioned(text) };
}

/**
 * The bank's final-reply letter, whose text the model may use for the institution's position: only a document read as
 * a bank letter with confidence above 0.7 that gave the confirmed "final reply" answer (stage2-plan milestone 3).
 */
export function qualifyingFinalReplyDocumentId(findings: readonly Tier0Finding[]): string | null {
  const finding = findings.find((f) => f.fact_key === "bank_reply");
  if (!finding) return null;
  for (const value of chosenValues(finding)) {
    if ((value.value as BankReply | null)?.status !== "final_reply") continue;
    for (const source of value.sources ?? []) {
      const ref = source.sourceRef ?? {};
      const confidence = typeof ref.confidence === "number" ? ref.confidence : 0;
      if (source.sourceType === "document" && ref.documentType === "bank_correspondence" && confidence > DOCUMENT_CONFIDENCE_THRESHOLD) {
        if (typeof ref.documentId === "string" && ref.documentId) return ref.documentId;
      }
    }
  }
  return null;
}

// ---------------------------------------------------------------------------------------------------------------
// Route (decision 7) and input
// ---------------------------------------------------------------------------------------------------------------

function confirmedValue<T>(facts: SnapshotFacts, key: FactKey): T | null {
  const fact = facts[key];
  return fact && (fact.label === "confirmed" || fact.label === "claimant_only") ? (fact.value as T) : null;
}

/** Whether the bought pack can be generated on the confirmed facts (rules/fidrec.ts fidrecPackCheck). */
export function fidrecRouteFromFacts(facts: SnapshotFacts, today: string): FidrecPackCheck {
  return fidrecPackCheck(
    {
      writtenComplaint: confirmedValue<ReportedEvent>(facts, "written_complaint_sent"),
      bankReply: confirmedValue<BankReply>(facts, "bank_reply"),
    },
    today,
  );
}

/**
 * What the model is given about the update's server-written sections (switch on only; brief 4h): their names and the
 * clause IDs they cite, never their lines. `redact` holds the case's record values (update/model-guard.ts
 * serverOnlyValues), replaced in every text the model is given.
 */
export interface FidrecPromptUpdate {
  sections: Array<{ id: string; title: string }>;
  clauses: Array<{ id: string; reference: string }>;
  redact: readonly string[];
}

/**
 * The evidence the model is given words from. With the update's sections on, the institution's technical records are
 * left out (condition B), so they are not counted as documents that had to be read in full.
 */
export function modelEvidenceIndex(
  index: readonly EvidenceIndexEntry[],
  documents: readonly CaseDocument[],
  update: Pick<FidrecPromptUpdate, "redact"> | null = null,
): readonly EvidenceIndexEntry[] {
  if (!update) return index;
  return index.filter((e) => documents.some((d) => d.id === e.documentId && !isServerOnlyDocument(d.evidenceType)));
}

/**
 * The documents' excerpts for the model. With the update's sections on, the institution's technical records are left
 * out and record values in the other documents are replaced (condition B); otherwise exactly documentExcerpts.
 */
export function modelDocumentExcerpts(
  index: readonly EvidenceIndexEntry[],
  documents: readonly CaseDocument[],
  update: Pick<FidrecPromptUpdate, "redact"> | null = null,
) {
  if (!update) return documentExcerpts(index, documents);
  const redacted = documents.map((d) => ({ ...d, text: d.text === null ? null : redactServerOnly(d.text, update.redact) }));
  return documentExcerpts(modelEvidenceIndex(index, documents, update), redacted);
}

export function buildFidrecPackInput(args: {
  facts: SnapshotFacts;
  findings: readonly Tier0Finding[];
  storyText: string | null;
  finalReplyText: string | null;
  evidenceIndex: readonly EvidenceIndexEntry[];
  documents?: ReadonlyArray<{ id: string; document: string; excerpt: string }>;
  clauses?: readonly RegulatoryClause[];
  /** Every date the text may state: the confirmed facts', the documents' and the filing deadline. */
  allowedDates?: readonly string[];
  /** The update's sections, when FIDREC_UPDATE_SECTIONS_ENABLED is on. Absent: the input is unchanged. */
  update?: FidrecPromptUpdate | null;
}) {
  const update = args.update ?? null;
  const redact = (text: string | null) => (update && text !== null ? redactServerOnly(text, update.redact) : text);
  const { fidrec_check: _fidrec, ...input } = buildTier0Input({
    facts: update ? factsForModel(args.facts) : withoutDeviceAnswers(args.facts),
    findings: args.findings,
    storyText: redact(args.storyText),
    fidrecCheck: null,
  });
  const finalReply = redact(args.finalReplyText);
  return {
    ...withoutAccountFact(input, moneyTakenFrom(args.facts, "complainant") !== null),
    // The institution's own words, from a qualifying final-reply letter only; null when there is none.
    final_reply_letter: finalReply ?? null,
    evidence_index: args.evidenceIndex.map((e) => ({ id: e.id, document: e.label, supports: e.facts })),
    documents: args.documents ?? [],
    allowed_dates: [...new Set(args.allowedDates ?? [])].sort(),
    regulatory_clauses: (args.clauses ?? []).map((c) => ({ id: c.id, source: c.source, clause: c.clause_ref, title: c.title, text: c.text, dates: c.dates, applies_to: c.applies_to })),
    ...(update ? { server_sections: update.sections, server_clauses: update.clauses } : {}),
  };
}

// Our own words for what is in the input, which a reader of the pack would not know (staging, 29 and 30 Nov 2026).
// The prompts ask for them not to be used; where one still appears it is put in ordinary words. The FIDReC pack is
// about the Complainant; the bank letter is written as the person, so it says "me" (Elena, 30 Nov 2026).
const SUMMARY_WORDS =
  /(?<!['’]s )\b(?:(?:a|an|the|this|that|its|their) )?(?:(?:payment|case) summary|confirmed (?:case )?(?:information|account)|confirmed payment (?:information|records))\b( (?:records|shows|states|gives|says|reports|indicates|lists|confirms|does|is|has|was))?/gi;
const PLURAL: Record<string, string> = { does: "do", is: "are", has: "have", was: "were" };

const asWritten = (match: string, put: string) => (/^[A-Z]/.test(match) ? put[0].toUpperCase() + put.slice(1) : put);

export function plainWords(text: string, who: "Complainant" | "me" = "Complainant"): string {
  const by = who === "me" ? "me" : "the Complainant";
  const words: Array<[RegExp, string]> = [
    [/\bclaimant[-_]only information\b/gi, `stated by ${by}, with no document`],
    [/\bclaimant[-_](only|reported)\b/gi, `stated by ${by}`],
    [/\bpayment document list\b/gi, who === "me" ? "list of documents" : "evidence index"],
    [/\bexcerpts?\b/gi, "text"],
  ];
  const out = words.reduce((done, [from, put]) => done.replace(from, (match) => asWritten(match, put)), text);
  // "The confirmed facts" is plural, so a verb that follows it as its subject is too.
  return out.replace(SUMMARY_WORDS, (match: string, verb: string | undefined, offset: number, whole: string) => {
    const subject = !/\b(of|in|from|on|to|with|by|under|than)\s+$/i.test(whole.slice(0, offset));
    const said = verb?.trim() ?? "";
    const after = !verb ? "" : subject ? ` ${PLURAL[said.toLowerCase()] ?? said.slice(0, -1)}` : verb;
    return `${asWritten(match, "the confirmed facts")}${after}`;
  });
}

/**
 * Brief 4h, with the update's sections on: the model may cite the sections' clause IDs; the institution's arguments
 * include the credentials or code used and its customer-fault term where the facts support it; the complainant's may
 * point to the sequence and definitions sections, never restating them as a verdict. Records are not in the input.
 */
export const FIDREC_UPDATE_PROMPT = `SERVER-WRITTEN SECTIONS
server_sections names the sections GuideBuoy writes itself from the institution's records and the documents: the institution's records of logins, devices, IP addresses and card authentication, the sequence the records show, the time-stamped points, the MAS notices, industry practice, card scheme rules, what each framework says about customer fault, and the conduct the records show. They are printed beside your text; do not repeat or summarise them. The institution's records themselves are not in the input; any detail from them is shown as [record detail]. Never write a device, token, IP address or location.
server_clauses lists the clause IDs (R…) those sections cite. An argument may cite them in clause_ids, and only those or the IDs in regulatory_clauses.
The arguments for the institution must include, where the confirmed facts support it, that the correct credentials or a one-time code were used, and that the customer-fault term it relies on appears in its terms or the code.
The arguments for the complainant may point to the sequence section and the customer-fault definitions section by name. They may not restate them as a finding.
Never state, as a finding, that anyone breached, violated, failed to meet or did not comply with a duty or a rule, is liable, or was negligent, grossly negligent or reckless. The documents' own terms may appear only inside quotation marks, as the document's or the institution's words.`;

export function fidrecPackSystem(previousFailures: string | null, options: { updateSections?: boolean } = {}): string {
  const base = fidrecPackSystemBase(previousFailures);
  if (!options.updateSections) return base;
  return base
    .replace(
      " Use what the documents show, including the institution's own records of logins, devices, IP addresses, alerts and limits.",
      " Use what the documents show.",
    )
    .replace("\n\nOUTPUT\n", `\n\n${FIDREC_UPDATE_PROMPT}\n\nOUTPUT\n`)
    .replace(
      '"arguments_for_claimant": [{ "text": "one point", "evidence_ids": ["E1"] }],\n"arguments_for_institution": [{ "text": "one point", "evidence_ids": ["E2"] }],',
      '"arguments_for_claimant": [{ "text": "one point", "evidence_ids": ["E1"], "clause_ids": [] }],\n"arguments_for_institution": [{ "text": "one point", "evidence_ids": ["E2"], "clause_ids": [] }],',
    );
}

function fidrecPackSystemBase(previousFailures: string | null): string {
  return `You are preparing a complaint for FIDReC, Singapore's dispute resolution centre for financial services, on behalf of someone who lost money to a scam. The reader is FIDReC's case officer. Write in the third person: "the Complainant" and "the institution". Be factual, neutral and precise. It is not legal advice and makes no legal conclusion.

GROUND RULES
Use only facts explicitly present in the provided JSON. Do not infer, assume, invent facts, or introduce external knowledge.
Do not say whether the institution is liable, whether a refund is likely, or whether any rule was breached. Present each side's points fairly; the arguments for the institution must be the strongest fair points it could make on these facts.
Do not use the word "unauthorised"; say "disputed payments".
${ACCOUNT_SENTENCE_RULE}
Outside institution_duties, do not assess or mention the Shared Responsibility Framework (SRF), IMDA, telcos or mobile operators: GuideBuoy adds that assessment separately from fixed rules.

CONFIRMED FACTS (these override everything else in the input)
- status "confirmed": state as fact.
- status "claimant_only": attribute it ("the Complainant states that"); there is no document for it.
- status "not_sure" or "not_known": say it is not confirmed; never state a value for it.
Never state a date, amount, institution or reference that differs from confirmed_facts. State only dates listed in allowed_dates; describe any other timing without a date (for example "the same evening" or "the next day"). primary_narrative is the Complainant's own story: use it only for the order of events and context. If primary_narrative is null, write only from confirmed_facts.
final_reply_letter is the institution's own final reply. If it is present, base institution_position on it and quote no more than a short phrase. If it is null, say the institution's written position is not available.
evidence_index lists the documents, each with an ID (E1, E2, …); documents gives their text. Every argument must cite the IDs of the documents that support it, and only IDs from evidence_index. If evidence_index is empty, cite none. Use what the documents show, including the institution's own records of logins, devices, IP addresses, alerts and limits.

INSTITUTION DUTIES
regulatory_clauses lists clauses (R1, R2, …) from the SRF Guidelines, the E-Payments User Protection Guidelines, the ABS Code and MAS notices on technology risk and cyber hygiene. In institution_duties, set out each duty these clauses give the institution that is relevant to what happened, and what the evidence shows about it: for example a cooling-off period before high-risk activities after a digital token is activated, alerts, fraud surveillance, transaction limits, blocking, or handling of the report. Each clause's applies_to names the payments it covers: set a clause only against those payments. Cite the clause IDs and the evidence IDs for each. Only use clauses from regulatory_clauses; do not cite any other rule. Describe; do not conclude: never say the institution is liable or must refund. A duty may be met on paper under one framework and not under another: say so where the evidence shows it. For card payments, set out the issuer's duties from the ABS Code of Practice for credit cards where it is in regulatory_clauses. Do not say what card scheme rules (Visa, Mastercard, American Express) allow or require of the issuer: GuideBuoy adds that separately. If regulatory_clauses is empty, return an empty list.
Never list the payments one by one: payments_summary gives their number, total and dates, and the table shows each. When payments_summary is present, never say that no total is stated.
Never use the input's field names or internal names; describe the facts in ordinary words.
Never write "claimant-only", "claimant-reported", "excerpt", "payment summary", "case summary" or "confirmed case information": say "stated by the Complainant, with no document", "text" or "the confirmed facts".

OUTPUT
Return STRICT JSON only, with exactly these keys:
{
"title": "a short, plain title",
"executive_summary": "what happened and what the Complainant asks FIDReC to consider, in order",
"claimant_position": "the Complainant's position",
"institution_position": "the institution's position",
"arguments_for_claimant": [{ "text": "one point", "evidence_ids": ["E1"] }],
"arguments_for_institution": [{ "text": "one point", "evidence_ids": ["E2"] }],
"institution_duties": [{ "text": "the duty and what the records show", "clause_ids": ["R1"], "evidence_ids": ["E3"] }]
}
Write ${FIDREC_PACK_MIN_WORDS + 150} to ${FIDREC_PACK_MAX_WORDS - 400} words in total, with 2 to 6 arguments for each side.${previousFailures ? `

YOUR PREVIOUS ANSWER WAS REJECTED for these problems:
${previousFailures}
Fix these points and keep everything else faithful to the confirmed facts.` : ""}`;
}

// ---------------------------------------------------------------------------------------------------------------
// Fixed wording and the sections built from the facts
// ---------------------------------------------------------------------------------------------------------------

export const FIDREC_PACK_FALLBACK_TITLE = "Complaint about disputed payments";

// The repair that attributes an undocumented sentence turns a title into broken English ("The complainant states that
// disputed S$1,200 payment after phishing", staging 29 Nov 2026), so such a title gives way to the fixed one.
export const tidyPackTitle = (title: string) =>
  /^(The [Cc]omplainant states that|It is not confirmed that|You told us that) /.test(title) ? FIDREC_PACK_FALLBACK_TITLE : title;

const CASE_LABELS: Partial<Record<FactKey, string>> = {
  institution_names: "Institution",
  scam_type: "Type of scam",
  phishing_channel: "How the scammer first made contact",
  credentials_or_otp_shared: "Whether a password or one-time code was shared",
  transactions: "Disputed payments",
  total_loss: "Amount lost",
  amount_recovered_or_offered: "Amount recovered or offered",
  reported_to_bank: "Reported to the institution",
  written_complaint_sent: "Written complaint",
  bank_reply: "The institution's reply",
  reported_to_police: "Police report",
};

export function fidrecPackFallback(facts: SnapshotFacts): FidrecPackProse {
  const lines = (Object.keys(CASE_LABELS) as FactKey[]).flatMap((key) => {
    const fact = facts[key];
    if (!fact) return [];
    if (key === "account_types" && moneyTakenFrom(facts, "complainant")) return [];
    const value = fact.label === "not_sure" || fact.label === "not_known"
      ? "not confirmed"
      : key === "transactions" || key === "total_loss" || key === "amount_recovered_or_offered"
        ? formatAmount(key, fact.value)
        : summariseValue(fact.value);
    return [`- ${CASE_LABELS[key]}: ${value}${fact.label === "claimant_only" ? " (stated by the complainant; no document)" : ""}`];
  });
  return {
    title: FIDREC_PACK_FALLBACK_TITLE,
    executive_summary: ["The complainant disputes payments made as a result of a scam. The confirmed facts are:", ...lines].join("\n"),
    claimant_position: "The complainant asks FIDReC to review the disputed payments on the confirmed facts and the evidence listed.",
    institution_position: "The institution's written position is set out in its reply, where one has been provided.",
    arguments_for_claimant: [],
    arguments_for_institution: [],
    institution_duties: [],
  };
}

function formatAmount(key: FactKey, value: unknown): string {
  if (key === "transactions") {
    const list = (value as Transaction[] | null) ?? [];
    return list.map((t) => `${t.date ?? "date not known"}, ${formatMoney(t.amount)}`).join("; ") || "none";
  }
  const money = value as Money | null;
  return money ? formatMoney(money) : "not known";
}

function summariseValue(value: unknown): string {
  if (Array.isArray(value)) return value.map((v) => summariseValue(v)).join(", ");
  if (value && typeof value === "object") {
    const row = value as Record<string, unknown>;
    if (typeof row.name === "string") return row.name;
    if (typeof row.value === "string") return [row.value, typeof row.date === "string" ? `on ${row.date}` : ""].filter(Boolean).join(" ");
    if (typeof row.status === "string") return [row.status.replace(/_/g, " "), typeof row.date === "string" ? `on ${row.date}` : ""].filter(Boolean).join(" ");
    return "recorded";
  }
  return String(value ?? "not known").replace(/_/g, " ");
}

/** The chronology's own line for the report to the institution; with the update on, step 9 says it instead (G-4). */
export const REPORTED_TO_INSTITUTION_EVENT = "The complainant reported the scam to the institution";

const EVENTS: Array<[FactKey, string]> = [
  ["reported_to_bank", REPORTED_TO_INSTITUTION_EVENT],
  ["written_complaint_sent", "The complainant sent a written complaint"],
  ["reported_to_police", "The complainant reported the scam to the police"],
];

/** Chronology from the confirmed facts, in the third person. Dated items first. */
export function fidrecChronology(facts: SnapshotFacts): Array<{ date?: string; event: string }> {
  const items: Array<{ date?: string; event: string }> = [];
  const payments = paymentTimelineItem(confirmedValue<Transaction[]>(facts, "transactions") ?? []);
  if (payments) items.push(payments.item);
  const discovered = confirmedValue<string>(facts, "date_discovered");
  if (discovered) items.push({ date: discovered, event: "The complainant found out about the scam" });
  for (const [key, event] of EVENTS) {
    const reported = confirmedValue<ReportedEvent>(facts, key);
    if (reported?.value === "yes") items.push({ ...(reported.date ? { date: reported.date } : {}), event });
  }
  const reply = confirmedValue<BankReply>(facts, "bank_reply");
  if (reply && reply.status !== "none" && reply.status !== "not_final") {
    items.push({ ...(reply.date ? { date: reply.date } : {}), event: reply.status === "final_reply" ? "The institution gave its final reply" : "The institution replied" });
  }
  items.sort((a, b) => (a.date && b.date ? a.date.localeCompare(b.date) : a.date ? -1 : b.date ? 1 : 0));
  // An entry with no date says so (12.17 O-5); the summed payments state their own dates.
  const dated = items.map((item) => (item === payments?.summed ? { event: item.event } : item.date ? item : { event: `Date not given: ${item.event}` }));
  // Item 21.
  if (reply && (reply.status === "none" || reply.status === "not_final")) dated.push({ event: APPROVED.noFinalReply });
  return dated;
}

/** The confirmed final reply the FIDReC deadline counts from, and the bank letter that states it, by evidence ID. */
export interface FinalReplyBasis {
  date: string;
  /** The E-number of the bank letter read as this final reply; null when only the person's answers state it. */
  letterEvidenceId: string | null;
}

export function finalReplyBasis(
  facts: SnapshotFacts,
  findings: readonly EvidenceFinding[],
  evidenceIndex: readonly EvidenceIndexEntry[] = [],
): FinalReplyBasis | null {
  const reply = confirmedValue<BankReply>(facts, "bank_reply");
  if (!reply || reply.status !== "final_reply" || !reply.date) return null;
  const letter = documentsShowing("bank_reply", findings).find((d) => d.documentType === "bank_correspondence" && d.documentId);
  const entry = letter ? evidenceIndex.find((e) => e.documentId === letter.documentId) : undefined;
  return { date: reply.date, letterEvidenceId: entry?.id ?? null };
}

/** How and when FIDReC can be approached, with the fee: fixed wording from the Terms of Reference (rules/fidrec.ts). */
export function fidrecRouteText(
  route: FidrecPackCheck,
  finalReply: FinalReplyBasis | null = null,
  today?: string,
  /** U-1, with the update's switch on only: what the person says about having filed with FIDReC. */
  filing: ReportedEvent | null = null,
): string {
  const fee = `If the case goes to adjudication, FIDReC charges individuals a S$${FIDREC_RULES.adjudicationFeeSgd.individual} case fee.`;
  // U-1: a complaint already filed is told neither that the six months have ended nor that FIDReC must still receive
  // it. B-1, B-2 and B-2a (Elena, 1 Dec 2026) state the filing.
  const filed = filing?.value === "yes";
  // B-2a: filed, with no date given.
  const filedLine = !filed
    ? null
    : filing?.date
    ? `The Complainant states the complaint was filed with FIDReC on ${formatDate(filing.date)}${filing.reference ? `, reference ${filing.reference}` : ""}.`
    : "The Complainant states the complaint has been filed with FIDReC.";
  const lines = (...parts: Array<string | null>) => parts.filter(Boolean).join(" ");
  // Part B walk-through (25 Nov). PB-24: a confirmed final reply read from a letter carries no "qualifies" answer, so
  // the route fell back to "the complaint is not resolved" and the deadline a customer acts on was left out; it is now
  // counted from any confirmed final reply. PB-13 (wording chosen by Elena, 25 Nov): the line says whose date it is
  // and how the deadline was counted.
  if (finalReply) {
    const deadline = addMonths(finalReply.date, FIDREC_RULES.filingWindowMonthsAfterFinalReply.value);
    // The pack does not decide whether the reply "qualifies" under FIDReC's rules; it says whose date it is.
    const dated = finalReply.letterEvidenceId
      ? `The institution's letter dated ${formatDate(finalReply.date)} says it is its final reply (${finalReply.letterEvidenceId}).`
      : `The Complainant states the final reply is dated ${formatDate(finalReply.date)}.`;
    if (filed) return lines(dated, filedLine, fee);
    // CR-2 (27 Nov): after the six months, both dates, the rules and the passage on what a final reply is, each once.
    if (today && deadline < today) {
      return `${dated} Six months from that date ended on ${formatDate(deadline)} (Rule 13(1)(ii); Rule 5(vi)). ${FINAL_REPLY_EXPIRED_NOTE} ${fee}`;
    }
    return `${dated} Counted from that date, FIDReC must receive the complaint by ${formatDate(deadline)} (six months after the final reply). ${fee}`;
  }
  if (route.available && route.route === "final_reply") {
    if (filed) return lines("The institution gave its final reply.", filedLine, fee);
    return `The institution gave its final reply. FIDReC must receive the complaint by ${formatDate(route.deadline)} (six months after the final reply). ${fee}`;
  }
  if (route.available && route.route === "answered") return lines("The institution has answered the complaint and the matter is not resolved (Rule 13(1)(i)).", filedLine, fee);
  if (route.available) return lines("The complainant complained in writing more than four weeks ago and the complaint is not resolved.", filedLine, fee);
  return lines(filedLine, fee);
}

// PB-23 (Part B walk-through, 25 Nov; wording chosen by Elena): an investment scam met the SRF's phishing duties
// before reading, under "How the rules may apply", that the SRF does not cover it. "Likely not covered by the SRF" is
// that section's own label, so both say it the same way.
export const SRF_DUTIES_NOTE =
  "This payment is likely not covered by the SRF (see 'How the rules may apply'). The duties below are listed because FIDReC can consider how the institution handled the case.";

// Item 16 (wording approved by Elena, 27 Nov 2026): the duties section is there even when no clause applies.
export const NO_CLAUSE_MATCHED_NOTE = APPROVED.noClauseMatched;

export function srfDutiesNote(assessment: SrfAssessment): string | null {
  const portions = assessment.portions;
  return portions.length > 0 && portions.every((p) => p.assessment === "likely_out_of_scope") ? SRF_DUTIES_NOTE : null;
}

export interface FidrecPackReport {
  report_version: typeof FIDREC_PACK_VERSION;
  title: string;
  executive_summary: string;
  claimant_position: string;
  institution_position: string;
  arguments_for_claimant: FidrecArgument[];
  arguments_for_institution: FidrecArgument[];
  institution_duties: FidrecDuty[];
  /** Server-written, above the duties when every payment is likely outside the SRF (PB-23); null otherwise. */
  duties_note: string | null;
  /** The clauses the duties cite, with their source documents. */
  regulatory_sources: Array<{ id: string; source: string; clause_ref: string | null; title: string | null }>;
  timeline: Array<{ date?: string; event: string }>;
  disputed_transactions: Array<Record<string, string>>;
  total_loss: string | null;
  evidence_index: Array<{ id: string; document: string }>;
  evidence_checklist: Array<{ label: string; present: boolean; differs?: boolean; optional?: boolean }>;
  /** Only with the switch on: "Remedy sought" (U-2) and the credit limit line (U-3). */
  remedy_sought?: string[];
  credit_limit_line?: string | null;
  /** The same list for the screen, which speaks to "you" (Elena, 1 Dec 2026). Only printed packs use the other. */
  screen_checklist: Array<{ label: string; present: boolean; differs?: boolean; optional?: boolean }>;
  route: string;
  rules_assessment: string;
  /** Whether the institution's position was written from its final-reply letter. */
  final_reply_used: boolean;
  prose_source: "model" | "fallback";
  /**
   * The update's server-written sections, printed between the existing sections and the arguments (brief 4i). Only
   * with FIDREC_UPDATE_SECTIONS_ENABLED on; absent otherwise, so the report is exactly as before.
   */
  update_sections?: PrintedSection[];
  /** P-1, Fix A: no payment has a date, so the rules are read on the discovery date; said once where the rules start. */
  rules_date_line?: string;
  /** Pinned citations (3.2 rule 4): each clause the sections cited, with its id, text hash and version. */
  update_citations?: PinnedCitation[];
  /** The statement revisions the sections printed (3.2 rule 4). */
  update_statements?: PinnedStatement[];
  /** Where a section printed a fallback: clause not held, statement under review, nearest version held. */
  update_flags?: RenderedUpdate["flags"];
  /** The day the sections were generated (the as-of date for documents read on any date, Decision 6). */
  update_generated_on?: string;
}

// PB-12 (Part B walk-through, 25 Nov): points ended "(E1). (E1)": the model's own citation, then the IDs the page adds.
// A closing citation is dropped from the text when every ID in it is added anyway; any other citation stays.
const TRAILING_CITATION = /\s*\(([ER]\d+(?:\s*[,;]\s*[ER]\d+)*)\)(\.?)\s*$/;

export function withoutTrailingCitation<T extends { text: string; evidence_ids: string[]; clause_ids?: string[] }>(item: T): T {
  const match = TRAILING_CITATION.exec(item.text);
  if (!match) return item;
  const added = new Set([...item.evidence_ids, ...(item.clause_ids ?? [])]);
  if (!match[1].split(/\s*[,;]\s*/).every((id) => added.has(id))) return item;
  return { ...item, text: `${item.text.slice(0, match.index)}${match[2] ? "." : ""}` };
}

export function assembleFidrecPack(args: {
  prose: FidrecPackProse;
  source: "model" | "fallback";
  facts: SnapshotFacts;
  findings: readonly EvidenceFinding[];
  evidenceIndex: readonly EvidenceIndexEntry[];
  route: FidrecPackCheck;
  finalReplyUsed: boolean;
  clauses?: readonly RegulatoryClause[];
  /** The rendered update sections, when FIDREC_UPDATE_SECTIONS_ENABLED is on. Absent: the report is unchanged. */
  update?: (RenderedUpdate & { generatedOn: string; remedySrfLine?: string | null; rulesDateLine?: string | null }) | null;
  /** CR-1, switch on only: the E-numbers of the documents read as the police's reply (`policeReplyEvidenceIds`). */
  policeReplyEvidenceIds?: readonly string[];
  /** U-3: the credit limit the card statements show (`cardStatementLimit`). */
  creditLimit?: number | null;
  /** The kinds of the case's documents (`verified_document_type`), for A-18. */
  documentTypes?: ReadonlyArray<string | null>;
  /** Singapore date (YYYY-MM-DD), to say whether the six months after the final reply have passed. */
  today?: string;
}): FidrecPackReport {
  const { facts } = args;
  // Item 6 in the third person, with the evidence number.
  const { shown, missing, differs } = evidenceLists(facts, args.findings, {
    voice: "complainant",
    evidenceId: (documentId) => args.evidenceIndex.find((e) => e.documentId === documentId)?.id ?? null,
  });
  // CR-1: the police's reply in the list of documents to provide, as optional; switch on only.
  const policeProvided = (args.policeReplyEvidenceIds?.length ?? 0) > 0 || Boolean(facts.police_investigation_reply?.value);
  const policeReply = args.update ? policeReplyChecklistItem(shown, policeProvided) : null;
  // The screen's list, in the screen's words. A-18 shows there too, with the switch on only.
  const screen = evidenceLists(facts, args.findings);
  const screenPolice = args.update ? policeReplyChecklistItem(screen.shown, policeProvided, POLICE_REPLY_SUGGESTION) : null;
  const screenBureau = args.update && suggestsCreditBureauReport(confirmedValue<string[]>(facts, "account_types")) &&
      !(args.documentTypes ?? []).some(isCreditBureauReportType)
    ? { label: CREDIT_BUREAU_REPORT_SUGGESTION, present: false, optional: true }
    : null;
  const screenChecklist = [
    ...screen.shown.map((label) => ({ label, present: true, ...(screen.differs.includes(label) ? { differs: true } : {}) })),
    ...screen.missing.map((label) => ({ label, present: false })),
    ...(screenPolice ? [screenPolice] : []),
    ...(screenBureau ? [screenBureau] : []),
  ];
  const loss = confirmedValue<Money>(facts, "total_loss");
  const srf = assessSrf(srfFactsFromSnapshot(facts));
  const printed = args.update
    ? { update_sections: args.update.sections, ...(args.update.rulesDateLine ? { rules_date_line: args.update.rulesDateLine } : {}) }
    : {};
  // Pinned records, kept exactly as read from the corpus: never reworded.
  const pinned = args.update
    ? {
      update_citations: args.update.citations,
      update_statements: args.update.statements,
      update_flags: args.update.flags,
      update_generated_on: args.update.generatedOn,
    }
    : {};
  // "The institution", not "the bank", in what was written for the pack; quotations stay as written.
  const prose = mapFidrecPackProse(args.prose, theInstitution);
  const report = withCapitalComplainant<Omit<FidrecPackReport, "screen_checklist">>({
    report_version: FIDREC_PACK_VERSION,
    ...prose,
    executive_summary: withAccountSentence(prose.executive_summary, moneyTakenFrom(facts, "complainant")),
    arguments_for_claimant: prose.arguments_for_claimant.map(withoutTrailingCitation),
    arguments_for_institution: prose.arguments_for_institution.map(withoutTrailingCitation),
    institution_duties: prose.institution_duties.map(withoutTrailingCitation),
    regulatory_sources: (args.clauses ?? [])
      .filter((c) => args.prose.institution_duties.some((d) => d.clause_ids.includes(c.id)))
      .map((c) => ({ id: c.id, source: c.source, clause_ref: c.clause_ref, title: c.title })),
    timeline: withDisplayDates(fidrecChronology(facts)).map((item) => ({
      ...item,
      event: keepingGivenWords(item.event, Object.values(facts).flatMap((fact) => givenWords(fact?.value)), theInstitution),
    })),
    disputed_transactions: bankPackTransactions(facts, args.findings),
    // A difference the person confirmed is stated beside the amount (12.11).
    total_loss: [loss ? formatMoney(loss) : null, differenceNote(facts, "claimant")].filter(Boolean).join(". ") || null,
    evidence_index: args.evidenceIndex.map((e) => ({ id: e.id, document: e.label })),
    evidence_checklist: [
      ...shown.map((label) => ({ label, present: true, ...(differs.includes(label) ? { differs: true } : {}) })),
      ...missing.map((label) => ({ label, present: false })),
      ...(policeReply ? [policeReply] : []),
    ],
    duties_note: args.clauses && !args.clauses.length ? NO_CLAUSE_MATCHED_NOTE : srfDutiesNote(srf),
    route: fidrecRouteText(
      args.route,
      finalReplyBasis(facts, args.findings, args.evidenceIndex),
      args.today,
      args.update ? confirmedValue<ReportedEvent>(facts, "fidrec_filed") : null,
    ),
    rules_assessment: srfAssessmentText(srf, "complainant"),
    final_reply_used: args.finalReplyUsed,
    prose_source: args.source,
  });
  // The update's sections arrive already in the pack's voice, with their quotations untouched (update/render.ts).
  // Added after the pack's wording rules: the screen's words stay the screen's.
  const payments = confirmedValue<Transaction[]>(facts, "transactions") ?? [];
  const srfApplies = srf.portions.some((p) => p.kind === "srf" && p.assessment === "likely_in_scope");
  const remedy = args.update
    ? {
      remedy_sought: [
        ...remedyLines("complainant", payments, confirmedValue<ChargeOnDisputedAmount[]>(facts, "charges_on_disputed_amount") ?? []),
        ...(srfApplies && args.update.remedySrfLine ? [args.update.remedySrfLine] : []),
      ],
      credit_limit_line: creditLimitLine(args.creditLimit ?? null, payments, confirmedValue<AccountType[]>(facts, "account_types") ?? []),
    }
    : {};
  return { ...report, screen_checklist: screenChecklist, ...remedy, ...printed, ...pinned };
}
