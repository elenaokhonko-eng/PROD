// The bank pack (S$18): a complaint to the bank, written as the person, from the confirmed bank facts (design K1:
// today's report template, with the snapshot as input and the free evaluation's prompt rules). The model writes only
// the prose (title, summary, requested resolution); every other section is built here from the confirmed facts. The
// prose goes through the same ladder as the free evaluation (summary-ladder.ts produceChecked): checked, repaired,
// regenerated once, and otherwise replaced by fixed wording, never "failed". Shared by run_bank_pack_v1 and its tests.

import { bankReplySentence } from "./approved-wording.ts";
import { differenceNote } from "./difference.ts";
import { formatDate, formatFactValue, formatMoney, paymentsByDocument, summariseTransactions, transactionRows } from "./display.ts";
import { CREDIT_BUREAU_REPORT_SUGGESTION, type EvidenceFinding, evidenceLists } from "./free-sections.ts";
import type { BankReply, FactKey, Money, ReportedEvent, Transaction } from "./keys.ts";
import { ACCOUNT_SENTENCE_RULE, moneyTakenFrom, withAccountSentence, withCapitalComplainant, withoutAccountFact } from "./pack-voice.ts";
import { assessSrf, srfAssessmentText, srfFactsFromSnapshot } from "./rules/srf.ts";
import { buildTier0Input, SRF_VERDICT, TIER0_EXTRA_DATES, type Tier0Finding } from "./tier0.ts";
import type { SnapshotFacts, ValidateOptions } from "./validate-output.ts";
import type { BankPackUpdate } from "./update/bank-pack-update.ts";
import type { RecordsRefusals } from "./update/records-refuse.ts";
import { BANK_REQUEST_SENTENCE } from "./remedy.ts";
import { factsForModel, withoutDeviceAnswers, redactServerOnly } from "./update/model-guard.ts";

export const BANK_PACK_VERSION = "bank_pack_v1";
export const BANK_PACK_MIN_WORDS = 120;
export const BANK_PACK_MAX_WORDS = 900;

// The bank pack is itself the written complaint. A sentence saying none has been sent is rewritten by the AI, never
// removed (Elena, 27 Nov 2026).
const NOT_YET_COMPLAINED = /\b(?:have not|haven['’]t|did not|didn['’]t)\b[^.!?\n]*\bwritten complaint\b/i;

export const BANK_PACK_CHECKS: ValidateOptions = {
  extraDates: TIER0_EXTRA_DATES,
  firstPerson: true,
  toInstitution: true,
  forbidden: [
    { pattern: SRF_VERDICT, detail: "the rules section is written by the server" },
    { pattern: NOT_YET_COMPLAINED, detail: "this document is itself the written complaint; rewrite without saying whether one was sent" },
  ],
  userFacing: { minWords: BANK_PACK_MIN_WORDS, maxWords: BANK_PACK_MAX_WORDS },
};

/** The parts the model writes. */
export interface BankPackProse {
  title: string;
  executive_summary: string;
  requested_resolution: string;
}

export function parseBankPackProse(parsed: unknown): BankPackProse | null {
  const row = (parsed ?? {}) as Record<string, unknown>;
  const text = (key: keyof BankPackProse) => (typeof row[key] === "string" ? (row[key] as string).trim() : "");
  const prose = { title: text("title"), executive_summary: text("executive_summary"), requested_resolution: text("requested_resolution") };
  return prose.title && prose.executive_summary && prose.requested_resolution ? prose : null;
}

export const mapBankPackProse = (prose: BankPackProse, fn: (text: string) => string): BankPackProse => ({
  title: fn(prose.title),
  executive_summary: fn(prose.executive_summary),
  requested_resolution: fn(prose.requested_resolution),
});

export const bankPackTexts = (prose: BankPackProse) => [prose.title, prose.executive_summary, prose.requested_resolution];

/**
 * The free evaluation's input without its FIDReC signal: the confirmed facts, which facts lack a document, the story.
 * With the update's sections on (`redact` given), the record facts are left out and record values in the story are
 * replaced (condition B); otherwise unchanged.
 */
export function buildBankPackInput(args: {
  facts: SnapshotFacts;
  findings: readonly Tier0Finding[];
  storyText: string | null;
  update?: { redact: readonly string[] } | null;
}) {
  const update = args.update ?? null;
  const { fidrec_check: _fidrec, ...input } = buildTier0Input({
    facts: update ? factsForModel(args.facts) : withoutDeviceAnswers(args.facts),
    findings: args.findings,
    storyText: update && args.storyText !== null ? redactServerOnly(args.storyText, update.redact) : args.storyText,
    fidrecCheck: null,
  });
  return withoutAccountFact(input, moneyTakenFrom(args.facts, "me") !== null);
}

