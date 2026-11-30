// The credit limit printed in a card statement's heading (requirements U-3), read from where each piece sits on the
// page, as the statement rows are. It answers only where the figure is plainly the limit; otherwise null.
//
// Not connected yet: nothing is printed from it until the U-3 sentences are approved.

import type { Piece } from "./statement-rows.ts";

const TITLE = /^(?:total\s+|combined\s+)?credit limit\b/i;
const MONEY = /^(?:S\$|SGD|\$)?\s*((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{2})?)$/i;
const SAME_LINE = 3;
// A value under a column title sits on one of the next lines, not further down the page.
const BELOW = 30;

const amount = (text: string): number | null => {
  const match = MONEY.exec(text.trim());
  return match ? Number(match[1].replace(/,/g, "")) : null;
};
const right = (p: Piece) => p.x + (p.width ?? p.str.trim().length * 5);

/** The figure belonging to one "Credit limit" title: in the same piece, beside it, or in its column below. */
function figureFor(title: Piece, page: readonly Piece[]): number | null {
  const inPiece = amount(title.str.trim().replace(TITLE, "").replace(/^\s*:?\s*/, ""));
  if (inPiece !== null) return inPiece;
  const beside = page
    .filter((p) => p !== title && Math.abs(p.y - title.y) <= SAME_LINE && p.x > title.x)
    .sort((a, b) => a.x - b.x)[0];
  // The next piece on the line is the value, or it is another column's title and the value is below.
  if (beside && amount(beside.str) !== null) return amount(beside.str);
  const below = page
    .filter((p) => title.y - p.y > SAME_LINE && title.y - p.y <= BELOW && p.x < right(title) && right(p) > title.x && amount(p.str) !== null)
    .sort((a, b) => b.y - a.y)[0];
  return below ? amount(below.str) : null;
}

/** The statement's one credit limit, or null where none, or more than one, can be read. */
export function readCreditLimit(pages: ReadonlyArray<readonly Piece[]>): number | null {
  const found = new Set<number>();
  for (const page of pages) {
    for (const piece of page) {
      if (!TITLE.test(piece.str.trim())) continue;
      const value = figureFor(piece, page);
      if (value !== null && value > 0) found.add(value);
    }
  }
  return found.size === 1 ? [...found][0] : null;
}
