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

export const rulesInPackVoice = (text: string): string => RULES_PAIRS.reduce((out, [screen, pack]) => out.split(screen).join(pack), text);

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
};

export const PACK_PROOF: Partial<Record<FactKey, string>> = {
  phishing_channel: "a screenshot of the first message, or the Complainant's call log",
  reported_to_bank: "the bank's acknowledgement by email or SMS, or a note of the Complainant's call with its date and case reference",
  written_complaint_sent: "a copy of the complaint the Complainant sent, with proof of when it was sent",
  credentials_or_otp_shared: "screenshots of the fake website or app, or of the message the Complainant replied to",
};

/** A pack writes "the Complainant" throughout (Elena, 30 Nov 2026), whoever wrote the words: every text in it. */
export function withCapitalComplainant<T>(value: T): T {
  if (typeof value === "string") return value.replace(/\bcomplainant\b/g, "Complainant") as T;
  if (Array.isArray(value)) return value.map((item) => withCapitalComplainant(item)) as T;
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, withCapitalComplainant(item)])) as T;
}
