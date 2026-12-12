// U-27.6 (requirements 15.13): the ten-read proof's verdict. It passes only where all ten reads give the same count,
// the same first and last time, and the same page, order and text for every entry. Nothing here calls a model.

import { wordsOf } from '../../supabase/functions/_shared/facts/alerts/file'
import type { AlertFileReading, PageReading } from '../../supabase/functions/_shared/facts/alerts/types'

export const READS = 10
export const CEILING_USD = 3

export interface ProofRead {
  pages: PageReading[]
  reading: AlertFileReading
}

/** What one read gives, with nothing from the messages but their positions and a fingerprint of their words. */
export function summary(read: ProofRead) {
  const timed = read.reading.entries.filter((e) => e.event_at).map((e) => e.event_at!)
  return {
    used: read.reading.used,
    reason: read.reading.reason,
    count: read.reading.entries.length,
    cut_off: read.reading.cut_off,
    first: timed[0] ?? null,
    last: timed.at(-1) ?? null,
    pagesNotTranscribed: read.pages.filter((p) => !p.ok).map((p) => p.page),
  }
}

const copied = (pages: PageReading[]) =>
  // The words of each entry; line breaks are the screenshot's layout (12 Dec), compared as the reading compares them.
  pages.flatMap((p) => p.entries.map((e) => `${e.page}|${e.order}|${e.complete}|${wordsOf(e.text)}`)).sort()

export function verdict(reads: ProofRead[]): { pass: boolean; reasons: string[] } {
  const reasons: string[] = []
  if (reads.length !== READS) reasons.push(`${reads.length} reads, not ${READS}`)
  const s = reads.map(summary)
  if (s.some((r) => !r.used)) reasons.push('a read did not use the file')
  for (const field of ['count', 'cut_off', 'first', 'last'] as const) {
    if (new Set(s.map((r) => String(r[field]))).size > 1) reasons.push(`the ${field} differs between reads`)
  }
  const first = reads[0] ? JSON.stringify(copied(reads[0].pages)) : ''
  if (reads.some((r) => JSON.stringify(copied(r.pages)) !== first)) reasons.push('page, order or text differs between reads')
  return { pass: reasons.length === 0, reasons }
}
