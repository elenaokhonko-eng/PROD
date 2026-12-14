// Fix (a) (Elena, 12 Dec 2026): a story's payment whose quote the model reworded is kept where its amount appears in a
// sentence of the story, and that sentence is its quote. Only the story: a document's quote must be found as it is.
//
// Plain TypeScript for Deno and Node: no imports.

/** The same words as the parsers' STATES_A_TOTAL: a sentence giving a total of several payments is never a payment's. */
const STATES_A_TOTAL = /\btotal(?:l)?ing\b|\bin total\b|\ba total of\b/i;

/** The amount as a story may write it: 2400, 2,400, 2,400.00; never inside a larger number such as 12,400 or 2,4001. */
function amountPattern(amount: number): RegExp | null {
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const [whole, cents = ""] = amount.toFixed(2).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",?");
  const fraction = cents === "00" ? "(?:\\.00?)?" : `\\.${cents[0]}${cents[1] === "0" ? "0?" : cents[1]}`;
  return new RegExp(`(?<![\\d,.])${grouped}${fraction}(?![\\d]|[.,]\\d)`);
}

/** The first sentence of the story that holds the amount and does not state a total; null where there is none. */
export function storySentenceWithAmount(story: string, amount: number): string | null {
  const pattern = amountPattern(amount);
  if (!pattern) return null;
  const sentences = story.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  return sentences.find((s) => pattern.test(s) && !STATES_A_TOTAL.test(s)) ?? null;
}
