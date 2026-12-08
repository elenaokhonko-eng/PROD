// The documents a fact check read, by source key (requirements 12.67, 7 Dec 2026). A confirmed set of facts stays
// current only while the same documents stand behind it: the facts keep no source, so a statement removed (or added,
// read again or marked as an item) can leave every value and label as it was while what the outputs say it shows
// has gone. No AI call and no database access here.

export interface CandidateSourceRow {
  source_type: string
  source_ref: unknown
}

/** The source keys of a fact check's document candidates, once each, sorted. */
export function documentKeys(rows: readonly CandidateSourceRow[]): string[] {
  const keys = new Set<string>()
  for (const row of rows) {
    if (row.source_type !== "document") continue
    const key = (row.source_ref as { sourceKey?: unknown } | null | undefined)?.sourceKey
    if (typeof key === "string" && key) keys.add(key)
  }
  return [...keys].sort()
}

export function sameDocuments(confirmed: readonly string[], current: readonly string[]): boolean {
  return confirmed.length === current.length && confirmed.every((key, i) => key === current[i])
}