export function bankPackSystem(previousFailures: string | null): string {
  return `You are writing a complaint to a bank's complaints team on behalf of someone who lost money to a scam. Write it as them, in the first person ("I", "my"). It must be factual, respectful and calm. It is not legal advice and makes no legal conclusion.

GROUND RULES
Use only facts explicitly present in the provided JSON. Do not infer, assume, invent facts, or introduce external knowledge. If something is missing, leave it out or say it is not known. Never write "the user", "the claimant", "the complainant" or "the customer".
The letter is to the institution: address the institution as "you"; never write "the bank".
Do not say whether you (the institution) are liable, whether a refund is likely, or whether any rule was breached. Do not assert what the institution or the scammer did unless the confirmed facts say so. Do not say who added a payee unless the facts say so.
Do not use the word "unauthorised"; say "disputed payments" or "payments made as a result of the scam". If a password or one-time code was shared, say neutrally that you were deceived into giving the details.
Do not assess or mention the Shared Responsibility Framework (SRF), IMDA, telcos or mobile operators: GuideBuoy adds that section separately from fixed rules.

CONFIRMED FACTS (these override everything else in the input)
confirmed_facts holds the facts the person confirmed, each with a status.
- status "confirmed" or "claimant_only": state as fact, in the first person.
- status "not_sure" or "not_known": say it is not confirmed; never state a value for it.
Never state a date, amount, institution or reference that differs from confirmed_facts. primary_narrative is the person's own story: use it only for the order of events and context, never for a fact that confirmed_facts covers. If primary_narrative is null, write only from confirmed_facts. A fact listed in facts_not_confirmed, or missing from confirmed_facts, has no value in the complaint.
This document is itself the written complaint: never say whether a written complaint has been sent.
${ACCOUNT_SENTENCE_RULE}
Never list the payments one by one: payments_summary gives their number, total and dates, and the table shows each. When payments_summary is present, never say that no total is stated.
Never use the input's field names or internal names; describe the facts in ordinary words.
Never write "claimant-only", "claimant-reported", "excerpt", "payment summary", "case summary" or "confirmed case information": say "stated by me, with no document", "text" or "the confirmed facts".

OUTPUT
Return STRICT JSON only, with exactly these keys:
{
"title": "a short, plain title for the complaint",
"executive_summary": "the complaint: what happened, in order (how the contact started, what I did, the payments, what I did afterwards)",
"requested_resolution": "what I ask you to do: review the disputed payments and restore my funds; give me the findings of your investigation; and confirm which alerts, checks or holds applied to these payments"
}
Write ${BANK_PACK_MIN_WORDS + 80} to ${BANK_PACK_MAX_WORDS - 200} words in total, in plain prose.${previousFailures ? `

YOUR PREVIOUS ANSWER WAS REJECTED for these problems:
${previousFailures}
Fix these points and keep everything else faithful to the confirmed facts.` : ""}`;
}

// The fixed-wording version used when the model's prose can't be shown: the confirmed facts in plain first-person
// sentences, with nothing added.
export const BANK_PACK_FALLBACK_TITLE = "Complaint about disputed payments";

const LETTER_LABELS: Partial<Record<FactKey, string>> = {
  institution_names: "Bank or payment provider",
  account_types: "Accounts or cards the money was taken from",
  scam_type: "Type of scam",
  phishing_channel: "How the scammer first contacted me",
  credentials_or_otp_shared: "Whether I shared a password or one-time code",
  transactions: "The payments I dispute",
  total_loss: "Amount lost",
  date_discovered: "When I found out",
  reported_to_bank: "When I told you",
  bank_case_reference: "Case reference",
  written_complaint_sent: "Written complaint",
  reported_to_police: "Police report",
  police_report_number: "Police report number",
};

export function bankPackFallback(facts: SnapshotFacts): BankPackProse {
  const lines = (Object.keys(LETTER_LABELS) as FactKey[]).flatMap((key) => {
    const fact = facts[key];
    if (!fact) return [];
    if (key === "written_complaint_sent" && (fact.value as ReportedEvent | null)?.value === "no") return [];
    if (key === "account_types" && moneyTakenFrom(facts, "me")) return [];
    const value = fact.label === "not_sure" || fact.label === "not_known" ? "not confirmed" : formatFactValue(key, fact.value);
    return [`- ${LETTER_LABELS[key]}: ${value}`];
  });
  return {
    title: BANK_PACK_FALLBACK_TITLE,
    executive_summary: [
      "I am writing to complain about payments made from my account as a result of a scam. These are the facts as I have confirmed them:",
      ...lines,
    ].join("\n"),
    requested_resolution: BANK_REQUEST_SENTENCE,
  };
}

