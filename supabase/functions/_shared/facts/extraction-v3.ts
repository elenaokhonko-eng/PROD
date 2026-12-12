// The fact-extraction prompt and parser as on main (fact-extract-v3, now v3.1 with the card line), used while the FIDReC update's switch
// (FIDREC_UPDATE_SECTIONS_ENABLED) is off, so turning the update on is what moves cases to fact-extract-v4 (extraction.ts).
// With the switch off nothing is re-extracted and no document is read as a technical record (Elena, 24 Nov 2026).
// Frozen copy of supabase/functions/_shared/facts/extraction.ts at the head of PR #121 (release/part-b-fixes at ec84f58): do
// not edit, except to freeze it again when main's reader changes; delete it when the switch is retired.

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

// Not bumped for the issuer rule (Part B walk-through, 25 Nov): it reaches newly read sources only, and whether existing
// cases are re-read is Elena's separate decision. A bump re-reads every source of every case.
// v3.1: main's v3 with two lines added: a card payment's date is the day the card was charged (Elena, 11 Dec), and a
// payment's date may come from an earlier sentence that dates the events (proof run, 12 Dec).
export const FACT_EXTRACTION_PROMPT_VERSION = "fact-extract-v3.1";

const ACCOUNT_TYPES: AccountType[] = ["savings_or_current", "debit_card", "credit_card", "ewallet", "investment", "other"];
const SCAM_TYPES: readonly ScamType[] = SCAM_TYPE_OPTIONS;
const CHANNELS: readonly PhishingChannel[] = PHISHING_CHANNEL_OPTIONS;
const CREDENTIALS: readonly CredentialsShared[] = [...CREDENTIALS_OPTIONS, "unsure"];

// What kind of document a source is, and which facts that kind of document can speak to (finding A7). A bank's
// email about a card dispute can say what the bank was told or replied; it cannot say how the scam happened.
export const DOCUMENT_TYPES = ["bank_statement", "card_statement", "bank_correspondence", "police_report", "scam_message", "other"] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

const MONEY_FACTS: FactKey[] = ["institution_names", "account_types", "transactions", "total_loss", "amount_recovered_or_offered"];
const SCAM_FACTS: FactKey[] = ["scam_type", "phishing_channel", "credentials_or_otp_shared", "impersonated_entity_type", "date_discovered"];
const DOCUMENT_FACTS: Record<DocumentType, ReadonlySet<FactKey>> = {
  bank_statement: new Set(MONEY_FACTS),
  card_statement: new Set(MONEY_FACTS),
  bank_correspondence: new Set([...MONEY_FACTS, "reported_to_bank", "bank_case_reference", "written_complaint_sent", "bank_reply"]),
  // A police report is first of all evidence of the police report: its number and date (walkthrough, 8 Nov).
  police_report: new Set(["reported_to_police", "police_report_number", ...SCAM_FACTS, "transactions", "total_loss", "account_types", "reported_to_bank"]),
  scam_message: new Set(["scam_type", "phishing_channel", "impersonated_entity_type"]),
  other: new Set(),
};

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
  if (declared !== "police_report" && declared !== "bank_correspondence" && POLICE_REPORT_OPENING.test(text.slice(0, 600))) {
    return "police_report";
  }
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
  const template = sourceType === "document" ? withConfidence(TEMPLATE) : TEMPLATE;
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

  return candidates;
}
