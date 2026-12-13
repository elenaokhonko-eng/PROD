// The bank pack's lines from the FIDReC update (Lane 6, assembly), printed only with FIDREC_UPDATE_SECTIONS_ENABLED on:
//
// 1. The request for the institution's records (brief v5, decision 9; U-22): every record the FIDReC pack reads, asked
//    for in each case with a disputed payment, since a record the case holds may still lack a point.
// 2. What EUPG Section 8 says (review of 24 Nov 2026, Decision 8), for a dispute reported on or after 16 June 2025, as
//    reviewed statements with their paragraph references and link: `eupg.section8.charges` in every such case,
//    `eupg.section8.credit_records` where a disputed payment was made with a credit card, then
//    `eupg.section8.outofscope`. The lines state what the Guidelines say; they say nothing about what the institution
//    has or has not done. A statement with no approved revision for the wording in force is not printed (flagged).
//
// Plain TypeScript for Deno and Node: relative imports with .ts extensions, no npm imports.

import type { AccountType, ReportedEvent, Transaction } from "../keys.ts";
import { letterRecordsSentence } from "../records-asked.ts";
import { BANK_FINDINGS_SENTENCE, remedyLines } from "../remedy.ts";
import { creditCardPayments, isCreditBureauReportType, SECTION_8_FROM } from "../rules/dispute-charges-checks.ts";
import { CREDIT_BUREAU_REPORT_SUGGESTION_PACK, suggestsCreditBureauReport } from "../free-sections.ts";
import type { SnapshotFacts } from "../validate-output.ts";
import type { ChargeOnDisputedAmount, ClauseCitation, ClauseProvider, IsoDate, SectionFlag } from "./contract.ts";
import { clauseWords } from "./render.ts";
import { disputedPayments } from "./section-input.ts";
import { formatDate, SectionWriter } from "./section-writer.ts";

// W-13b, approved by Elena, 30 Nov 2026, 15:25 (requirement U-22): the heading is in bank-pack-pdf.ts, then this opening
// line and the requests, in the letter's own voice: it speaks to the institution as "you".
export const RECORD_REQUESTS_OPENING = (from: string, to: string) =>
  `Please give me your records for my account and card from ${from} to ${to}, covering each point below. Where you hold no record for a point, or will not provide it, please say so for that point.`;

export const RECORD_REQUESTS: readonly string[] = [
  "Logins: for each login, the date and time, the device ID, the IP address, whether it was through your app or a browser, and how it was authenticated (digital token, one-time password or another way).",
  "Devices: for each device ID, the type of device, whether it is an installation of your app or a browser, and when it was first registered on my account.",
  "Digital token: each activation or registration, with the date and time, the device ID, how it was verified, whether Singpass Face Verification was carried out, and where any activation code was sent.",
  "Changes to my account: each payee added, transaction limit changed, notification setting changed and contact detail changed, with the date and time, the device ID and how it was authorised.",
  "Alerts and codes: each alert, one-time code and approval request you sent, with the date and time, what it was about, how it was sent, and the phone number, email address or device it went to. Also the amount above which you sent me payment alerts at the time.",
  "Payments from my account: for each disputed payment, the date and time, the device ID, the IP address, whether it was through your app or a browser, how it was authenticated and the result.",
  "Card payments: for each disputed card payment, the date and time, the merchant, how the card details were entered, the authentication used (for example 3-D Secure with a one-time code or a digital token), the result, where any code was sent, and the device or token that approved it. For any card added to a mobile wallet: when, on which device, how it was verified and when it was removed.",
  "Holds and blocks: whether any of the disputed payments was held, declined or flagged for review, and the date and time access to my account or card was blocked.",
  "My report: the date and time you recorded my report of the disputed payments, and how I made it.",
  "The balance of my account immediately before the first disputed payment.",
  "The meaning of each column and code in the records you provide, and whether the records are complete for the dates above.",
];

/**
 * U-22: what each "the records do not show" line of the FIDReC pack is covered by, by request number. A test reads the
 * lines out of the code and fails on one that is neither here nor in RECORD_REQUEST_GAPS.
 */
