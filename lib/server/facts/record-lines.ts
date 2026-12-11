import type { FactCandidate } from "../../../supabase/functions/_shared/facts/reconcile"
import { RECORD_UNREAD_MARKER } from "../../../supabase/functions/_shared/facts/update/record-unread"

export { RECORD_UNREAD_MARKER }

// L-56 (Elena, 11 Dec, option (a)): an institution's record of logins, devices, SMS and alerts is used whole or not at
// all, as a file of alerts is (U-12). Every line of it that carries a time of day must have an entry; otherwise its
// entries are dropped and the pack says the report could not be read in full.

const TIME_OF_DAY = /\b(?:[01]?\d|2[0-3]):[0-5]\d\b/
const RECORD_ENTRIES: Record<string, string> = {
  bank_access_record: "access_events",
}

export const recordReadInFull = (text: string, entries: number) => {
  const timed = text.split("\n").filter((line) => TIME_OF_DAY.test(line)).length
  return timed > 0 && entries >= timed
}

/** The reading of one document, with the record's entries dropped where the record was not read in full. */
export function completeRecordOnly(
  candidates: FactCandidate[],
  kind: unknown,
  text: string,
): { candidates: FactCandidate[]; unread: boolean } {
  const key = typeof kind === "string" ? RECORD_ENTRIES[kind] : undefined
  if (!key) return { candidates, unread: false }
  const entries = candidates.filter((c) => c.factKey === key).reduce((sum, c) => sum + (c.value as unknown[]).length, 0)
  if (recordReadInFull(text, entries)) return { candidates, unread: false }
  return { candidates: candidates.filter((c) => c.factKey !== key), unread: true }
}