type ReportedKey = "reported_to_bank" | "written_complaint_sent" | "reported_to_police";
const REPORTED_EVENTS: Array<[ReportedKey, string]> = [
  ["reported_to_bank", "I reported the scam to you"],
  ["written_complaint_sent", "I sent a written complaint"],
  ["reported_to_police", "I reported the scam to the police"],
];

function confirmedValue<T>(facts: SnapshotFacts, key: FactKey): T | null {
  const fact = facts[key];
  return fact && (fact.label === "confirmed" || fact.label === "claimant_only") ? (fact.value as T) : null;
}

/** Timeline from the confirmed facts: each payment, when the person found out, and who they told. Dated items first. */
/** A single payment as a line of its own; several as their count, total and dates, which the line states itself. */
export function paymentTimelineItem(list: readonly Transaction[]) {
  if (!list.length) return null;
  if (list.length === 1) {
    const [t] = list;
    return { item: { ...(t.date ? { date: t.date } : {}), event: `Payment of ${formatMoney(t.amount)}${t.payee ? ` to ${t.payee}` : ""}` }, summed: null };
  }
  const first = list.map((t) => t.date).filter((d): d is string => Boolean(d)).sort()[0];
  const item: { date?: string; event: string } = { ...(first ? { date: first } : {}), event: summariseTransactions(list) };
  return { item, summed: item };
}

export function bankPackTimeline(facts: SnapshotFacts): Array<{ date?: string; event: string }> {
  const items: Array<{ date?: string; event: string }> = [];
  const payments = paymentTimelineItem(confirmedValue<Transaction[]>(facts, "transactions") ?? []);
  if (payments) items.push(payments.item);
  const discovered = confirmedValue<string>(facts, "date_discovered");
  if (discovered) items.push({ date: discovered, event: "I found out about the scam" });
  for (const [key, event] of REPORTED_EVENTS) {
    const reported = confirmedValue<ReportedEvent>(facts, key);
    if (reported?.value === "yes") items.push({ ...(reported.date ? { date: reported.date } : {}), event });
  }
  // Item 15: the bank's reply, sorted by its date, which the sentence itself states.
  const reply = confirmedValue<BankReply>(facts, "bank_reply");
  // An acknowledgement is stated as one (12.17 O-5); an interim or final reply keeps "My bank replied".
  const acknowledged = reply?.status === "acknowledged";
  const replyItem = reply && reply.status !== "none" && reply.status !== "not_final"
    ? {
      ...(reply.date ? { date: reply.date } : {}),
      event: acknowledged ? "You acknowledged my report." : bankReplySentence(reply.status === "final_reply", formatDate(reply.date)),
    }
    : null;
  if (replyItem) items.push(replyItem);
  items.sort((a, b) => (a.date && b.date ? a.date.localeCompare(b.date) : a.date ? -1 : b.date ? 1 : 0));
  // The summed payments and a reply's own sentence state their dates; any other entry with none says so.
  return items.map((item) => {
    if (item === payments?.summed || (item === replyItem && !acknowledged && item.date)) return { event: item.event };
    return item.date ? item : { event: `Date not given: ${item.event}` };
  });
}

// Part B walk-through (25 Nov). PB-10: dates read "3 Oct 2026", as everywhere else in the packs. PB-11: the payments
// table shows words, not system values ("method: account_transfer", lower-case column names).
export function withDisplayDates(items: Array<{ date?: string; event: string }>): Array<{ date?: string; event: string }> {
  return items.map((item) => (item.date ? { ...item, date: formatDate(item.date) ?? item.date } : item));
}

export function bankPackTransactions(facts: SnapshotFacts, findings: readonly EvidenceFinding[] = []): Array<Record<string, string>> {
  return transactionRows(confirmedValue<Transaction[]>(facts, "transactions") ?? [], paymentsByDocument(findings).map((d) => d.payments));
}

