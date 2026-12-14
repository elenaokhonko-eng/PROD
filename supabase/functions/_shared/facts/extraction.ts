// Model extraction of candidate facts from ONE source at a time (design 4.1). The model sees a single story, answer
// or document and is told not to reconcile. Its output is untrusted: every value is normalised, and a value whose
// quote does not appear in the source text is dropped.

import {
  type AccountType,
  type BankReplyOutcome,
  type BankReplyStatus,
  CREDENTIALS_OPTIONS,
  type CredentialsShared,
  describedAs,
  type FactKey,
  type ImpersonatedEntityType,
  type Instrument,
  type Money,
  PHISHING_CHANNEL_OPTIONS,
  type PhishingChannel,
  SCAM_TYPE_OPTIONS,
  type ScamType,
  type SourceType,
  type Transaction,
} from "./keys.ts";
import type { FactCandidate } from "./reconcile.ts";
import { type EvidenceItem, isEvidenceItem } from "../evidence-minimums.ts";
import { issuerInHeading, normaliseInstitution } from "./institutions.ts";
import { normaliseDate, normaliseMoney, normaliseYesNo } from "./normalise.ts";
import { storySentenceWithAmount } from "./story-amount.ts";
import { DATE_PATTERN } from "./validate-output.ts";
import {
  ACCESS_EVENT_KINDS,
  type AccessEvent,
  CARD_AUTHENTICATION_RESULTS,
  CARD_AUTHENTICATIONS,
  CARD_DISPUTE_STATUSES,
  CARD_SCHEMES,
  type CardAuthEvent,
  type ChargeOnDisputedAmount,
  type CreditAccountStatus,
  type CreditAccountStatusSource,
  type CreditBureauReport,
  type CreditBureauReportSource,
  DISPUTED_AMOUNT_CHARGE_KINDS,
  DISPUTED_AMOUNT_REQUEST_SOURCES,
  type DisputedAmountPaymentRequest,
  ENTRY_MODES,
  type FidrecDisputeDates,
  OPTIONAL_UPDATE_DOCUMENT_TYPES,
  type IsoDateTime,
  POLICE_REPLY_DOCUMENT_TYPE,
  type PoliceInvestigationReply,
  TECHNICAL_RECORD_DOCUMENT_TYPES,
  type TechnicalRecordDocumentType,
  TOKEN_ACTIVATION_METHODS,
  WALLET_PROVISIONING_AUTHENTICATIONS,
} from "./update/contract.ts";

// v4: the FIDReC update's facts and the two technical-record document types (brief v5, Phase 3).
export const FACT_EXTRACTION_PROMPT_VERSION = "fact-extract-v4";

const ACCOUNT_TYPES: AccountType[] = ["savings_or_current", "debit_card", "credit_card", "ewallet", "investment", "other"];
const SCAM_TYPES: readonly ScamType[] = SCAM_TYPE_OPTIONS;
const CHANNELS: readonly PhishingChannel[] = PHISHING_CHANNEL_OPTIONS;
const CREDENTIALS: readonly CredentialsShared[] = [...CREDENTIALS_OPTIONS, "unsure"];

// What kind of document a source is, and which facts that kind of document can speak to (finding A7). A bank's
// email about a card dispute can say what the bank was told or replied; it cannot say how the scam happened.
// The two technical-record types (brief 3a) are the institution's own records: logins, devices and alerts; and how
// each card payment was authenticated. Only they can supply or contradict access_events and card_auth_events.
export const DOCUMENT_TYPES = [
  "bank_statement",
  "card_statement",
  "bank_correspondence",
  "police_report",
  "scam_message",
  ...TECHNICAL_RECORD_DOCUMENT_TYPES,
  "payment_alerts",
  // credit_bureau_report (decision 8) and police_reply (CR-1): optional, never required, not part of the evidence check.
  ...OPTIONAL_UPDATE_DOCUMENT_TYPES,
  "other",
] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

const MONEY_FACTS: FactKey[] = ["institution_names", "account_types", "transactions", "total_loss", "amount_recovered_or_offered"];
const SCAM_FACTS: FactKey[] = ["scam_type", "phishing_channel", "credentials_or_otp_shared", "impersonated_entity_type", "date_discovered"];
// A record from the institution can hold both lists (a combined export), so either type supplies either list.
const TECHNICAL_RECORD_FACTS: FactKey[] = [
  "institution_names",
  "access_events",
  "card_auth_events",
  "token_activation_method",
  "transaction_alert_threshold",
];
const SECTION8_STATEMENT_FACTS: FactKey[] = ["disputed_amount_payment_requests", "charges_on_disputed_amount"];
const DOCUMENT_FACTS: Record<DocumentType, ReadonlySet<FactKey>> = {
  // The balance before the first disputed payment is read from a bank statement only (brief 3b, 4a).
  // A statement also shows requests to pay the disputed amount and charges on it (EUPG Section 8, decision 8).
  bank_statement: new Set([...MONEY_FACTS, "balance_before_first_disputed_payment", ...SECTION8_STATEMENT_FACTS]),
  card_statement: new Set([...MONEY_FACTS, ...SECTION8_STATEMENT_FACTS]),
  bank_correspondence: new Set([
    ...MONEY_FACTS,
    "reported_to_bank",
    "bank_case_reference",
    "written_complaint_sent",
    "bank_reply",
    "access_record_requested",
    "card_dispute_requested",
    "card_dispute_response",
    "institution_fault_label",
    "transaction_alert_threshold",
    "token_activation_method",
    // EUPG Section 8 (decision 8): reminders and letters; a letter can mention a report to a credit bureau or the
    // dispute with FIDReC.
    "disputed_amount_payment_requests",
    "credit_bureau_reports",
    "fidrec_dispute_dates",
    // The account's status as the institution's letter gives it (Elena, 25 Nov 2026).
    "credit_account_status",
  ]),
  // A police report is first of all evidence of the police report: its number and date (walkthrough, 8 Nov).
  police_report: new Set(["reported_to_police", "police_report_number", ...SCAM_FACTS, "transactions", "total_loss", "account_types", "reported_to_bank"]),
  scam_message: new Set(["scam_type", "phishing_channel", "impersonated_entity_type"]),
  bank_access_record: new Set(TECHNICAL_RECORD_FACTS),
  card_authentication_record: new Set([...TECHNICAL_RECORD_FACTS, "transactions", "account_types"]),
  // U-12: screenshots of the bank's alerts give events and their times only.
  payment_alerts: new Set(["access_events"]),
  // A bureau report states reports of the disputed amount only where its words name them (#81), and the account's status
  // (overdue, default, current) as it stands (credit_account_status, 25 Nov 2026).
  credit_bureau_report: new Set(["credit_bureau_reports", "credit_account_status"]),
  // CR-1: the police's reply speaks only to what it says about the investigation; anything else it repeats is context.
  police_reply: new Set(["police_investigation_reply"]),
  other: new Set(),
};

export function isTechnicalRecordType(type: DocumentType | null): type is TechnicalRecordDocumentType {
  return type !== null && (TECHNICAL_RECORD_DOCUMENT_TYPES as readonly string[]).includes(type);
}

// A record is a list of time-stamped lines. A letter that only describes logins or payments in prose stays
// bank_correspondence (brief 3a), so a technical type needs at least two lines carrying a time of day.
const RECORD_LINE_TIME = /\b(?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d)?\b/;
export const MIN_RECORD_LINES = 2;

export function looksLikeRecord(text: string): boolean {
  return text.split(/\r?\n/).filter((line) => RECORD_LINE_TIME.test(line)).length >= MIN_RECORD_LINES;
}

