// Option A (Elena, 29 Nov 2026, final): in the Bank dispute pack and the FIDReC pack, "How the rules may apply" and the
// evidence checklist say "the Complainant". The free evaluation and the screens keep "you". The rules texts are the
// pack versions Elena was shown (requirements 12.20): each pair below turns the screen's words into the pack's.

import type { FactKey } from "./keys.ts";

const RULES_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ["This is based only on the facts you confirmed. It is not a decision; your bank assesses which rules apply.",
    "This is based only on the facts the Complainant confirmed. It is not a decision; the Complainant’s bank assesses which rules apply."],
  ["Payments you made knowingly", "Payments the Complainant made knowingly"],
  ["this is not confirmed for your case.", "this is not confirmed for the Complainant’s case."],
  ["and payments you did not intend.", "and payments the Complainant did not intend."],
  [" on your card: the SRF", " on the Complainant’s card: the SRF"],
  ["Your card payments: the SRF", "The Complainant’s card payments: the SRF"],
  // Card liability (5): two places are reworded beyond the pronoun.
  ["Before you tell your card issuer, your liability for unauthorised charges is capped at S$100, unless you acted",
    "Before the card issuer is told, the Complainant’s liability for unauthorised charges is capped at S$100, unless the Complainant acted"],
  ["If your card details were used without the card being stolen, and you did not act fraudulently or with gross negligence, you are not liable",
    "If the Complainant’s card details were used without the card being stolen, and the Complainant did not act fraudulently or with gross negligence, the Complainant is not liable"],
  ["3DS is the step where you approve a card payment with a one-time password or in your banking app.",
    "3DS is the step where a card payment is approved with a one-time password or in a banking app."],
  // Chargeback (6): the instruction becomes what the Complainant can do.
  ["Your card issuer can also dispute", "The Complainant’s card issuer can also dispute"],
  ["still apply to your card issuer", "still apply to the card issuer"],
  ["a quick way to block your card", "a quick way to block the card"],
  ["Ask your card issuer about the cap and a chargeback, in writing.", "The Complainant can ask the card issuer about the cap and a chargeback, in writing."],
  // Mobile operator (7).
  ["your mobile operator may be responsible if your bank met", "the Complainant’s mobile operator may be responsible if the Complainant’s bank met"],
  ["Your bank is your point of contact", "The Complainant’s bank is the point of contact"],
  ["If you disagree with the operator's assessment, you can write to IMDA.", "If the Complainant disagrees with the operator’s assessment, the Complainant can write to IMDA."],
  // Payments outside the SRF (8, 9).
  ["You can complain to your bank in writing.", "The Complainant can complain to the bank in writing."],
  ["that you did not authorise", "that the Complainant did not authorise"],
  ["shared between you and your bank or e-wallet provider", "shared between the Complainant and the bank or e-wallet provider"],
  ["Your bank assesses this; you can complain in writing", "The bank assesses this; the Complainant can complain in writing"],
  ["and, if you disagree with the outcome, go to FIDReC.", "and, if the Complainant disagrees with the outcome, go to FIDReC."],
  // Group label (10).
  ["Your payments", "The Complainant’s payments"],
];

// "The institution", not "the bank", throughout a pack (Elena, 30 Nov 2026, 14:51); the screens keep "your bank". Only
// GuideBuoy's own words change: a quotation stays as its source wrote it, and so do "bank statement", "bank account",
// "bank transfer" and "bank card", the central bank, and any name that spells Bank with a capital.
const QUOTED = /("[^"]*"|“[^”]*”)/g;

