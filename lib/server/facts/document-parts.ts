import type { FactCandidate, Transaction } from "@/lib/facts"

// A long document's facts are read in parts (requirements 9.2, 27 Nov 2026), so a long list of payments can't overflow
// one answer and no text is cut off.

/**
 * An answer holds about 120 payments (91 took 6,022 of its 8,192 tokens, 28 Nov 2026), so a part is held to half that.
 */
export const PART_PAYMENT_LINES = 60

/**
 * Whole lines, each part no longer than `size` characters (a longer single line is split) and holding no more than
 * `maxRows` payment lines.
 */
export function splitIntoParts(text: string, size: number, maxRows = Number.POSITIVE_INFINITY): string[] {
  const parts: string[] = []
  let current: string | null = null
  let rows = 0
  for (const line of text.split("\n")) {
    for (let i = 0; i === 0 || i < line.length; i += size) {
      const piece = line.slice(i, i + size)
      const row = isPaymentRow(piece) ? 1 : 0
      if (current !== null && current.length + 1 + piece.length <= size && rows + row <= maxRows) {
        current += `\n${piece}`
        rows += row
      } else {
        if (current !== null) parts.push(current)
        current = piece
        rows = row
      }
    }
  }
  if (current !== null) parts.push(current)
  return parts
}

type Ref = { quotes?: string[]; confidence?: number }

/**
 * The parts' candidates as one document's. Payments are put end to end and never merged: the parts do not overlap, so
 * two alike are two payments. Any other fact repeated with the same value is kept once.
 */