// A debit card is named, never inferred: it was pre-ticked from a savings statement (browser check, 29 Nov 2026).
const NAMES_A_DEBIT_CARD = /debit[\s\/-]*(atm[\s\/-]*)?card/i;

export const DOCUMENT_CONFIDENCE_THRESHOLD = 0.7;

// A police report retells the scam, so the model can take it for a scam message; then its police facts were only
// context and a different report number raised no conflict (walkthrough, 8 Nov). Police-report markers in the opening
// lines decide. A bank letter that asks for a police report does not open with them.
const POLICE_REPORT_OPENING = /singapore police force|police report (?:acknowledg(?:e)?ment|receipt|no\.?|number)|\breport no\.?\s*[:#]?\s*[A-Z]{0,2}\/?\d{6,}/i;

// The report's own number, near the top of a police report: "Report No: G/20241031/0000", "Police report no. A2026...".
const POLICE_REPORT_NUMBER = /\breport\s+(?:no\.?|number)\s*[:#.]?\s*([A-Z]{0,2}\/?\d{6,}(?:\/\d{1,6})?)/i;

// Words that make an amount a total rather than one payment: "totalling S$2,549", "S$2,549 in total", "a total of".
const STATES_A_TOTAL = /\btotal(?:l)?ing\b|\bin total\b|\ba total of\b/i;

// The quoted words must speak of the thing they are given for (Elena, 29 Nov 2026): being somewhere in the source is
// not enough. "Money then left my account" was accepted as "not told the bank" (staging). What is dropped here is
// asked of the person.
const TOLD = /\b(told|tell|report(ed|ing|s)?|call(ed|ing|s)?|phone[ds]?|phoning|inform(ed|ing|s)?|notif(y|ied|ies)|contact(ed|ing|s)?|rang|alert(ed|s)?|complain(ed|t|ts|ing|s)?|wrote|written|e-?mail(ed|s)?|spoke|visited|reached|hotline|dispute[ds]?)\b/i;
const SPEAKS_OF: Record<string, RegExp> = {
  reported_to_bank: TOLD,
  reported_to_police: /\bpolice\b|\bSPF\b|\breport\s*(no\b|number)/i,
  written_complaint_sent: /complain|dispute|\bletter\b|\bwrote\b|\bwritten\b|e-?mail|submitted|\bform\b|appeal/i,
  bank_reply: /repl(y|ied|ies)|respon|answer|\bletter\b|decid|decision|reject|declin|refus|offer|refund|reimburs|credit|acknowledg|outcome|investigat|\bfinal\b|regret|unable|not able|received your|got back|\bheard\b|\binterim\b|bank (has )?(said|says|told|wrote|emailed|called)/i,
};
// "No", and "no reply yet", need words that say so.
const SAYS_NOT = /\b(no|not|never|nothing|none|without|yet|awaiting|waiting|pending|still|nor|neither|interim)\b|n['’]t\b|further time|more time/i;

function statesIt(factKey: string, quote: string, negative: boolean, documentType: DocumentType | null = null): boolean {
  // A police report is itself the report, and a bank's letter is itself the reply: their words need not name it.
  if (!negative && ((documentType === "police_report" && factKey === "reported_to_police") || (documentType === "bank_correspondence" && factKey === "bank_reply"))) return true;
  // From a document that cannot state this fact the value is kept for the record only and never compared (A7).
  if (documentType && !DOCUMENT_FACTS[documentType].has(factKey as FactCandidate["factKey"])) return true;
  if (!SPEAKS_OF[factKey].test(quote) || (negative && !SAYS_NOT.test(quote))) return false;
  // "I made a police report" says nothing about the bank.
  return !(factKey === "reported_to_bank" && /\bpolice\b/i.test(quote) && !/\b(bank|issuer|hotline|institution)\b/i.test(quote));
}

// The kinds of document each checklist item can be (evidence-minimums.ts); the first is used for a marked document
// the model read as something else.
const MARKED_DOCUMENT_TYPES: Record<EvidenceItem, readonly DocumentType[]> = {
  payment_proof: ["bank_statement", "card_statement"],
  police_report: ["police_report"],
  bank_reply_or_complaint: ["bank_correspondence"],
  scam_message: ["scam_message"],
};

export function documentTypeOf(modelType: unknown, text: string): DocumentType {
  const declared = oneOf(DOCUMENT_TYPES, modelType) ?? "other";
  // The police's own reply (CR-1) opens with the police's name too; it stays a reply.
  if (
    declared !== "police_report" && declared !== "bank_correspondence" && declared !== POLICE_REPLY_DOCUMENT_TYPE &&
    POLICE_REPORT_OPENING.test(text.slice(0, 600))
  ) {
    return "police_report";
  }
  if (isTechnicalRecordType(declared) && !looksLikeRecord(text)) return "bank_correspondence";
  return declared;
}

export function documentCanContradict(documentType: DocumentType, factKey: FactKey, confidence: number | null): boolean {
  return DOCUMENT_FACTS[documentType].has(factKey) && confidence !== null && confidence >= DOCUMENT_CONFIDENCE_THRESHOLD;
}
const INSTRUMENTS: Instrument[] = ["account_transfer", "sg_card", "ewallet", "other"];
const REPLY_STATUSES: BankReplyStatus[] = ["none", "acknowledged", "interim", "final_reply"];
const REPLY_OUTCOMES: BankReplyOutcome[] = ["rejected", "partial_offer", "full_offer", "other"];
const IMPERSONATED: ImpersonatedEntityType[] = ["bank_or_fi", "government", "other_business", "private_person", "unsure"];

const TEMPLATE = {
  document_type: `${DOCUMENT_TYPES.join("|")} (documents only)`,
  institutions: [{ name: "string", quote: "string" }],
  account_types: [{ value: ACCOUNT_TYPES.join("|"), quote: "string" }],
  scam_types: [{ value: SCAM_TYPES.join("|"), quote: "string" }],
  phishing_channel: { value: CHANNELS.join("|"), quote: "string" },
  credentials: { value: CREDENTIALS.join("|"), quote: "string" },
  transactions: [{ date: "YYYY-MM-DD|null", amount: "number", currency: "SGD|USD|...", payee: "string|null", card_last4: "string|null", instrument: INSTRUMENTS.join("|"), quote: "string" }],
  total_loss: [{ amount: "number", currency: "string", account: `${ACCOUNT_TYPES.join("|")}|null`, quote: "string" }],
  reported_to_bank: { value: "yes|no", date: "YYYY-MM-DD|null", reference: "string|null", quote: "string" },
  written_complaint: { value: "yes|no", date: "YYYY-MM-DD|null", quote: "string" },
  bank_reply: { status: REPLY_STATUSES.join("|"), date: "YYYY-MM-DD|null", outcome: `${REPLY_OUTCOMES.join("|")}|null`, quote: "string" },
  reported_to_police: { value: "yes|no", date: "YYYY-MM-DD|null", reference: "string|null", quote: "string" },
  amount_recovered_or_offered: { amount: "number", currency: "string", quote: "string" },
  date_discovered: { date: "YYYY-MM-DD", quote: "string" },
  impersonated_entity_type: { value: IMPERSONATED.join("|"), quote: "string" },
  access_record_requested: { value: "yes|no", date: "YYYY-MM-DD|null", quote: "string" },
  card_dispute_requested: { value: "yes|no", date: "YYYY-MM-DD|null", channel: "string|null", quote: "string" },
  // EUPG Section 8 (decision 8): a credit bureau report, the institution's letter or the complainant's own account.
  credit_bureau_reports: [{ date: "YYYY-MM-DD|null", bureau: "string|null", quote: "string" }],
  fidrec_dispute_dates: { started: "YYYY-MM-DD|null", institution_informed: "YYYY-MM-DD|null", completed_or_closed: "YYYY-MM-DD|null", quote: "string" },
};

const DATE_TIME = "YYYY-MM-DDTHH:MM:SS+HH:MM|null";

// Only a document can state these (brief 3b), so stories and answers are not asked for them.
const DOCUMENT_TEMPLATE = {
  access_events: [{
    timestamp: DATE_TIME,
    kind: ACCESS_EVENT_KINDS.join("|"),
    device_label: "string|null",
    device_ref: "string|null",
    ip: "string|null",
    token_ref: "string|null",
    channel: "string|null",
    authorised_by: "string|null",
    sent_to: "string|null",
    authentication_result: "attempted|null",
    quote: "string",
  }],
  card_auth_events: [{
    timestamp: DATE_TIME,
    card_scheme: CARD_SCHEMES.join("|"),
    merchant: "string|null",
    merchant_country: "string|null",
    amount: "number|null",
    currency: "string|null",
    entry_mode: ENTRY_MODES.join("|"),
    authentication: CARD_AUTHENTICATIONS.join("|"),
    authentication_result: CARD_AUTHENTICATION_RESULTS.join("|"),
    sent_to: "string|null",
    device_label: "string|null",
    device_ref: "string|null",
    token_ref: "string|null",
    wallet_provisioned_at: DATE_TIME,
    wallet_device_label: "string|null",
    wallet_provisioning_authentication: `${WALLET_PROVISIONING_AUTHENTICATIONS.join("|")}|null`,
    wallet_provisioning_sent_to: "string|null",
    wallet_token_removed_at: DATE_TIME,
    quote: "string",
  }],
  card_dispute_response: { status: CARD_DISPUTE_STATUSES.join("|"), date: "YYYY-MM-DD|null", reason_stated: "string|null", outcome: "string|null", quote: "string" },
  institution_fault_label: { label: "string", conduct: "string|null", quote: "string" },
  balance_before_first_disputed_payment: { amount: "number", currency: "string", quote: "string" },
  transaction_alert_threshold: { amount: "number", currency: "string", set_by: "default|account_holder|not_known", quote: "string" },
  token_activation_method: { value: TOKEN_ACTIVATION_METHODS.join("|"), quote: "string" },
  // EUPG Section 8 (decision 8): statements, reminders and letters only.
  disputed_amount_payment_requests: [{ date: "YYYY-MM-DD|null", source: DISPUTED_AMOUNT_REQUEST_SOURCES.join("|"), amount: "number|null", currency: "string|null", quote: "string" }],
  charges_on_disputed_amount: [{ date: "YYYY-MM-DD|null", kind: DISPUTED_AMOUNT_CHARGE_KINDS.join("|"), amount: "number", currency: "string", description: "string|null", quote: "string" }],
  // A credit bureau report or the institution's letter only (Elena, 25 Nov 2026).
  credit_account_status: [{
    as_of: "YYYY-MM-DD|null",
    status_text: "string|null",
    account_name: "string|null",
    product_type: "string|null",
    overdue_balance: "string|null",
    cycle_codes: "string|null",
    lender: "string|null",
    last4: "string|null",
    facility: "string|null",
    bureau: "string|null",
    quote: "string",
  }],
  // The document's own date, once per document (a report's date of issue; a letter's date). Every status takes it.
  report_date: { date: "YYYY-MM-DD|null", quote: "string" },
  // CR-1: a police_reply only. quote is what the reply says about the investigation, word for word.
  police_investigation_reply: { date: "YYYY-MM-DD|null", date_line: "string|null", quote: "string" },
};

const SOURCE_DESCRIPTIONS: Record<SourceType, string> = {
  story: "the claimant's own account of what happened",
  answer: "one answer the claimant typed into a form",
  document: "the text of one document the claimant uploaded",
};

// Documents also give a confidence for every value; the template says so on each item.
function withConfidence(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withConfidence);
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, withConfidence(v)]);
    if ("quote" in (value as Record<string, unknown>)) entries.push(["confidence", "number 0-1"]);
    return Object.fromEntries(entries);
  }
  return value;
}

