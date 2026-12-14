// L-56 (Elena, 11 Dec, option (a), sentence approved): the institution's record of logins, devices and alerts is used
// whole or not at all (lib/server/facts/record-lines.ts). Where it was not read in full, none of its entries is shown.
export const INSTITUTION_RECORD_UNREAD_SENTENCE = "The events listed in the institution's report are not shown: the report could not be read in full.";

/** Stored with the reading of a record not read in full, so the pack can say so. Never a fact: filtered like the scanned marker. */
export const RECORD_UNREAD_MARKER = "_record_unread";

/** Whether any ready document of the case carries the marker (rows of case_fact_candidates: their source_ref). */
export function institutionRecordUnreadFrom(rows: ReadonlyArray<{ source_ref: unknown }>, documentIds: readonly string[]): boolean {
  return rows.some((r) => {
    const id = (r.source_ref as { documentId?: unknown } | null)?.documentId;
    return typeof id === "string" && documentIds.includes(id);
  });
}