export function theInstitution(text: string): string {
  return text.split(QUOTED).map((part, i) =>
    i % 2 ? part : part
      .replace(/\b([Tt])he Complainant[’']s bank\b/g, "$1he institution")
      .replace(/\b([Tt])he bank\b(?! (?:statement|account|transfer|card)s?\b)/g, "$1he institution")
      .replace(/\by(our bank)\b(?! (?:statement|account|transfer|card)s?\b)/g, "the institution")
      .replace(/\bY(our bank)\b(?! (?:statement|account|transfer|card)s?\b)/g, "The institution")
  ).join("");
}

/** The words a person or a document gave, in a fact's value: every piece of text that is more than one word. */
export function givenWords(value: unknown): string[] {
  if (typeof value === "string") return /\s/.test(value.trim()) ? [value.trim()] : [];
  if (Array.isArray(value)) return value.flatMap(givenWords);
  return value && typeof value === "object" ? Object.values(value).flatMap(givenWords) : [];
}

/** `change` applied around the given words, which are copied as they were. */
export function keepingGivenWords(text: string, given: readonly string[], change: (own: string) => string): string {
  // The longest first, so that one inside another is not cut in two.
  const found = [...new Set(given)].sort((a, b) => b.length - a.length).filter((g) => text.includes(g));
  const masked = found.reduce((out, g, i) => out.split(g).join(`\u0000${i}\u0000`), text);
  return found.reduce((out, g, i) => out.split(`\u0000${i}\u0000`).join(g), change(masked));
}

export const rulesInPackVoice = (text: string): string => theInstitution(RULES_PAIRS.reduce((out, [screen, pack]) => out.split(screen).join(pack), text));

export const PACK_FACT_LABELS: Partial<Record<FactKey, string>> = {
  phishing_channel: "How the scammer first contacted the Complainant",
  credentials_or_otp_shared: "Whether the Complainant shared a password or one-time code, and how",
  transactions: "The payments the Complainant disputes",
  reported_to_bank: "Whether the Complainant told the bank",
  bank_case_reference: "The bank's case reference",
  written_complaint_sent: "Whether the Complainant sent a full written complaint",
  bank_reply: "The bank's reply",
  reported_to_police: "Whether the Complainant reported this to the police",
  fidrec_filed: "Whether the Complainant has filed with FIDReC",
  date_discovered: "When the Complainant found out",
  // Part 4 of the approvals document, A-1 to A-12 (Elena, 1 Dec 2026).
  access_events: "The institution's record of logins, devices and alerts",
  card_auth_events: "The institution's record of how the card payments were approved",
  device_recognition: "Which devices in the records are the Complainant's",
  access_record_requested: "Whether the Complainant asked the institution for its records of logins and devices",
  card_dispute_requested: "Whether the Complainant asked the institution to dispute the card payments",
  card_dispute_response: "What the institution did about disputing the card payments",
  institution_fault_label: "The word the institution used to describe the Complainant's actions",
  balance_before_first_disputed_payment: "The Complainant's balance before the first disputed payment",
  transaction_alert_threshold: "The amount above which the institution sends a payment alert",
  disputed_amount_payment_requests: "The institution's requests to pay the disputed amount",
  fidrec_dispute_dates: "Dates of the Complainant's dispute with FIDReC",
  credit_account_status: "The card account's status in a credit bureau report or the institution's letter",
};

export const PACK_PROOF: Partial<Record<FactKey, string>> = {
  phishing_channel: "a screenshot of the first message, or the Complainant's call log",
  reported_to_bank: "the bank's acknowledgement by email or SMS, or a note of the Complainant's call with its date and case reference",
  written_complaint_sent: "a copy of the complaint the Complainant sent, with proof of when it was sent",
  credentials_or_otp_shared: "screenshots of the fake website or app, or of the message the Complainant replied to",
  // A-13 and A-14.
  access_events:
    "the institution's own record of logins, devices and alerts for the dates of the payments; the Complainant can ask the institution for it in writing",
  card_auth_events:
    "the institution's record of how each card payment was authenticated, including the device or token that approved it; the Complainant can ask the institution for it in writing",
};

// "The money was taken from [account]." (12.17 O-6; the words approved by Elena, 30 Nov 2026). The server writes it, so
// the account choice is never pasted into a sentence as a menu label. A choice with no approved words gives no sentence.
const ACCOUNT_WORDS: Partial<Record<string, string>> = {
  savings_or_current: "bank account",
  credit_card: "credit card",
  debit_card: "debit card",
  ewallet: "e-wallet or payment app",
  investment: "investment account",
};

export function moneyTakenFrom(facts: Partial<Record<FactKey, { value: unknown; label: string }>>, voice: "me" | "complainant"): string | null {
  const fact = facts.account_types;
  if (!fact || (fact.label !== "confirmed" && fact.label !== "claimant_only") || !Array.isArray(fact.value) || !fact.value.length) return null;
  const named = (fact.value as string[]).map((type) =>
    ACCOUNT_WORDS[type] ? `${voice === "me" ? "my" : "the Complainant's"} ${ACCOUNT_WORDS[type]}`
      : type === "other" ? (voice === "me" ? "another account of mine" : "another account of the Complainant's") : null);
  if (named.some((words) => !words)) return null;
  const list = named.length === 1 ? named[0] : `${named.slice(0, -1).join(", ")} and ${named[named.length - 1]}`;
  return `The money was taken from ${list}.`;
}

/** After the first paragraph; at the end where that paragraph only introduces a list. */
export function withAccountSentence(summary: string, sentence: string | null): string {
  if (!sentence) return summary;
  const [first, ...rest] = summary.split("\n");
  return first.trimEnd().endsWith(":") ? `${summary}\n${sentence}` : [`${first.trimEnd()} ${sentence}`, ...rest].join("\n");
}

// Told to the model with the input: the account choice is left out of what it is given.
export const ACCOUNT_SENTENCE_RULE =
  "When account_sentence_added is true, never say which account or card the money was taken from: GuideBuoy adds that sentence.";

export function withoutAccountFact<T extends { confirmed_facts: Record<string, unknown>; facts_without_document: string[] }>(input: T, added: boolean) {
  if (!added) return { ...input, account_sentence_added: false };
  const { account_types: _account, ...confirmed_facts } = input.confirmed_facts;
  return {
    ...input,
    confirmed_facts,
    facts_without_document: input.facts_without_document.filter((line) => !line.startsWith("account_types:")),
    account_sentence_added: true,
  };
}

/** A pack writes "the Complainant" throughout (Elena, 30 Nov 2026), whoever wrote the words: every text in it. */
export function withCapitalComplainant<T>(value: T): T {
  if (typeof value === "string") return value.replace(/\bcomplainant\b/g, "Complainant") as T;
  if (Array.isArray(value)) return value.map((item) => withCapitalComplainant(item)) as T;
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, withCapitalComplainant(item)])) as T;
}