export function buildFactExtractionPrompt(sourceType: SourceType, sourceText: string): string {
  const template = sourceType === "document" ? withConfidence({ ...TEMPLATE, ...DOCUMENT_TEMPLATE }) : TEMPLATE;
  const documentRules = sourceType === "document"
    ? [
      "- bank_access_record: a record produced by the institution that lists logins, sessions, devices, digital-token",
      "  activation, IP addresses, payee, limit or contact-detail changes, alerts or SMS sent, or the account block.",
      "  card_authentication_record: a record produced by the institution that lists, per card payment, the time,",
      "  merchant, entry mode, how it was authenticated, where a code was sent, the device or token that approved it,",
      "  or a card added to a mobile wallet. Use these types even when the record arrives inside a letter; a letter",
      "  that only describes such events in prose is bank_correspondence.",
      "- payment_alerts: screenshots, or a list, of the alert messages a bank sent (SMS, app or email notifications), kept",
      "  by the claimant. It is not a statement. Give one access_events entry per alert, kind alert_sent unless the alert",
      "  reports a token activation, a new device login or another listed kind; payment_alert true where it reports a",
      "  payment.",
      "- access_events and card_auth_events: one entry per line of such a record, in the record's order. quote is that",
      "  line word for word. Copy device_label, device_ref, token_ref and ip exactly as written; null when the line has none.",
      "  authentication_result is attempted only where the line itself says attempted.",
      "  amount: the card payment's amount as the line states it; null when the line states none.",
      "  Timestamps with the offset the record gives; when it gives none, write the time as shown without an offset.",
      "- institution_fault_label: only the institution's own word or phrase for the claimant's conduct (for example",
      "  \"negligent\"), and the conduct it cites, from the institution's letter.",
      "- card_dispute_response: only what the institution's letter says it did about disputing the card payments.",
      "- balance_before_first_disputed_payment: only from a bank statement that shows a running balance: the balance",
      "  on the line immediately before the first of the transactions you listed.",
      "- credit_bureau_report: a report from a licensed credit bureau about the account holder's credit record.",
      "- disputed_amount_payment_requests: each request by the institution to pay the disputed amount (a statement",
      "  asking for payment of it, a reminder, a letter), with its date. charges_on_disputed_amount: each late fee,",
      "  interest or other charge the document shows as relating to the disputed transaction, with date and amount.",
      "  One entry per request or charge; quote is the line that shows it.",
      "- credit_account_status: only from a credit_bureau_report or the institution's letter: each status the document",
      "  gives for the account (for example overdue, in arrears, default, current), one entry per status line. status_text",
      "  is the status in the document's own words, copied exactly from quote; as_of is the date it is given for. This is",
      "  not a report of the disputed amount: a status line goes here, never in credit_bureau_reports. In a credit bureau",
      "  report, one entry for EVERY account line, whatever its status (current and paid as agreed too, not only overdue).",
      "  account_name is the account as the line names it, lender the lender it names, last4 the card's last four digits",
      "  where given; copy each exactly as written, null when not given. report_date: the document's own date (the report's",
      "  date of issue; for a letter, the letter's date), with the line that gives it as quote.",
      "  A report laid out as an account status history table (one row per account: Product Type, Grantor Bank, Account",
      "  Type, Date Open/Close, Overdue Balance, Last 12 cycles): one entry per row, quote = the whole row. lender = the",
      "  Grantor Bank cell; product_type, overdue_balance and cycle_codes copied exactly from the row's cells; status_text",
      "  only if the row itself has status words, otherwise null. Never interpret the cycle letters.",
      "- police_reply: an email or letter from the police to the complainant about the investigation of their police",
      "  report (its outcome or progress). Not the police report itself, which is police_report.",
      "- police_investigation_reply: only from a police_reply. quote is the sentence or sentences in which the police",
      "  state the outcome or status of the investigation, copied exactly and in full as written (for this quote only,",
      "  up to 80 words). Never summarise, shorten or reword it, and never state an outcome the words do not state.",
      "  date is the reply's own date (the letter's date, or the date the email was sent), and date_line the line that",
      "  gives that date, copied exactly; both null when the reply gives no date.",
    ]
    : [];
  return [
    `You extract facts from ONE source: ${SOURCE_DESCRIPTIONS[sourceType]}. Return one JSON object shaped like TEMPLATE.`,
    "Rules:",
    "- Use only this source. Do not infer, do not use outside knowledge, and do not try to reconcile with anything else.",
    "- Every value needs \"quote\": the exact words from the source (at most 25 words) that state it.",
    "- If the source does not clearly state a fact, set it to null (or an empty list). Never guess.",
    "- Dates as YYYY-MM-DD; amounts as numbers without currency symbols; enum fields use only the listed values.",
    "- A card payment's date: use the date the card was charged, not the posting date.",
    "- A payment's date: where the payment's own sentence gives no date, use the date an earlier sentence gives for these events.",
    "- instrument: sg_card for a credit, debit or charge card issued in Singapore; account_transfer for bank transfers",
    "  (including PayNow/FAST); ewallet for payments from an e-wallet such as GrabPay or PayLah!.",
    "- credentials: entered_on_fake_site_or_app when details were typed into a fake website or app; given_directly when",
    "  an OTP or password was told to the scammer by phone; given_in_message when it was sent in a message;",
    "  installed_app_or_malware when an app was installed.",
    "- institutions: the bank or provider that issued a statement, alert or letter is one of them, named as printed in",
    "  its heading.",
    "- transactions: one entry per payment the source states on its own, with the payee or merchant as printed. A total",
    "  of several payments is not a transaction: put it in total_loss.",
    "- scam_types: the kind of scam the source describes, never the bank's later handling of it.",
    "- total_loss: one entry per amount stated as lost, with the account or card it left from when the source says so.",
    "- A police report is itself evidence that the scam was reported to the police: reported_to_police is yes, with the",
    "  report's own number as reference and its date.",
    "- For a document: set document_type, and give every value \"confidence\" (0 to 1) that the document states it about",
    "  this scam. Correspondence about the dispute is bank_correspondence, even when it repeats the claimant's words.",
    "  bank_correspondence is only a letter, email or message from a bank or payment provider; an acknowledgement or",
    "  receipt that does not show it comes from one is other.",
    "- access_record_requested: whether the claimant asked the institution for its records of logins, devices or",
    "  card authentication. card_dispute_requested: whether the claimant asked the institution to dispute the card",
    "  payments (a chargeback), when, and how.",
    "- credit_bureau_reports: each time the source says non-payment of the disputed amount was reported to a credit",
    "  bureau, with the date and the bureau's name when given. The quote must itself name the disputed transaction, its",
    "  amount, the dispute, or the reporting of the amount (in a credit bureau report: the dispute or the disputed",
    "  transaction itself; a balance alone is not enough). A line that only gives an account's status (overdue, in",
    "  arrears, default, days past due) is not such a report: leave it out. fidrec_dispute_dates: only dates the source gives for",
    "  when dispute resolution with FIDReC started, when the institution was told of it, and when FIDReC completed or",
    "  closed the case.",
    ...documentRules,
    "",
    `TEMPLATE: ${JSON.stringify(template)}`,
    "",
    "SOURCE:",
    sourceText,
  ].join("\n");
}

