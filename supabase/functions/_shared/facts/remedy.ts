// The figures behind "Remedy sought" (requirements U-2) and the credit limit check (U-3). Arithmetic only, in cents.
//
// Not connected yet: nothing is printed from these until the sentences are approved.

import type { Money, Transaction } from "./keys.ts";
import type { ChargeOnDisputedAmount } from "./update/contract.ts";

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
