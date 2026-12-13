// U-26 until L-57 (Elena, 13 Dec 2026; requirement 15.15): refuse only, no masking. Every row and printed line is
// checked with U-27.7's check, reused as it is (alerts/file.ts, leftoverSensitive, widened 13 Dec to passport and other
// identity numbers). A deciding sentence that fails loses only its quotation: the row keeps the answer code decided
// (Declined, no record held) and still names the document (Elena, 13 Dec, second ruling; it no longer falls back to
// Not provided). The pack then prints the approved sentence 5 in its place. Every drop is counted, so Elena can see
// how often it happens. Masking comes with L-57.
//
// Plain TypeScript for Deno and Node: relative imports with .ts extensions, no npm imports.

import { leftoverSensitive } from "../alerts/file.ts";

/** The institution's answer for one request (15.15 step 2 and 4). */
export type RecordAnswer = "declined" | "no_record" | "provided" | "provided_in_part" | "no_answer" | "not_provided";

/** 15.9, point 5. */
export const RECORD_ROW_DEFAULT: RecordAnswer = "not_provided";

export interface RecordRowDraft {
  /** 1-based, in the order of RECORD_REQUESTS. */
  request: number;
  answer: RecordAnswer;
  /** The document and the sentence that decided the answer, where a sentence did. The sentence is absent where the
   * check withheld it. */
  decidedBy?: { documentId: string; sentence?: string };
  /** The row's other printed cells, all written by code. */
  printed: string[];
}

export interface RecordRow extends RecordRowDraft {
  /** Set where the deciding sentence held a card number, an identity number or a one-time code and was not quoted. */
  quoteWithheld?: true;
}

/** Counts only, and document IDs: never the dropped text. */
export interface RecordsRefusals {
  quotesDropped: number;
  rowsRefused: number;
  linesRefused: number;
  documentIds: string[];
}

export const emptyRefusals = (): RecordsRefusals => ({ quotesDropped: 0, rowsRefused: 0, linesRefused: 0, documentIds: [] });

/** One row through the check. Returns null where the row's own printed cells still hold a number: it is not printed. */
export function guardRow(draft: RecordRowDraft, tally: RecordsRefusals): RecordRow | null {
  let row: RecordRow = draft;
  if (draft.decidedBy?.sentence !== undefined && leftoverSensitive(draft.decidedBy.sentence)) {
    const { documentId } = draft.decidedBy;
    row = { request: draft.request, answer: draft.answer, printed: draft.printed, decidedBy: { documentId }, quoteWithheld: true };
    tally.quotesDropped++;
    if (!tally.documentIds.includes(documentId)) tally.documentIds.push(documentId);
  }
  if (row.printed.some(leftoverSensitive)) {
    tally.rowsRefused++;
    return null;
  }
  return row;
}

/** Printed lines outside the rows: a line that holds a number is not printed, and is counted. */
export function guardLines(lines: readonly string[], tally: RecordsRefusals): string[] {
  return lines.filter((line) => {
    if (!leftoverSensitive(line)) return true;
    tally.linesRefused++;
    return false;
  });
}