export interface BankPackReport {
  report_version: typeof BANK_PACK_VERSION;
  title: string;
  executive_summary: string;
  requested_resolution: string;
  timeline: Array<{ date?: string; event: string }>;
  disputed_transactions: Array<Record<string, string>>;
  total_loss: string | null;
  evidence_checklist: Array<{ label: string; present: boolean; differs?: boolean; optional?: boolean }>;
  /** The same list for the screen, which speaks to "you" (Elena, 1 Dec 2026). Only printed packs use the other. */
  screen_checklist: Array<{ label: string; present: boolean; differs?: boolean; optional?: boolean }>;
  /** How the rules may apply, per portion of the loss: the free evaluation's server-written section (rules/srf.ts). */
  rules_assessment: string;
  /** Only with the switch on: "Remedy sought", which stands in place of "Requested resolution" (U-2). */
  remedy_sought?: string[];
  /** "model" or "fallback" (the fixed-wording version). */
  prose_source: "model" | "fallback";
  /** Only with FIDREC_UPDATE_SECTIONS_ENABLED on (absent otherwise, so the report is as before): the requests for
   * missing technical records (brief v5, decision 9). */
  update_record_requests?: string[];
  /** Only with the switch on: U-26 until L-57, what the refuse-only check held back (counts and document IDs, never text). */
  update_records_refusals?: { quotes_dropped: number; rows_refused: number; lines_refused: number; document_ids: string[] };
  /** Only with the switch on: the line above those requests, with the period asked for (W-13b). */
  update_requests_opening?: string | null;
  /** Only with the switch on: B-12, under those requests. */
  update_records_asked?: string | null;
  /** Only with the switch on: what EUPG Section 8 says, for a dispute reported on or after 16 June 2025 (Decision 8). */
  update_section8?: BankPackUpdate["section8"];
  /** Only with the switch on: pinned citations and statement revisions (3.2 rule 4), and run flags. */
  update_citations?: BankPackUpdate["citations"];
  update_statements?: BankPackUpdate["statements"];
  update_flags?: BankPackUpdate["flags"];
  update_generated_on?: string;
}

/** U-26 until L-57: counts and document IDs only, never the held-back text. Absent where no count was made. */
const refusalsField = (r: RecordsRefusals | undefined) =>
  r ? { update_records_refusals: { quotes_dropped: r.quotesDropped, rows_refused: r.rowsRefused, lines_refused: r.linesRefused, document_ids: r.documentIds } } : {};

export function assembleBankPack(args: {
  prose: BankPackProse;
  source: "model" | "fallback";
  facts: SnapshotFacts;
  findings: readonly EvidenceFinding[];
  /** The update's lines, when FIDREC_UPDATE_SECTIONS_ENABLED is on. Absent: the report is unchanged. */
  update?: BankPackUpdate | null;
}): BankPackReport {
  const { facts } = args;
  const { shown, missing, differs } = evidenceLists(facts, args.findings, { voice: "complainant" });
  const loss = confirmedValue<Money>(facts, "total_loss");
  const printed = args.update
    ? { remedy_sought: args.update.remedy, update_record_requests: args.update.requests, ...refusalsField(args.update.recordsRefusals), update_records_asked: args.update.recordsAsked, update_requests_opening: args.update.requestsOpening, update_section8: args.update.section8 }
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
  // The screen's list, in the screen's words; added after the pack's wording rules so they stay as written.
  const screen = evidenceLists(facts, args.findings);
  const screenChecklist = [
    ...screen.shown.map((label) => ({ label, present: true, ...(screen.differs.includes(label) ? { differs: true } : {}) })),
    ...screen.missing.map((label) => ({ label, present: false })),
    ...(args.update?.creditBureauSuggestion ? [{ label: CREDIT_BUREAU_REPORT_SUGGESTION, present: false, optional: true }] : []),
  ];
  const report = withCapitalComplainant<Omit<BankPackReport, "screen_checklist">>({
    report_version: BANK_PACK_VERSION,
    ...args.prose,
    executive_summary: withAccountSentence(args.prose.executive_summary, moneyTakenFrom(facts, "me")),
    timeline: withDisplayDates(bankPackTimeline(facts)),
    disputed_transactions: bankPackTransactions(facts, args.findings),
    // A difference the person confirmed is stated beside the amount (12.11).
    total_loss: [loss ? formatMoney(loss) : null, differenceNote(facts, "claimant")].filter(Boolean).join(". ") || null,
    evidence_checklist: [
      ...shown.map((label) => ({ label, present: true, ...(differs.includes(label) ? { differs: true } : {}) })),
      ...missing.map((label) => ({ label, present: false })),
      // A-18, switch on only.
      ...(args.update?.creditBureauSuggestion ? [{ label: args.update.creditBureauSuggestion, present: false, optional: true }] : []),
    ],
    rules_assessment: srfAssessmentText(assessSrf(srfFactsFromSnapshot(facts)), "complainant"),
    prose_source: args.source,
  });
  // The update's lines are the person's own requests and reviewed statements: neither is reworded.
  return { ...report, screen_checklist: screenChecklist, ...printed, ...pinned };
}
