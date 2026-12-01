// The figures behind "Remedy sought" (requirements U-2) and the credit limit check (U-3). Arithmetic only, in cents.
//
// The sentences are B-3 to B-8 of the approvals document, approved by Elena on 1 Dec 2026, with the points under them.

import { formatMoney } from "./display.ts";
import type { AccountType, Money, Transaction } from "./keys.ts";
import type { ChargeOnDisputedAmount, ClauseAsOf } from "./update/contract.ts";

export interface RemedyFigures {
  currency: string;
  /** All disputed payments. */
  total: number;
  /** Of the total: from the bank account, by card, and from anywhere else or an unknown source. */
  account: number;
  card: number;
  other: number;
  /** Finance charges and bank fees on top, in the same currency. */
  charges: number;
  withCharges: number;
  /** Charges that state no amount, or another currency: they are not in `charges`. */
  chargesWithoutAmount: number;
}

const cents = (money: Money) => Math.round(money.amount * 100);

/** Null where there is no payment, or the payments are in more than one currency: nothing is added across currencies. */
export function remedyFigures(payments: readonly Transaction[], charges: readonly ChargeOnDisputedAmount[]): RemedyFigures | null {
  const currencies = new Set(payments.map((p) => p.amount.currency));
  if (currencies.size !== 1) return null;
  const [currency] = currencies;
  const sum = (list: readonly Transaction[]) => list.reduce((total, p) => total + cents(p.amount), 0);
  const total = sum(payments);
  const account = sum(payments.filter((p) => p.instrument === "account_transfer"));
  const card = sum(payments.filter((p) => p.instrument === "sg_card"));
  const stated = charges.filter((c) => c.amount && c.amount.currency === currency);
  const onTop = stated.reduce((running, c) => running + cents(c.amount!), 0);
  return {
    currency,
    total: total / 100,
    account: account / 100,
    card: card / 100,
    other: (total - account - card) / 100,
    charges: onTop / 100,
    withCharges: (total + onTop) / 100,
    chargesWithoutAmount: charges.length - stated.length,
  };
}

/**
 * Whether the disputed card charges took the card over its limit. Charges larger than the limit did. Smaller ones may
 * or may not have, depending on the balance before them, which this does not know: null.
 */
export const chargesOverLimit = (limit: number, disputedCardTotal: number): true | null =>
  Math.round(disputedCardTotal * 100) > Math.round(limit * 100) ? true : null;

/**
 * The bank letter's approved request. "A pack is never reduced" (Elena, 1 Dec 2026): it stands after the refund
 * sentence, though "Remedy sought" has taken the place of "Requested resolution".
 */
export const BANK_REQUEST_SENTENCE =
  "I ask you to review the disputed payments and restore my funds, to give me the findings of your investigation, " +
  "and to confirm which alerts, checks or holds applied to these payments.";

/**
 * The same request after the refund sentence, without asking for the money twice (wording approved by Elena, 1 Dec
 * 2026). The full sentence stays the letter's request where "Remedy sought" does not print.
 */
export const BANK_FINDINGS_SENTENCE =
  "I also ask you to give me the findings of your investigation, and to confirm which alerts, checks or holds applied to " +
  "these payments.";

const money = (amount: number, currency: string) => formatMoney({ amount, currency } as Money);

/** "Remedy sought", for the FIDReC pack ("complainant") or the bank letter ("me"). */
export function remedyLines(voice: "complainant" | "me", payments: readonly Transaction[], charges: readonly ChargeOnDisputedAmount[]): string[] {
  const mine = voice === "me";
  const opening = mine
    ? "I ask for a full refund of all the disputed payments"
    : "The Complainant seeks a full refund of all the disputed payments";
  const figures = remedyFigures(payments, charges);
  // More than one currency: no total is made; the payments table stands.
  if (!figures) return [`${opening}.`];
  const { currency } = figures;
  const parts = [
    figures.account > 0 ? `${money(figures.account, currency)} from ${mine ? "my" : "the"} bank account` : null,
    figures.card > 0 ? `${money(figures.card, currency)} by card` : null,
    figures.other > 0 ? `${money(figures.other, currency)} from other sources` : null,
  ].filter((part): part is string => part !== null);
  const listed = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts[0];
  const lines = [`${opening}, totalling ${money(figures.total, currency)}: ${listed}.`];
  if (figures.charges > 0) {
    lines.push(
      `${mine ? "I also ask" : "The Complainant also seeks"} ${mine ? "for " : ""}a refund of the finance charges and bank fees of ` +
        `${money(figures.charges, currency)} charged on top: ${money(figures.withCharges, currency)} in all.`,
    );
  }
  return lines;
}

// B-3a, approved in the singular (Elena, 1 Dec 2026). A quotation is never altered to fit a sentence: the sentence is
// written around the clause's own term.
export const SRF_TERM_CLAUSE_KEY = "mas.srf/2.1(seemingly-authorised-transaction)";

/** The term and the paragraph number are the clause's own, never typed here. Null where the clause gives neither. */
export function srfTermSentence(clause: Pick<ClauseAsOf, "clause_ref" | "text_content"> | null): string | null {
  const term = clause?.text_content.match(/[“"]([^”"]+)[”"]/)?.[1];
  const paragraph = clause?.clause_ref?.match(/^\d+(?:\.\d+)*/)?.[0];
  return term && paragraph ? `The SRF Guidelines call a payment of this kind a '${term}' (paragraph ${paragraph}).` : null;
}

/** U-3: the limit the card statements show: from card statements only, and only where they agree on one. */
export function cardStatementLimit(documents: ReadonlyArray<{ evidenceType: string | null; creditLimit: number | null }>): number | null {
  const limits = new Set(
    documents
      .filter((d) => d.evidenceType === "CREDIT_CARD_STATEMENT_SHOWING_TRANSACTIONS")
      .map((d) => d.creditLimit)
      .filter((limit): limit is number => typeof limit === "number" && limit > 0),
  );
  return limits.size === 1 ? [...limits][0] : null;
}

/**
 * B-7 or B-8. Nothing where the statement shows no limit, or where the charges may not belong to that card: a debit
 * card could be among them, they name two cards, or they are not all in Singapore dollars.
 */
export function creditLimitLine(limit: number | null, payments: readonly Transaction[], accountTypes: readonly AccountType[]): string | null {
  if (limit === null || !accountTypes.includes("credit_card") || accountTypes.includes("debit_card")) return null;
  const cards = payments.filter((p) => p.instrument === "sg_card");
  if (!cards.length || cards.some((p) => p.amount.currency !== "SGD")) return null;
  if (new Set(cards.map((p) => p.last4).filter(Boolean)).size > 1) return null;
  const total = cards.reduce((sum, p) => sum + cents(p.amount), 0) / 100;
  const said = `The card statement shows a credit limit of ${money(limit, "SGD")}. The disputed card charges total ${money(total, "SGD")}`;
  return chargesOverLimit(limit, total) ? `${said}, which is more than the limit.` : `${said}.`;
}