function squash(text: string): string {
  return text.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();
}

// A quote may join lines of the source with ";" or "…" (gpt-6-luna does, 20 Nov 2026). It counts only when every part
// is in the source word for word, so nothing the source does not say gets through.
function quoted(sourceText: string, item: unknown): string | null {
  const quote = (item as { quote?: unknown } | null)?.quote;
  if (typeof quote !== "string" || !quote.trim()) return null;
  const source = squash(sourceText);
  const parts = quote.split(/\s*(?:;|…|\.\.\.)\s*/).map(squash).filter((part) => part.length > 0);
  const found = source.includes(squash(quote)) || (parts.length > 1 && parts.every((part) => part.length >= 3 && source.includes(part)));
  return found ? quote.trim().slice(0, 300) : null;
}

function oneOf<T extends string>(allowed: readonly T[], value: unknown): T | null {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : null;
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function confidenceOf(item: unknown): number | null {
  const value = (item as { confidence?: unknown } | null)?.confidence;
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), 1) : null;
}

export function parseFactExtraction(
  raw: unknown,
  sourceText: string,
  source: { sourceType: SourceType; sourceRef: Record<string, unknown> },
): FactCandidate[] {
  const out = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const candidates: FactCandidate[] = [];
  const institutions = list(out.institutions)
    .map((i) => ({ institution: normaliseInstitution((i as { name?: unknown })?.name), quote: quoted(sourceText, i) }))
    .filter((i) => i.institution && i.quote);
  const readType: DocumentType | null = source.sourceType === "document" ? documentTypeOf(out.document_type, sourceText) : null;
  // PB-22 (Part B walk-through, 25 Nov): a document the person marked is read as that kind when the model read it as
  // another, so a misread police report can back the police facts. typeFromMark lets every label say who identified it.
  const marked = source.sourceRef.complainantItem;
  const markedTypes = isEvidenceItem(marked) ? MARKED_DOCUMENT_TYPES[marked] : null;
  const typeFromMark = readType !== null && markedTypes !== null && !markedTypes.includes(readType);
  const documentType: DocumentType | null = typeFromMark ? markedTypes![0] : readType;
  // A document value outside what that kind of document can state, or below the confidence threshold, is kept as
  // context: stored for the record, never compared (finding A7).
  const add = (factKey: FactCandidate["factKey"], value: unknown, quotes: string[], items: unknown[] = [], offered = false) => {
    const confidences = items.map(confidenceOf).filter((c): c is number => c !== null);
    const confidence = confidences.length ? Math.min(...confidences) : null;
    const document = documentType
      ? { documentType, confidence, context: offered || !documentCanContradict(documentType, factKey, confidence), ...(typeFromMark ? { typeFromMark: true } : {}) }
      : {};
    candidates.push({
      factKey,
      value,
      sourceType: source.sourceType,
      sourceRef: { ...source.sourceRef, quotes, ...document },
    } as FactCandidate);
  };

  if (institutions.length) {
    const byName = new Map(institutions.map((i) => [i.institution!.name.toLowerCase(), i.institution!]));
    add("institution_names", [...byName.values()], institutions.map((i) => i.quote!), list(out.institutions));
  } else if (documentType === "bank_statement" || documentType === "card_statement" || documentType === "bank_correspondence") {
    // The bank that issued a statement or letter is involved even when the model leaves its name out (Part B
    // walk-through, 25 Nov). Read from the heading only, so payees in the transaction lines are never added.
    const issuer = issuerInHeading(sourceText);
    if (issuer) add("institution_names", [issuer.institution], [issuer.quote], [{ confidence: 1 }]);
  }

  for (const [field, factKey, allowed] of [
    ["account_types", "account_types", ACCOUNT_TYPES],
    ["scam_types", "scam_type", SCAM_TYPES],
  ] as const) {
    const items = list(out[field])
      .map((i) => ({ value: oneOf(allowed as readonly string[], (i as { value?: unknown })?.value), quote: quoted(sourceText, i), raw: i }))
      .filter((i) => i.value && i.quote && (i.value !== "debit_card" || NAMES_A_DEBIT_CARD.test(i.quote)));
    if (items.length) add(factKey, [...new Set(items.map((i) => i.value!))], items.map((i) => i.quote!), items.map((i) => i.raw));
  }

  for (const [field, factKey, allowed] of [
    ["phishing_channel", "phishing_channel", CHANNELS],
    ["credentials", "credentials_or_otp_shared", CREDENTIALS],
    ["impersonated_entity_type", "impersonated_entity_type", IMPERSONATED],
  ] as const) {
    const value = oneOf(allowed as readonly string[], (out[field] as { value?: unknown } | null)?.value);
    const quote = quoted(sourceText, out[field]);
    if (value && quote) add(factKey, value, [quote], [out[field]]);
  }

  const transactions: Transaction[] = [];
  const transactionItems: unknown[] = [];
  const transactionQuotes: string[] = [];
  for (const item of list(out.transactions)) {
    const t = item as Record<string, unknown>;
    const amount = normaliseMoney(typeof t.amount === "number" ? t.amount : String(t.amount ?? ""), typeof t.currency === "string" ? t.currency.toUpperCase() : "SGD");
    // Fix (a) (Elena, 12 Dec): in the story, a reworded quote is kept by the sentence that holds the payment's amount.
    const quote = quoted(sourceText, t) ?? (source.sourceType === "story" && amount ? storySentenceWithAmount(sourceText, amount.amount) : null);
    if (!quote || !amount || amount.amount <= 0) continue;
    // A total of several payments is the amount lost, never a payment (Part B walk-through, 25 Nov, PB-26: "three card
    // payments totalling S$2,549" in a police report replaced the statement's three payments).
    if (STATES_A_TOTAL.test(quote)) continue;
    const last4 = typeof t.card_last4 === "string" && /^\d{4}$/.test(t.card_last4) ? t.card_last4 : null;
    transactions.push({
      date: normaliseDate(t.date),
      amount,
      channel: null,
      ...describedAs(typeof t.payee === "string" ? t.payee : null),
      last4,
      instrument: oneOf(INSTRUMENTS, t.instrument),
    });
    transactionQuotes.push(quote);
    transactionItems.push(t);
  }
  // Nothing from a statement is pre-listed as disputed (Elena, 30 Nov 2026; it replaces the row-by-row score of 12.3):
  // which rows the AI chose changed from run to run. The person ticks, with "Tick all". Other documents are judged as
  // a whole, as before.
  const isStatement = documentType === "bank_statement" || documentType === "card_statement";
  if (transactions.length) add("transactions", transactions, transactionQuotes, transactionItems, isStatement);

  const money = (item: Record<string, unknown> | null) =>
    item ? normaliseMoney(typeof item.amount === "number" ? item.amount : String(item.amount ?? ""), typeof item.currency === "string" ? item.currency.toUpperCase() : "SGD") : null;
  // Each amount lost is its own candidate, so amounts from different accounts or cards become separate boxes. An
  // older single-object answer is read the same way.
  const losses = Array.isArray(out.total_loss) ? out.total_loss : out.total_loss ? [out.total_loss] : [];
  for (const raw of losses) {
    const item = raw as Record<string, unknown> | null;
    const quote = quoted(sourceText, item);
    const amount = money(item);
    if (quote && amount && amount.amount > 0) add("total_loss", { ...amount, account: oneOf(ACCOUNT_TYPES, item?.account) }, [quote], [item]);
  }
  const recovered = out.amount_recovered_or_offered as Record<string, unknown> | null;
  const recoveredQuote = quoted(sourceText, recovered);
  const recoveredAmount = money(recovered);
  if (recoveredQuote && recoveredAmount) add("amount_recovered_or_offered", recoveredAmount, [recoveredQuote], [recovered]);

  for (const [field, factKey] of [
    ["reported_to_bank", "reported_to_bank"],
    ["written_complaint", "written_complaint_sent"],
    ["reported_to_police", "reported_to_police"],
  ] as const) {
    const item = out[field] as Record<string, unknown> | null;
    const quote = quoted(sourceText, item);
    const value = normaliseYesNo(item?.value);
    if (!quote || !value || value === "unsure" || !statesIt(factKey, quote, value === "no", documentType)) continue;
    // A date a bank letter gives for the written complaint is not when the bank was first told.
    const complaintDate = factKey === "reported_to_bank" && documentType === "bank_correspondence" && /complain|dispute|\bwritten\b/i.test(quote);
    add(factKey, {
      value,
      date: complaintDate ? null : normaliseDate(item?.date),
      reference: typeof item?.reference === "string" && item.reference.trim() ? item.reference.trim().slice(0, 80) : null,
      channel: null,
    }, [quote], [item]);
  }

  // A police report states that a police report was made, whatever the model returned for it (walkthrough, 9 Nov:
  // the report was read, its number was not, so the number typed in the answers went unchecked).
  if (documentType === "police_report") {
    const number = POLICE_REPORT_NUMBER.exec(sourceText.slice(0, 1500));
    const police = candidates.find((c) => c.factKey === "reported_to_police");
    if (number && police && (police.value as { value: string }).value === "yes" && !(police.value as { reference: string | null }).reference) {
      (police.value as { reference: string | null }).reference = number[1];
    } else if (number && !police) {
      add("reported_to_police", { value: "yes", date: null, reference: number[1], channel: null }, [number[0]], [{ confidence: 1 }]);
    }
  }

  const reply = out.bank_reply as Record<string, unknown> | null;
  const replyStatus = oneOf(REPLY_STATUSES, reply?.status);
  const replyQuote = quoted(sourceText, reply);
  if (replyStatus && replyQuote && statesIt("bank_reply", replyQuote, replyStatus === "none" || replyStatus === "not_final", documentType)) {
    add("bank_reply", {
      status: replyStatus,
      date: normaliseDate(reply?.date),
      outcome: oneOf(REPLY_OUTCOMES, reply?.outcome),
      qualifies: null,
      reference: null,
    }, [replyQuote], [reply]);
  }

  const discovered = out.date_discovered as Record<string, unknown> | null;
  const discoveredDate = normaliseDate(discovered?.date);
  const discoveredQuote = quoted(sourceText, discovered);
  if (discoveredDate && discoveredQuote) add("date_discovered", discoveredDate, [discoveredQuote], [discovered]);

  parseUpdateFacts(out, sourceText, source.sourceType, documentType, add);
  parseSection8Facts(out, sourceText, source.sourceType, documentType, add);
  parsePoliceReply(out, sourceText, documentType, add);

  return candidates;
}