export function mergeDocumentParts(parts: ReadonlyArray<readonly FactCandidate[]>): FactCandidate[] {
  const out: FactCandidate[] = []
  const seen = new Set<string>()
  // Payments tied to the scam and the rest of a statement's payments stay two lists (12.3).
  const lists = new Map<boolean, FactCandidate>()
  for (const candidate of parts.flat()) {
    if (candidate.factKey === "transactions") {
      const rest = candidate.sourceRef.context === true
      const payments = lists.get(rest)
      if (!payments) {
        const first = { ...candidate, sourceRef: { ...candidate.sourceRef } } as FactCandidate
        lists.set(rest, first)
        out.push(first)
        continue
      }
      const into = payments.sourceRef as Ref
      const from = candidate.sourceRef as Ref
      if (from.quotes) into.quotes = [...(into.quotes ?? []), ...from.quotes]
      if (typeof from.confidence === "number") into.confidence = Math.min(into.confidence ?? 1, from.confidence)
      payments.value = [...(payments.value as unknown[]), ...(candidate.value as unknown[])] as typeof payments.value
      continue
    }
    const key = `${candidate.factKey}:${JSON.stringify(candidate.value)}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(candidate)
  }
  return out
}

// A line holding both a date and a money amount: what a statement's payment line looks like.
const DATE = /\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}|\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*)\b/i
const AMOUNT = /(?<![\d.])(?<!\d,)(?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2}(?!\d|\.\d)/
const isPaymentRow = (line: string) => DATE.test(line) && AMOUNT.test(line)
export const paymentRows = (text: string) => text.split("\n").filter(isPaymentRow).length

// What is left of a line once its dates and amounts are taken out, when that is only the name of a balance.
const BALANCE_LABEL = /^(?:(?:opening|closing|previous|new|ledger|available|outstanding|statement)\s+)?balance(?:\s+(?:b\/?f|c\/?f|brought forward|carried forward))?$/i
const labelOf = (line: string) =>
  line
    .replace(new RegExp(DATE.source, "gi"), " ")
    .replace(/(?:S\$|SGD)?\s*\d[\d,]*\.\d{2}(?:\s?(?:CR|DR)\b)?/gi, " ")
    .replace(/\s+/g, " ")
    .replace(/^[^a-z]+|[^a-z]+$/gi, "")

/** Payment lines as the limit counts them: a line labelled as a balance is not one (Elena, 29 Nov 2026). */
export const limitLines = (text: string) => text.split("\n").filter((line) => isPaymentRow(line) && !BALANCE_LABEL.test(labelOf(line))).length

/**
 * What stands above the payments: the bank's name and the column titles. It starts the later parts, so it holds no
 * payment line (a payment would be listed twice). The table starts at the first two payment lines in a row, so a single
 * dated line near the top does not cut the column titles off.
 */
export function headingLines(text: string): string {
  const lines = text.split("\n").filter((line) => line.trim())
  let start = lines.findIndex((line, i) => isPaymentRow(line) && i + 1 < lines.length && isPaymentRow(lines[i + 1]))
  if (start < 0) start = lines.findIndex(isPaymentRow)
  const above = (start < 0 ? lines.slice(0, 5) : lines.slice(0, start)).filter((line) => !isPaymentRow(line))
  const kept = above.length > 15 ? [...above.slice(0, 7), ...above.slice(-8)] : above
  return kept.map((line) => line.slice(0, 150)).join("\n")
}

/**
 * What the later parts say they come from. It is taken from the file's own heading, not from part one's answer, so no
 * part waits for another. It only tells the reading what it is looking at; the kind that filters facts is still the
 * reading's own (documentTypeOf).
 */
export function documentKind(heading: string): string {
  if (/police (?:force|report)/i.test(heading)) return "a police report"
  if (/credit card|card statement/i.test(heading)) return "a card statement"
  if (/statement|withdrawal|balance/i.test(heading)) return "a bank statement"
  return "a document"
}

/**
 * What kind a document read in parts is. The first part says so. Where it names none, a later part that does, or the
 * file's own heading over payment lines, decides: a statement whose first pages are only notes was taken as no kind,
 * and the payments read from its later pages were then neither listed nor offered (staging, 30 Nov 2026).
 */
export function documentTypeFromParts(declared: readonly unknown[], text: string): unknown {
  const first = declared[0]
  if (first && first !== "other") return first
  const later = declared.find((type) => type === "bank_statement" || type === "card_statement")
  if (later) return later
  const heading = paymentRows(text) ? documentKind(headingLines(text)) : null
  if (heading === "a bank statement") return "bank_statement"
  if (heading === "a card statement") return "card_statement"
  return first
}

// U-12: a file of alerts is used whole or not at all. Every line of it that carries a time of day must have an entry.
const TIME_OF_DAY = /\b(?:[01]?\d|2[0-3]):[0-5]\d\b/
export const alertsReadInFull = (text: string, entries: number) => {
  const timed = text.split("\n").filter((line) => TIME_OF_DAY.test(line)).length
  return timed > 0 && entries >= timed
}

/** The reading of one document, with every alert entry dropped where an alerts file was not read in full. */
export function completeAlertsOnly(candidates: FactCandidate[], kind: unknown, text: string): FactCandidate[] {
  if (kind !== "payment_alerts") return candidates
  const entries = candidates.filter((c) => c.factKey === "access_events").reduce((sum, c) => sum + (c.value as unknown[]).length, 0)
  return alertsReadInFull(text, entries) ? candidates : candidates.filter((c) => c.factKey !== "access_events")
}

export async function inBatches<T, R>(items: T[], size: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const results: R[] = []
  for (let i = 0; i < items.length; i += size) {
    // Every call in a batch finishes before a fault is raised, so what the others read can be kept (12.2).
    const settled = await Promise.allSettled(items.slice(i, i + size).map((item, j) => fn(item, i + j)))
    for (const one of settled) {
      if (one.status === "rejected") throw one.reason
      results.push(one.value)
    }
  }
  return results
}

/** Told to the model, never shown to the person. */
const readAgain = (listed: number, rows: number) =>
  `Your earlier answer for this part listed ${listed} payments, but this part has ${rows} lines with a date and an amount. ` +
  "Read it again and list every payment line in transactions, whether or not it looks connected to a scam; " +
  "use confidence to say how sure you are of that."

/**
 * Reads a document in parts, at the same time. Every part says which part it is; each later part also says what kind of
 * document it comes from and repeats its heading lines (requirements 11.9). `parts` are the document's own text,
 * without those additions.
 *
 * A part that comes back without its payments is read again once, on its own, with the reason; only then does the
 * reading fail (12.2). `keep` is told each answer that passed, under what was first asked.
 */
export async function readDocumentParts<T>(
  text: string,
  size: number,
  concurrency: number,
  read: (partText: string) => Promise<T>,
  checks: {
    listed?: (answer: T, part: string, index: number, total: number) => number
    keep?: (asked: string, answer: T) => void
    /** What the later parts are said to be, where the upload check already knows. */
    described?: string
  } = {},
): Promise<{ parts: string[]; answers: T[] }> {
  const parts = splitIntoParts(text, size, PART_PAYMENT_LINES)
  const total = parts.length
  const readPart = async (asked: string, index: number): Promise<T> => {
    const part = parts[index]
    let answer = await read(asked)
    const { listed } = checks
    if (listed) {
      const first = listed(answer, part, index, total)
      if (paymentsLost(part, first)) {
        answer = await read([readAgain(first, paymentRows(part)), asked].join("\n"))
        if (paymentsLost(part, listed(answer, part, index, total))) throw new PaymentsMissingError()
      }
    }
    checks.keep?.(asked, answer)
    return answer
  }
  if (total === 1) return { parts, answers: [await readPart(parts[0], 0)] }
  const heading = headingLines(text)
  // Only a file with payment lines is named as a statement: a letter may mention one.
  const kind = checks.described ?? (paymentRows(text) ? documentKind(heading) : "a document")
  const asSent = (part: string, index: number) =>
    index === 0
      ? `This is part 1 of ${total} of one document.\n${part}`
      : [
          `This is part ${index + 1} of ${total} of ${kind}.`,
          ...(heading
            ? ["The document's heading lines, repeated so that this part can be read. List nothing from them again:", heading, `Part ${index + 1} of ${total}:`]
            : []),
          part,
        ].join("\n")
  const answers = await inBatches(parts, concurrency, (part, i) => readPart(asSent(part, i), i))
  return { parts, answers }
}

/**
 * A part with many payment lines that yields fewer than a quarter as many payments has lost them (Elena's test of
 * 28 Nov: 59 lines, no payments, nothing said). A quarter, because deposits and balances are lines too.
 */
export const paymentsLost = (text: string, listed: number) => {
  const rows = paymentRows(text)
  return rows >= 10 && listed < rows / 4
}

export class PaymentsMissingError extends Error {
  constructor() {
    super("Payments missing from a part of a document")
  }
}

/**
 * Files that were read, were not treated as a bank or card statement, and hold lines that look like payments. Their
 * payments are not taken (12.44), so the person is told. Two lines or more: a letter naming one refund is not named.
 */
export function notReadAsStatements(
  documents: ReadonlyArray<{ sourceKey: string; name: string; text: string }>,
  candidates: ReadonlyArray<{ fact_key: string; value: unknown; source_ref: unknown }>,
): string[] {
  return documents.flatMap(({ sourceKey, name, text }) => {
    const kinds = candidates
      .filter((c) => (c.source_ref as { sourceKey?: string } | null)?.sourceKey === sourceKey)
      .map((c) => (c.source_ref as { documentType?: string }).documentType)
      .filter((kind): kind is string => Boolean(kind))
    if (!kinds.length || kinds.some((kind) => STATEMENT_TYPES.has(kind))) return []
    return limitLines(text) >= 2 ? [name] : []
  })
}

export interface StatementCheck {
  name: string
  lines: number
  payments: Transaction[]
}

const STATEMENT_TYPES = new Set(["bank_statement", "card_statement"])

/**
 * Each statement's lines against the payments read from it, for the person to compare (Elena, 28 Nov 2026). It shows
 * both numbers whether or not they differ, and stops nothing. A file that gave no facts at all has no known kind, so
 * it is shown when it has such lines: that is the reading most in need of a look.
 */
export function statementChecks(
  documents: ReadonlyArray<{ sourceKey: string; name: string; text: string }>,
  candidates: ReadonlyArray<{ fact_key: string; value: unknown; source_ref: unknown }>,
): StatementCheck[] {
  return documents.flatMap(({ sourceKey, name, text }) => {
    const own = candidates.filter((c) => (c.source_ref as { sourceKey?: string } | null)?.sourceKey === sourceKey)
    const kinds = own.map((c) => (c.source_ref as { documentType?: string }).documentType)
    // A reading that gave no facts and recorded no kind (an older one): the statement most in need of a look.
    const unknown = own.length > 0 && own.every((c) => c.fact_key === "_source_scanned") && !kinds.some(Boolean)
    if (!unknown && !kinds.some((kind) => kind && STATEMENT_TYPES.has(kind))) return []
    const payments = own.filter((c) => c.fact_key === "transactions").flatMap((c) => c.value as Transaction[])
    const lines = paymentRows(text)
    return lines || payments.length ? [{ name, lines, payments }] : []
  })
}
