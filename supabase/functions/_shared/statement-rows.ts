// Payment rows of a statement read by ordinary code from where each cell sits on the page (requirements 12.2, Elena's
// conditions of 29 Nov 2026). It takes money out only where the page shows which way the money went, checks itself
// against the printed totals and balances, and otherwise says why it will not answer, so the AI reading is used.

export interface Piece {
  str: string;
  /** Left edge; y grows upwards, as in a PDF. */
  x: number;
  y: number;
  width?: number;
}

export interface RowPayment {
  date: string;
  amount: number;
  /** The row's description as printed. */
  description: string;
}

export type Unread = "no_rows" | "amount_not_marked" | "amount_without_date" | "no_year" | "total_differs" | "balance_differs";

export type RowReading = { payments: RowPayment[] } | { unread: Unread };

type Column = "out" | "in" | "balance" | "amount";
type Cell = { str: string; left: number; right: number };

const SAME_LINE = 3;
// A description runs on to lines printed close under it. A page footer sits far below (staging, 29 Nov 2026).
const NEXT_LINE = 30;
const TITLES: Array<[Column, RegExp]> = [
  ["out", /^(withdrawals?|debits?|money out|paid out)\b/i],
  ["in", /^(deposits?|credits?|money in|paid in)\b(?!\s*card)/i],
  ["balance", /^balance\b(?!\s*(b\/f|c\/f|brought|carried))/i],
  ["amount", /^amount\b/i],
];
const MONEY = /^(-)?\s*(?:S\$|SGD)?\s*((?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2})\s*(CR|DR|-)?$/i;
const ANY_MONEY = /\d\.\d{2}(?!\d)/;
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = "(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*";
const DATE_FORMS: Array<[RegExp, (m: RegExpExecArray) => { d: number; m: number; y: number | null }]> = [
  [/^(\d{4})-(\d{2})-(\d{2})(?!\d)/, (m) => ({ y: +m[1], m: +m[2], d: +m[3] })],
  [/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4}|\d{2})(?!\d)/, (m) => ({ d: +m[1], m: +m[2], y: m[3].length === 2 ? 2000 + +m[3] : +m[3] })],
  // Two digits followed by a month are the next date ("28 DEC 28 DEC"), not a year.
  [new RegExp(`^(\\d{1,2})[ -]${MONTH}(?:[ -](\\d{4}|\\d{2}(?![\\d.,]|[ -](?:${MONTHS.join("|")}))))?`, "i"), (m) => ({
    d: +m[1],
    m: MONTHS.indexOf(m[2].toLowerCase()) + 1,
    y: m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : null,
  })],
];

function leadingDate(text: string) {
  for (const [form, parse] of DATE_FORMS) {
    const match = form.exec(text);
    if (match) return { ...parse(match), length: match[0].length };
  }
  return null;
}

function lines(page: readonly Piece[]): Array<Cell[] & { y: number }> {
  const rows: Array<{ y: number; pieces: Piece[] }> = [];
  for (const piece of [...page].filter((p) => p.str.trim()).sort((a, b) => b.y - a.y || a.x - b.x)) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(row.y - piece.y) <= SAME_LINE) row.pieces.push(piece);
    else rows.push({ y: piece.y, pieces: [piece] });
  }
  return rows.map((row) => {
    const cells: Cell[] = [];
    for (const p of row.pieces.sort((a, b) => a.x - b.x)) {
      const str = p.str.trim();
      const before = cells[cells.length - 1];
      // "250.00" and "CR" printed as two pieces are one amount.
      if (/^(CR|DR)$/i.test(str) && before && MONEY.test(before.str)) before.str = `${before.str} ${str}`;
      else cells.push({ str, left: p.x, right: p.x + (p.width ?? str.length * 5) });
    }
    return Object.assign(cells, { y: row.y });
  });
}

