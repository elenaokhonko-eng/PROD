import type { FidrecPackJson } from "../types/report"
import { APPROVED } from "./index"

// The FIDReC pack's "none" lines, one rule for the screen (fidrec-pack-view.tsx) and the PDF (fidrec-pack-pdf.ts).
// Elena, 8 Dec 2026 (requirement 4.5 (1), item 16): the duties section says plainly when no duty could be set out,
// with or without the PB-23 note; the note no longer replaces the sentence.

/** The paragraphs above the duties: the note, if any, then the approved sentence when there is no duty. */
export function dutiesSectionLines(pack: Pick<FidrecPackJson, "duties_note" | "institution_duties">): string[] {
  return [
    ...(pack.duties_note ? [pack.duties_note] : []),
    ...(pack.institution_duties?.length ? [] : [APPROVED.noDutySetOut]),
  ]
}