// ---------------------------------------------------------------------------------------------------------------
// FIDReC update facts (brief v5, 3b)
// ---------------------------------------------------------------------------------------------------------------

/** Singapore time. A record that gives a time without a zone is read as Singapore time (the institutions are in SG). */
export const RECORD_DEFAULT_OFFSET = "+08:00";

const DATE_TIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?\s*(Z|[+-]\d{2}:?\d{2})?$/i;

export function normaliseDateTime(value: unknown, defaultOffset = RECORD_DEFAULT_OFFSET): IsoDateTime | null {
  if (typeof value !== "string") return null;
  const m = DATE_TIME_PATTERN.exec(value.trim());
  if (!m) return null;
  const [, y, mo, d, h, mi, s, zone] = m;
  const date = `${y}-${mo}-${d}`;
  if (normaliseDate(date) !== date || Number(h) > 23 || Number(mi) > 59 || Number(s ?? 0) > 59) return null;
  const offset = !zone ? defaultOffset : zone.toUpperCase() === "Z" ? "+00:00" : zone.includes(":") ? zone : `${zone.slice(0, 3)}:${zone.slice(3)}`;
  return `${date}T${h}:${mi}:${s ?? "00"}${offset}`;
}

const IPV4 = /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/;
const IPV6 = /^[0-9a-f:]+(?:\d{1,3}(?:\.\d{1,3}){3})?$/i;