function titlesOf(cells: readonly Cell[]): Map<Column, Cell> | null {
  const found = new Map<Column, Cell>();
  for (const cell of cells) {
    const title = TITLES.find(([, pattern]) => pattern.test(cell.str));
    if (title && !found.has(title[0])) found.set(title[0], cell);
  }
  const moneyColumns = found.has("out") && (found.has("in") || found.has("balance"));
  const oneColumn = found.has("amount") && cells.some((c) => /date/i.test(c.str));
  return moneyColumns || oneColumn ? found : null;
}

/** The column a figure sits under: money is usually right-aligned, titles either way. */
function columnOf(cell: Cell, titles: Map<Column, Cell>): Column {
  const distance = (t: Cell) =>
    Math.min(Math.abs(cell.right - t.right), Math.abs(cell.left - t.left), Math.abs(cell.left + cell.right - t.left - t.right) / 2);
  return [...titles].sort((a, b) => distance(a[1]) - distance(b[1]))[0][0];
}

const cents = (text: string) => Math.round(Number(text.replace(/,/g, "")) * 100);

export function readStatementRows(pages: ReadonlyArray<readonly Piece[]>): RowReading {
  const all = pages.map(lines);
  const text = all.flat().map((cells) => cells.map((c) => c.str).join(" "));
  const card = text.some((t) => /credit card|card statement/i.test(t));

  // The statement's own date, for rows that print no year.
  const dated = text.map((t) => /statement|period|as at/i.test(t) ? new RegExp(`(\\d{1,2})\\s+${MONTH}\\s+(\\d{4})(?!.*\\d{1,2}\\s+${MONTH}\\s+\\d{4})`, "i").exec(t) : null).find(Boolean);
  const under = text.findIndex((t) => /statement date/i.test(t));
  const stated = dated ?? (under >= 0 ? new RegExp(`(\\d{1,2})\\s+${MONTH}\\s+(\\d{4})`, "i").exec(text[under + 1] ?? "") : null);
  const end = stated ? { m: MONTHS.indexOf(stated[2].toLowerCase()) + 1, y: +stated[3] } : null;

  const found: Array<RowPayment & { cents: number }> = [];
  let titles: Map<Column, Cell> | null = null;
  let current: (RowPayment & { cents: number }) | null = null;
  let balance: number | null = null;
  let movement = 0;
  const printedTotals: number[] = [];

  const titled = all.some((page) => page.some((cells) => titlesOf(cells)));
  let lastY = 0;
  for (const page of all) {
    current = null;
    for (const cells of page) {
      if (current && lastY - cells.y > NEXT_LINE) current = null;
      const header = titlesOf(cells);
      if (header) {
        titles = header;
        current = null;
        continue;
      }
      if (titled && !titles) continue;
      const joined = cells.map((c) => c.str).join(" ");
      const date = leadingDate(joined);
      const figures = cells.filter((c) => MONEY.test(c.str));
      // A figure may share its cell with the words when the page draws a whole line at once.
      const trailing = !figures.length ? /\s(-?(?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2}(?:\s?(?:CR|DR))?)$/i.exec(joined) : null;
      const amounts = figures.length ? figures : trailing ? [{ str: trailing[1], left: 0, right: 0 }] : [];

      if (/^(total|balance|closing|opening)\b|\b(total|b\/f|c\/f|brought forward|carried forward)\b/i.test(joined) && !date) {
        current = null;
        if (titles?.has("balance") && /b\/f|brought forward|opening/i.test(joined) && figures.length) balance = cents(MONEY.exec(figures[figures.length - 1].str)![2]);
        if (/total/i.test(joined)) {
          const out = figures.filter((c) => !titles || ["out", "amount"].includes(columnOf(c, titles)));
          if (out.length && !/deposit|credit|payment received/i.test(joined)) printedTotals.push(cents(MONEY.exec(out[0].str)![2]));
        }
        continue;
      }

      const hasMoney = amounts.length > 0 || ANY_MONEY.test(date ? joined.slice(date.length) : joined);
      const moneyFrom = titles ? Math.min(...[...titles].map(([, title]) => title.left)) : null;
      if (!date && hasMoney && !figures.length && moneyFrom !== null && cells.every((c) => c.right < moneyFrom - 10)) {
        if (current) {
          current.description = `${current.description} ${joined}`.trim();
          lastY = cells.y;
        }
        continue;
      }
      if (!date) {
        // Before the titles a page may print summaries; after them, or with no titles, money needs its date.
        const balanceOnly = titles !== null && figures.length > 0 && figures.every((c) => columnOf(c, titles!) === "balance");
        if (hasMoney && !balanceOnly && (titles || !card)) return { unread: "amount_without_date" };
        // A description may run on to the next line.
        if (current && !hasMoney) {
          current.description = `${current.description} ${joined}`.trim();
          lastY = cells.y;
        }
        continue;
      }
      current = null;
      if (!amounts.length) {
        if (hasMoney) return { unread: "amount_not_marked" };
        continue;
      }

      let out: number | null = null;
      let into = 0;
      let closing: number | null = null;
      if (titles && figures.length) {
        for (const figure of figures) {
          const [, minus, value, mark] = MONEY.exec(figure.str)!;
          const column = columnOf(figure, titles);
          if (column === "balance") closing = (minus || mark === "-" || /^dr$/i.test(mark ?? "") ? -1 : 1) * cents(value);
          else if (column === "in") into += cents(value);
          else if (column === "out") out = (out ?? 0) + cents(value);
          else if (/^cr$/i.test(mark ?? "")) into += cents(value);
          else if (card || minus || mark === "-" || /^dr$/i.test(mark ?? "")) out = (out ?? 0) + cents(value);
          else return { unread: "amount_not_marked" };
        }
      } else {
        const [, minus, value, mark] = MONEY.exec(amounts[amounts.length - 1].str.replace(/\s+/g, " "))!;
        if (/^cr$/i.test(mark ?? "")) continue;
        if (!(minus || mark === "-" || /^dr$/i.test(mark ?? ""))) return { unread: "amount_not_marked" };
        out = cents(value);
      }

      movement += into - (out ?? 0);
      if (closing !== null) {
        if (balance !== null && balance + movement !== closing) return { unread: "balance_differs" };
        balance = closing;
        movement = 0;
      }
      if (out === null) continue;

      const year = date.y ?? (end ? (date.m > end.m ? end.y - 1 : end.y) : null);
      if (year === null) return { unread: "no_year" };
      // Words after the date, without the figures and without a second (value) date.
      let words = joined.slice(date.length).trim();
      const second = leadingDate(words);
      if (second) words = words.slice(second.length).trim();
      for (const amount of amounts) words = words.replace(amount.str, " ");
      current = {
        date: `${year}-${String(date.m).padStart(2, "0")}-${String(date.d).padStart(2, "0")}`,
        amount: out / 100,
        cents: out,
        description: words.replace(/\s+/g, " ").trim(),
      };
      found.push(current);
      lastY = cells.y;
    }
  }

  if (!found.length) return { unread: "no_rows" };
  const sum = found.reduce((total, p) => total + p.cents, 0);
  if (printedTotals.length && !printedTotals.includes(sum) && printedTotals.reduce((a, b) => a + b, 0) !== sum) return { unread: "total_differs" };
  return { payments: found.map(({ date, amount, description }) => ({ date, amount, description })) };
}

export type StatementKind = "bank" | "card" | "ewallet";

/**
 * Elena's table of 29 Nov. The kind of statement decides first; on a bank statement only the words for how the money
 * moved count. null: not clear, for the person to choose.
 */
export function paymentMethod(kind: StatementKind, description: string): "account_transfer" | "sg_card" | "ewallet" | null {
  if (kind === "card") return "sg_card";
  if (kind === "ewallet") return "ewallet";
  // FAST only as banks print it, in capitals: "Sample Fast Food" is a payee.
  if (/paynow|\bgiro\b|\btransfer\b/i.test(description) || /\bFAST\b/.test(description)) return "account_transfer";
  if (/debit card|\bnets\b|\bvisa\b|\bmastercard\b/i.test(description)) return "sg_card";
  return null;
}