export const RECORD_REQUEST_COVERS: ReadonlyArray<{ says: RegExp; requests: number[] }> = [
  { says: /how the login was authenticated/, requests: [1] },
  { says: /what type of device each ID identifies/, requests: [2] },
  { says: /logins or high-risk activities from this device/, requests: [1, 4] },
  { says: /a digital token activated or a device registered/, requests: [3, 2] },
  { says: /how it was authorised|how adding the card was verified|card (?:added to|being removed from) (?:a |the )?(?:mobile )?wallet/, requests: [3, 4, 7] },
  { says: /an alert about the|alert threshold/, requests: [5] },
  { says: /time of every disputed payment/, requests: [6, 7] },
  { says: /card payments? (?:were|was) authenticated|how \$\{.*\} of the card payments|how \$\{n === 1|which device or token authenticated|how (?:this payment was|they were)/, requests: [6, 7] },
  { says: /how this payment was made|who approved these payments|authentication method the record does not show|entry mode the record does not show|card scheme for/, requests: [7] },
  { says: /access being blocked|payment \$\{.*was blocked or held|\$\{blockedWhat\} blocked/, requests: [8] },
  { says: /reported to the institution|reported the (?:disputed transactions|payment)|contacted the institution|asked for a dispute/, requests: [9] },
  { says: /balance immediately before/, requests: [10] },
  { says: /record from the institution of logins, devices and alerts|\$\{reported\}/, requests: [1, 5] },
  { says: /record from the institution of how card payments were authenticated/, requests: [7] },
  { says: /date of this payment|every disputed payment in Singapore dollars/, requests: [6, 7] },
];

/** Lines no request covers, with why. W-13b's eleven requests do not ask for these. */
export const RECORD_REQUEST_GAPS: ReadonlyArray<{ says: RegExp; why: string }> = [
  { says: /credentials, card details or code were given|statement about this device/, why: "the Complainant's own account" },
  { says: /asked the institution for its records|what the institution supplied|supporting information was given|asked the institution to dispute/, why: "what passed between the Complainant and the institution about the dispute" },
  { says: /final reply|outcome the reply states|assesses the account holder|treated the case as complex|word the institution's letters use/, why: "the institution's reply to the complaint" },
  { says: /requests to pay|charges on the disputed amount|amount was repaid|credit bureau|FIDReC starting/, why: "charges, requests to pay, repayment and credit reporting" },
  { says: /commerce indicator|security level indicator|terminal was attended|processed by the scheme|reported this payment to/, why: "card scheme details" },
  { says: /whether what \$\{ref\} (?:sets out|says)|\$\{c\.notShown\}/, why: "a general ending, not a point of its own" },
];

const nextDay = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/**
 * The period of the request (Elena, 15:19): from 24 hours before the first disputed payment to the day access was blocked
 * or, where that is not known, the day of the report. Dates only print, and 24 hours before any time on a day falls on
 * the day before. Null where either end is not known.
 */
export function recordsPeriod(facts: SnapshotFacts): { from: string; to: string } | null {
  const dates = disputedPayments(facts).map((p) => p.date).filter((d): d is string => Boolean(d)).sort();
  const events = usable<Array<{ kind: string; timestamp: string | null; fromAlerts?: boolean }>>(facts, "access_events") ?? [];
  const blocked = events.filter((e) => e.kind === "account_blocked" && !e.fromAlerts && e.timestamp).map((e) => e.timestamp!).sort()[0];
  const reported = usable<ReportedEvent>(facts, "reported_to_bank");
  const to = blocked ?? (reported?.value === "yes" ? reported.date : null);
  return dates.length && to ? { from: nextDay(dates[0].slice(0, 10), -1), to: to.slice(0, 10) } : null;
}

export const SECTION_8_STATEMENT_KEYS = {
  charges: "eupg.section8.charges",
  creditRecords: "eupg.section8.credit_records",
  outOfScope: "eupg.section8.outofscope",
} as const;

export interface BankPackUpdate {
  /** The opening line of the request, with its two dates; null where either date is not known. */
  requestsOpening: string | null;
  /** The records asked for, in order; the letter numbers them. */
  requests: string[];
  /** B-12: what has come of asking for these records; null unless the person said. */
  recordsAsked: string | null;
  /** A-18: the optional credit bureau report, suggested in a credit card case where none was provided; else null. */
  creditBureauSuggestion: string | null;
  /** U-2, "Remedy sought": B-5, and B-6 where there are charges. */
  remedy: string[];
  /** What Section 8 says: each approved statement with its paragraph references and link. */
  section8: Array<{ statementKey: string; text: string; references: string }>;
  /** Pinned (3.2 rule 4): the clauses behind the printed statements, and the statement revisions. */
  citations: ClauseCitation[];
  statements: Array<{ statementKey: string; statementId: string; revision: number; onDate: IsoDate }>;
  flags: SectionFlag[];
  generatedOn: IsoDate;
}

const usable = <T>(facts: SnapshotFacts, key: string): T | null => {
  const fact = facts[key as keyof SnapshotFacts];
  return fact && (fact.label === "confirmed" || fact.label === "claimant_only") ? (fact.value as T) : null;
};

export async function buildBankPackUpdate(args: {
  facts: SnapshotFacts;
  /** evidence_processed_v2 types of the case's ready documents (verified_document_type). */
  documentTypes: ReadonlyArray<string | null>;
  provider: ClauseProvider;
  generatedOn: IsoDate;
}): Promise<BankPackUpdate> {
  const { facts } = args;
  const payments = disputedPayments(facts);
  const period = recordsPeriod(facts);
  const requestsOpening = period ? RECORD_REQUESTS_OPENING(formatDate(period.from), formatDate(period.to)) : null;
  const requests = payments.length ? [...RECORD_REQUESTS] : [];

  const w = new SectionWriter("disputed_amount_charges", { provider: args.provider, evidenceIds: {} });
  const section8: BankPackUpdate["section8"] = [];
  const statements: BankPackUpdate["statements"] = [];
  const reported = usable<ReportedEvent>(facts, "reported_to_bank");
  const reportedOn = reported?.value === "yes" && reported.date ? reported.date.slice(0, 10) : null;
  if (reportedOn && reportedOn >= SECTION_8_FROM && payments.length) {
    const accountTypes = usable<AccountType[]>(facts, "account_types") ?? [];
    const keys: string[] = [SECTION_8_STATEMENT_KEYS.charges];
    if (creditCardPayments(payments, accountTypes).length) keys.push(SECTION_8_STATEMENT_KEYS.creditRecords);
    keys.push(SECTION_8_STATEMENT_KEYS.outOfScope);
    for (const key of keys) {
      const line = await w.readStatement(key, reportedOn);
      if (line.text === null || line.statementId === null || line.revision === null) continue;
      const cited = line.clauseKeys.map((k) => w.citations.find((c) => c.clauseKey === k && c.onDate === reportedOn)).filter((c): c is ClauseCitation => Boolean(c));
      const title = cited[0]?.documentTitle ?? null;
      const refs = cited.map((c) => clauseWords(c.clauseKey, c.clauseRef ?? null));
      const url = cited.find((c) => c.sourceUrl)?.sourceUrl ?? null;
      section8.push({ statementKey: key, text: line.text, references: [refs.join(", "), title, url].filter(Boolean).join("; ") });
      statements.push({ statementKey: key, statementId: line.statementId, revision: line.revision, onDate: reportedOn });
    }
  }
  const creditBureauSuggestion =
    suggestsCreditBureauReport(usable<AccountType[]>(facts, "account_types")) && !args.documentTypes.some(isCreditBureauReportType)
      ? CREDIT_BUREAU_REPORT_SUGGESTION_PACK
      : null;

  return { requestsOpening: requests.length ? requestsOpening : null, requests, creditBureauSuggestion,
    recordsAsked: letterRecordsSentence(usable<ReportedEvent>(facts, "access_record_requested"), formatDate),
    remedy: [
      ...remedyLines("me", usable<Transaction[]>(facts, "transactions") ?? [], usable<ChargeOnDisputedAmount[]>(facts, "charges_on_disputed_amount") ?? []),
      BANK_FINDINGS_SENTENCE,
    ],
    section8, citations: w.citations, statements, flags: w.flags, generatedOn: args.generatedOn };
}