/** An IPv4 or IPv6 address as written, or null. Syntax only; the lookup (ip-location) parses it fully. */
export function normaliseIpText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const ip = value.trim();
  if (IPV4.test(ip)) return ip;
  if (ip.includes(":") && IPV6.test(ip) && ip.length <= 45 && (ip.match(/::/g) ?? []).length <= 1) return ip.toLowerCase();
  return null;
}

function shortText(value: unknown, max = 120): string | null {
  return typeof value === "string" && value.trim() ? value.trim().replace(/\s+/g, " ").slice(0, max) : null;
}

// Identifiers are personal data and the record is the only source for them: one that is not in the line's own words
// (its quote, itself checked against the source) is dropped, never guessed or borrowed from another line. The same holds
// for a device's name (U-18): its type is given only where the record gives it, never inferred from the look of an ID.
function verbatim(line: string, value: string | null): string | null {
  return value && squash(line).includes(squash(value)) ? value : null;
}

type Add = (factKey: FactCandidate["factKey"], value: unknown, quotes: string[], items?: unknown[]) => void;

// U-21: "attempted" is the record's own mark. It is taken only where the line itself says it, never worked out from a
// code or from how the payment looks.
const saysAttempted = (line: string) => /\battempted\b/i.test(line) && !/\bnot\s+attempted\b/i.test(line);
const resultOnLine = <T extends string>(result: T, line: string): T | "not_known" =>
  result === "attempted" && !saysAttempted(line) ? "not_known" : result;

export function parseAccessEvent(item: unknown, sourceText: string): AccessEvent | null {
  const e = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
  const kind = oneOf(ACCESS_EVENT_KINDS, e.kind);
  const line = quoted(sourceText, e);
  if (!kind || !line) return null;
  return {
    timestamp: normaliseDateTime(e.timestamp),
    kind,
    deviceLabel: verbatim(line, shortText(e.device_label)),
    deviceRef: verbatim(line, shortText(e.device_ref, 80)),
    ip: verbatim(line, normaliseIpText(e.ip)),
    tokenRef: verbatim(line, shortText(e.token_ref, 80)),
    channel: shortText(e.channel, 60),
    authorisedBy: shortText(e.authorised_by),
    sentTo: shortText(e.sent_to),
    relatedTransactionIndex: null,
    ...(e.payment_alert === true ? { paymentAlert: true } : {}),
    ...(e.authentication_result === "attempted" && saysAttempted(line) ? { authenticationResult: "attempted" as const } : {}),
  };
}

/**
 * The amount a card line states, kept only when the number is in the line's own words (written with or without
 * thousands separators). A wallet provisioning line (no merchant) carries no amount.
 */
export function cardLineAmount(e: Record<string, unknown>, line: string, walletLine: boolean): Money | null {
  if (walletLine || e.amount === null || e.amount === undefined || e.amount === "") return null;
  const currency = typeof e.currency === "string" && e.currency.trim() ? e.currency.trim().toUpperCase() : "SGD";
  const money = normaliseMoney(typeof e.amount === "number" ? e.amount : String(e.amount), currency);
  if (!money || !(money.amount > 0)) return null;
  const numbers = (line.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => Number(n.replace(/,/g, "")));
  return numbers.some((n) => Math.abs(n - money.amount) < 0.005) ? money : null;
}

export function parseCardAuthEvent(item: unknown, sourceText: string): CardAuthEvent | null {
  const e = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
  const line = quoted(sourceText, e);
  if (!line) return null;
  const walletProvisionedAt = normaliseDateTime(e.wallet_provisioned_at);
  const merchant = shortText(e.merchant);
  return {
    timestamp: normaliseDateTime(e.timestamp),
    transactionIndex: null,
    amount: cardLineAmount(e, line, Boolean(walletProvisionedAt) && !merchant),
    cardScheme: oneOf(CARD_SCHEMES, e.card_scheme) ?? "not_known",
    merchant,
    merchantCountry: shortText(e.merchant_country, 60),
    entryMode: oneOf(ENTRY_MODES, e.entry_mode) ?? "not_known",
    authentication: oneOf(CARD_AUTHENTICATIONS, e.authentication) ?? "not_known",
    authenticationResult: resultOnLine(oneOf(CARD_AUTHENTICATION_RESULTS, e.authentication_result) ?? "not_known", line),
    sentTo: shortText(e.sent_to),
    deviceLabel: verbatim(line, shortText(e.device_label)),
    deviceRef: verbatim(line, shortText(e.device_ref, 80)),
    tokenRef: verbatim(line, shortText(e.token_ref, 80)),
    walletProvisionedAt,
    walletDeviceLabel: verbatim(line, shortText(e.wallet_device_label)),
    walletProvisioningAuthentication: oneOf(WALLET_PROVISIONING_AUTHENTICATIONS, e.wallet_provisioning_authentication) ??
      (walletProvisionedAt ? "not_known" : null),
    walletProvisioningSentTo: shortText(e.wallet_provisioning_sent_to),
    walletTokenRemovedAt: normaliseDateTime(e.wallet_token_removed_at),
  };
}

