// The amount lost against the payments disputed (requirements 12.11, Elena, 29 Nov 2026). Where they differ the person
// corrects a figure or ticks to confirm both. The tick is saved with the confirmed facts under this key; it is not a
// fact. Every sentence here is the wording Elena approved on 29 Nov 2026.

import { formatMoney } from "./display.ts";

export const CONFIRMED_DIFFERENCE = "confirmed_difference";

export interface LossDifference {
  total: number;
  sum: number;
  difference: number;
  currency: string;
}

const money = (amount: number, currency: string) => formatMoney({ amount, currency, amountSgd: currency === "SGD" ? amount : null });

export const differenceOnScreen = (d: LossDifference) =>
  `The amount you lost (${money(d.total, d.currency)}) and the payments you dispute (${money(d.sum, d.currency)}) differ by ${money(d.difference, d.currency)}. Please check both.`;

export const differenceTick = (d: LossDifference) => `Both figures are correct. I confirm the difference of ${money(d.difference, d.currency)}.`;

/** The sentence an output carries when the person confirmed a difference; null when there was none. */
export function differenceNote(facts: object, voice: "you" | "claimant"): string | null {
  const d = (facts as Record<string, { value?: LossDifference } | undefined>)[CONFIRMED_DIFFERENCE]?.value;
  if (!d) return null;
  const total = money(d.total, d.currency);
  const sum = money(d.sum, d.currency);
  return voice === "you"
    ? `You state a total loss of ${total}. The payments you dispute add up to ${sum}. You have confirmed both figures.`
    : `The claimant states a total loss of ${total}. The payments disputed add up to ${sum}. The claimant has confirmed both figures.`;
}
