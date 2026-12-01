// The amount lost against the payments disputed (requirements 12.11, Elena, 29 Nov 2026). Where they differ the person
// corrects a figure or ticks to confirm both. The tick is saved with the confirmed facts under this key; it is not a
// fact. Every sentence here is the wording Elena approved on 29 Nov 2026.

import { formatMoney } from "./display.ts";

export const CONFIRMED_DIFFERENCE = "confirmed_difference";
/** The two figures differ and the person marked one "I'm not sure": both are stated, and which one was marked. */
export const UNSURE_DIFFERENCE = "unsure_difference";

export interface UnsureDifference {
  total: number;
  sum: number;
  currency: string;
  unsure: Array<"total_loss" | "transactions">;
}

const UNSURE_ENDINGS = {
  claimant: { total_loss: "The Complainant is not sure of the amount lost.", transactions: "The Complainant is not sure of the payments listed." },
  you: { total_loss: "You are not sure of the amount lost.", transactions: "You are not sure of the payments listed." },
};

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

/**
 * The sentence an output carries where the two figures differ: confirmed by the person, or one of them not sure. A pack
 * says "the Complainant"; the free evaluation says "you".
 */
export function differenceNote(facts: object, voice: "you" | "claimant"): string | null {
  const u = (facts as Record<string, { value?: UnsureDifference } | undefined>)[UNSURE_DIFFERENCE]?.value;
  if (u) {
    const total = money(u.total, u.currency);
    const sum = money(u.sum, u.currency);
    const stated = voice === "you"
      ? `You gave ${total} as the amount lost. The payments listed add up to ${sum}.`
      : `The amount stated as lost is ${total}. The payments listed total ${sum}.`;
    return [stated, ...u.unsure.map((key) => UNSURE_ENDINGS[voice][key])].join(" ");
  }
  const d = (facts as Record<string, { value?: LossDifference } | undefined>)[CONFIRMED_DIFFERENCE]?.value;
  if (!d) return null;
  const total = money(d.total, d.currency);
  const sum = money(d.sum, d.currency);
  return voice === "you"
    ? `You state a total loss of ${total}. The payments you dispute add up to ${sum}. You have confirmed both figures.`
    : `The Complainant states a total loss of ${total}. The payments disputed add up to ${sum}. The Complainant has confirmed both figures.`;
}