function parseUpdateFacts(out: Record<string, unknown>, sourceText: string, sourceType: SourceType, documentType: DocumentType | null, add: Add): void {
  const item = (key: string) => (out[key] && typeof out[key] === "object" ? out[key] : null) as Record<string, unknown> | null;

  for (const factKey of ["access_record_requested", "card_dispute_requested"] as const) {
    const event = item(factKey);
    const quote = quoted(sourceText, event);
    const value = normaliseYesNo(event?.value);
    if (!quote || !value || value === "unsure") continue;
    add(factKey, {
      value,
      date: normaliseDate(event?.date),
      reference: null,
      channel: factKey === "card_dispute_requested" ? shortText(event?.channel, 60) : null,
    }, [quote], [event]);
  }

  // Everything below is stated only by documents (brief 3b); a story or answer that returns it is ignored.
  if (sourceType !== "document") return;

  for (const [field, factKey, parse] of [
    ["access_events", "access_events", parseAccessEvent],
    ["card_auth_events", "card_auth_events", parseCardAuthEvent],
  ] as const) {
    const raw = list(out[field]);
    const events = raw.map((e) => ({ event: parse(e, sourceText), raw: e })).filter((e) => e.event !== null);
    if (!events.length) continue;
    // U-12: entries from a file of alerts are marked, so that none is taken for the bank's own record.
    const marked = documentType === "payment_alerts" && factKey === "access_events"
      ? events.map((e) => ({ ...e.event!, fromAlerts: true }))
      : events.map((e) => e.event);
    add(factKey, marked, events.map((e) => quoted(sourceText, e.raw)!), events.map((e) => e.raw));
  }

  const response = item("card_dispute_response");
  const status = oneOf(CARD_DISPUTE_STATUSES, response?.status);
  const responseQuote = quoted(sourceText, response);
  if (status && responseQuote) {
    add("card_dispute_response", {
      status,
      date: normaliseDate(response?.date),
      reasonStated: shortText(response?.reason_stated, 300),
      outcome: shortText(response?.outcome, 300),
    }, [responseQuote], [response]);
  }

  // The institution's own word: it must be inside the quoted words, so the label printed is the letter's.
  const fault = item("institution_fault_label");
  const faultQuote = quoted(sourceText, fault);
  const label = shortText(fault?.label, 80);
  if (faultQuote && label && squash(faultQuote).includes(squash(label))) {
    add("institution_fault_label", { label, labelEvidenceId: null, conduct: shortText(fault?.conduct, 300), conductEvidenceId: null }, [faultQuote], [fault]);
  }

  const moneyOf = (m: Record<string, unknown> | null) =>
    m ? normaliseMoney(typeof m.amount === "number" ? m.amount : String(m.amount ?? ""), typeof m.currency === "string" ? m.currency.toUpperCase() : "SGD") : null;

  const balance = item("balance_before_first_disputed_payment");
  const balanceQuote = quoted(sourceText, balance);
  const balanceAmount = moneyOf(balance);
  if (balanceQuote && balanceAmount) add("balance_before_first_disputed_payment", balanceAmount, [balanceQuote], [balance]);

  const threshold = item("transaction_alert_threshold");
  const thresholdQuote = quoted(sourceText, threshold);
  const thresholdAmount = moneyOf(threshold);
  if (thresholdQuote && thresholdAmount && thresholdAmount.amount >= 0) {
    const setBy = oneOf(["default", "account_holder", "not_known"] as const, threshold?.set_by) ?? "not_known";
    add("transaction_alert_threshold", { amount: thresholdAmount, setBy }, [thresholdQuote], [threshold]);
  }

  const method = item("token_activation_method");
  const methodValue = oneOf(TOKEN_ACTIVATION_METHODS, method?.value);
  const methodQuote = quoted(sourceText, method);
  if (methodValue && methodValue !== "not_known" && methodQuote) add("token_activation_method", methodValue, [methodQuote], [method]);
}

// ---------------------------------------------------------------------------------------------------------------
// EUPG Section 8 facts (review of 24 November, decision 8). Each entry needs its own quoted words from the source,
// like every other fact. A report to a credit bureau is labelled with who states it: a credit bureau report, the
// institution's letter, or the complainant's own account (labelled as such).
// ---------------------------------------------------------------------------------------------------------------

export function creditBureauReportSource(sourceType: SourceType, documentType: DocumentType | null): CreditBureauReportSource {
  if (sourceType === "document" && documentType === "credit_bureau_report") return "credit_bureau_report";
  if (sourceType === "document" && documentType === "bank_correspondence") return "institution_letter";
  return "complainant_statement";
}

// A credit bureau report entry stands only on words that say the disputed amount was reported (review of 24 Nov 2026,
// follow-ups on #81). What counts depends on who states it:
// - a credit bureau report: the quoted words must name the dispute or the disputed transaction. An amount alone is not
//   enough (a bureau's balance or overdue line can equal the disputed amount without being about it), and a status
//   line ("30 days overdue", "default", "in arrears") says how an account stands, not that the disputed amount was
//   reported;
// - the institution's letter: the dispute or the transaction, or an amount (or unpaid balance) that the same quoted
//   words say was reported to a credit bureau;
// - the complainant's own statement: the dispute or the transaction, or the reporting of an unpaid amount or to a
//   bureau.
const NAMES_DISPUTE = /\b(?:disput\w*|chargebacks?|unauthori[sz]ed|fraud\w*|scam\w*)\b/i;
const NAMES_TRANSACTION = /\b(?:transactions?|purchases?)\b/i;
// A verb ("reported", "reporting"): the noun alone ("credit report") is the document's title, not a report of an amount.
const NAMES_REPORTING = /\breport(?:ed|ing)\b/i;
// An amount written as money ("7,550.00", "S$7,550").
const NAMES_AMOUNT = /(?:S\$|SGD)\s?\d|\b\d[\d,]*\.\d{2}\b/i;
const NAMES_UNPAID = /\b(?:non-?payment|unpaid|outstanding|amount|balance)\b/i;
const NAMES_BUREAU = /\bbureaus?\b/i;

export function namesDisputedAmountReport(quote: string, source: CreditBureauReportSource): boolean {
  if (NAMES_DISPUTE.test(quote) || NAMES_TRANSACTION.test(quote)) return true;
  if (source === "credit_bureau_report") return false;
  const amount = NAMES_UNPAID.test(quote) || NAMES_AMOUNT.test(quote);
  if (source === "institution_letter") return NAMES_REPORTING.test(quote) && NAMES_BUREAU.test(quote) && amount;
  return NAMES_REPORTING.test(quote) && (amount || NAMES_BUREAU.test(quote));
}

/** A "Last 12 cycles" string as written: one token of letters, digits or symbols, no spaces; null otherwise. */
export function cycleCodesText(value: unknown): string | null {
  const text = typeof value === "string" ? value.trim() : "";
  return /^[A-Za-z0-9*#\-]{1,24}$/.test(text) ? text : null;
}

/**
 * A row's "Overdue Balance": the amount, kept only where the row writes that figure (with or without thousands
 * separators); zero when it shows 0.00; null when the row shows none or the figure is not in it.
 */
export function overdueBalanceInQuote(value: unknown, quote: string): Money | null {
  if (value === null || value === undefined || value === "") return null;
  const money = normaliseMoney(typeof value === "number" ? value : String(value).trim());
  if (!money) return null;
  const figures = (quote.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => Number(n.replace(/,/g, "")));
  return figures.some((n) => Math.abs(n - money.amount) < 0.005) ? money : null;
}

/** A card's last four digits, kept only when the document has those four digits standing alone ("ending 0001"). */
export function last4InDocument(value: unknown, sourceText: string): string | null {
  const digits = typeof value === "string" || typeof value === "number" ? String(value).replace(/\D/g, "") : "";
  if (!/^\d{4}$/.test(digits)) return null;
  return new RegExp(`(?<!\\d)${digits}(?!\\d)`).test(sourceText) ? digits : null;
}

/**
 * The document's own date (a report's date of issue, a letter's date): kept only when its quote is in the document and
 * the quote itself writes that date (any written form of it), so the date is the document's, not inferred.
 */
export function documentDateIn(item: unknown, sourceText: string): string | null {
  const e = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
  const date = normaliseDate(e.date);
  const quote = quoted(sourceText, e);
  if (!date || !quote) return null;
  const written = [...quote.matchAll(new RegExp(DATE_PATTERN.source, "gi"))].map((m) => normaliseDate(m[0]));
  return written.includes(date) ? date : null;
}

/** Where an account status may be read from: a credit bureau report or the institution's letter; null otherwise. */
export function creditAccountStatusSource(documentType: DocumentType | null): CreditAccountStatusSource | null {
  if (documentType === "credit_bureau_report") return "credit_bureau_report";
  if (documentType === "bank_correspondence") return "institution_letter";
  return null;
}

function parseSection8Facts(
  out: Record<string, unknown>,
  sourceText: string,
  sourceType: SourceType,
  documentType: DocumentType | null,
  add: Add,
): void {
  const moneyOf = (m: Record<string, unknown>) => {
    if (m.amount === null || m.amount === undefined || m.amount === "") return null;
    const currency = typeof m.currency === "string" && m.currency.trim() ? m.currency.toUpperCase() : "SGD";
    return normaliseMoney(typeof m.amount === "number" ? m.amount : String(m.amount), currency);
  };
  const entries = <T extends object>(field: string, parse: (e: Record<string, unknown>) => T | null) =>
    list(out[field])
      .map((raw) => {
        const e = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
        const quote = quoted(sourceText, e);
        const value = quote ? parse(e) : null;
        return value && quote ? { value, quote, raw } : null;
      })
      .filter((e): e is { value: T; quote: string; raw: unknown } => e !== null);

  const reportSource = creditBureauReportSource(sourceType, documentType);
  const reports = entries<CreditBureauReport>("credit_bureau_reports", (e) => ({
    date: normaliseDate(e.date),
    bureau: shortText(e.bureau, 120),
    source: reportSource,
  })).filter((r) => namesDisputedAmountReport(r.quote, reportSource));
  if (reports.length) add("credit_bureau_reports", reports.map((r) => r.value), reports.map((r) => r.quote), reports.map((r) => r.raw));

  const fidrec = (out.fidrec_dispute_dates && typeof out.fidrec_dispute_dates === "object" ? out.fidrec_dispute_dates : null) as
    | Record<string, unknown>
    | null;
  const fidrecQuote = quoted(sourceText, fidrec);
  if (fidrec && fidrecQuote) {
    const dates: FidrecDisputeDates = {
      startedOn: normaliseDate(fidrec.started),
      institutionToldOn: normaliseDate(fidrec.institution_informed),
      completedOrClosedOn: normaliseDate(fidrec.completed_or_closed),
    };
    if (dates.startedOn || dates.institutionToldOn || dates.completedOrClosedOn) add("fidrec_dispute_dates", dates, [fidrecQuote], [fidrec]);
  }

  // Requests and charges are read from statements, reminders and letters only.
  if (sourceType !== "document") return;

  // The account's status (Elena, 25 Nov 2026): a credit bureau report or the institution's letter only. Any other
  // document yields nothing, not even context. The status must be inside the entry's own quoted words.
  const statusSource = creditAccountStatusSource(documentType);
  if (statusSource) {
    // The account's name, the lender, the facility and the bureau can be on another line of the document (the account's
    // heading, the report's header), so they are checked against the whole document: a value the document does not
    // contain word for word is dropped (null), never guessed.
    const inDocument = (value: string | null) => (value && squash(sourceText).includes(squash(value)) ? value : null);
    // The report's own date, once per document, so every status from one report carries the same date.
    const reportDate = documentDateIn(out.report_date, sourceText);
    const statuses = entries<CreditAccountStatus>("credit_account_status", (e) => {
      const quote = quoted(sourceText, e);
      if (!quote) return null;
      const inQuote = (value: string | null) => (value && squash(quote).includes(squash(value)) ? value : null);
      // Status words the model gives must be the row's own; words not in the quote drop the entry (never paraphrased).
      const words = shortText(e.status_text, 120);
      if (words && !inQuote(words)) return null;
      // Gap c (a Credit Bureau Singapore row): the codes as written, one token, never read for meaning.
      const cycleCodes = inQuote(cycleCodesText(e.cycle_codes));
      // The row's own words if any, else the code string verbatim, else empty.
      const statusText = words ?? cycleCodes ?? "";
      if (!statusText && !cycleCodes && !inQuote(shortText(e.account_name, 160)) && !inQuote(shortText(e.lender, 120))) return null;
      return {
        asOf: normaliseDate(e.as_of),
        statusText,
        facility: inDocument(shortText(e.facility, 120)),
        bureau: statusSource === "credit_bureau_report" ? inDocument(shortText(e.bureau, 120)) : null,
        source: statusSource,
        evidenceId: null,
        quote,
        accountName: inDocument(shortText(e.account_name, 160)),
        lender: inDocument(shortText(e.lender, 120)),
        last4: last4InDocument(e.last4, sourceText),
        reportDate,
        productType: inQuote(shortText(e.product_type, 80)),
        overdueBalance: overdueBalanceInQuote(e.overdue_balance, quote),
        cycleCodes,
      };
    });
    if (statuses.length) add("credit_account_status", statuses.map((x) => x.value), statuses.map((x) => x.quote), statuses.map((x) => x.raw));
  }

  const requests = entries<DisputedAmountPaymentRequest>("disputed_amount_payment_requests", (e) => ({
    date: normaliseDate(e.date),
    amount: moneyOf(e),
    source: oneOf(DISPUTED_AMOUNT_REQUEST_SOURCES, e.source) ?? "not_known",
  }));
  if (requests.length) {
    add("disputed_amount_payment_requests", requests.map((r) => r.value), requests.map((r) => r.quote), requests.map((r) => r.raw));
  }

  const charges = entries<ChargeOnDisputedAmount>("charges_on_disputed_amount", (e) => {
    const amount = moneyOf(e);
    if (!amount || !(amount.amount > 0)) return null;
    return {
      date: normaliseDate(e.date),
      amount,
      kind: oneOf(DISPUTED_AMOUNT_CHARGE_KINDS, e.kind) ?? "not_known",
      description: shortText(e.description, 120),
      relatedTransactionIndex: null,
    };
  });
  if (charges.length) add("charges_on_disputed_amount", charges.map((c) => c.value), charges.map((c) => c.quote), charges.map((c) => c.raw));
}

// ---------------------------------------------------------------------------------------------------------------
// CR-1 (Elena, 25 Nov 2026): the police's reply on the outcome of the investigation. The pack quotes what the reply
// says, so the statement must be the document's own words: a span of the document, found word for word (only line
// breaks and spacing may differ), printed as the document writes it. Nothing is shortened: a statement longer than
// POLICE_REPLY_STATEMENT_MAX_CHARS is dropped, never cut.
// ---------------------------------------------------------------------------------------------------------------

export const POLICE_REPLY_STATEMENT_MAX_CHARS = 600;

const QUOTE_MARKS: Record<string, string> = { "‘": "'", "’": "'", "“": '"', "”": '"' };
const straightQuotes = (text: string) => text.replace(/[‘’“”]/g, (c) => QUOTE_MARKS[c]);
const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * The document's own words for `quote`: the span of `sourceText` that matches it word for word (letter case and
 * punctuation included; spacing and line breaks may differ, curly and straight quotation marks count as the same),
 * with its spacing collapsed. Null when the document does not contain it, or it is longer than `maxChars`.
 */
export function verbatimSpan(sourceText: string, quote: unknown, maxChars = POLICE_REPLY_STATEMENT_MAX_CHARS): string | null {
  if (typeof quote !== "string") return null;
  const words = straightQuotes(quote).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  // The quote marks are replaced one character for one, so a match in the straightened text is the same span of the
  // document.
  const match = new RegExp(words.map(escapeRegExp).join("\\s+")).exec(straightQuotes(sourceText));
  if (!match) return null;
  const span = sourceText.slice(match.index, match.index + match[0].length).replace(/\s+/g, " ").trim();
  return span.length <= maxChars ? span : null;
}

function parsePoliceReply(out: Record<string, unknown>, sourceText: string, documentType: DocumentType | null, add: Add): void {
  if (documentType !== POLICE_REPLY_DOCUMENT_TYPE) return;
  const item = (out.police_investigation_reply && typeof out.police_investigation_reply === "object"
    ? out.police_investigation_reply
    : null) as Record<string, unknown> | null;
  const statement = item ? verbatimSpan(sourceText, item.quote) : null;
  if (!item || !statement) return;
  // The reply's date only where the line that dates it is in the document and writes that date (documentDateIn).
  const value: PoliceInvestigationReply = { date: documentDateIn({ date: item.date, quote: item.date_line }, sourceText), statement };
  add("police_investigation_reply", value, [statement], [item]);
}
