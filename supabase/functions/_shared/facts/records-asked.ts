// U-4, what the institution answered when asked for its records: B-11 (FIDReC pack) and B-12 (bank letter), approved by
// Elena, 1 Dec 2026. Each prints only where the person said they asked, on what date, and what came of it.
//
// Plain TypeScript for Deno and Node: relative imports with .ts extensions, no npm imports.

import type { RecordsAnswer, ReportedEvent } from "./keys.ts";

const FIDREC: Record<RecordsAnswer, string> = {
  provided: "provided them",
  some: "provided some of them",
  declined: "declined to provide them",
  none: "has not answered",
};

const LETTER: Record<RecordsAnswer, string> = {
  provided: "I have received them.",
  some: "I have received only some of them.",
  declined: "You declined to provide them.",
  none: "I have not had an answer.",
};

export const isRecordsAnswer = (value: unknown): value is RecordsAnswer => typeof value === "string" && Object.hasOwn(FIDREC, value);

const answered = (asked: ReportedEvent | null) =>
  asked?.value === "yes" && asked.date && isRecordsAnswer(asked.answer) ? { date: asked.date, answer: asked.answer } : null;

/** B-11. `formatDate` is the pack's own, passed in. */
export function fidrecRecordsSentence(asked: ReportedEvent | null, formatDate: (date: string) => string): string | null {
  const said = answered(asked);
  return said
    ? `The Complainant asked the institution for its records on ${formatDate(said.date)}. The Complainant states that the institution ${FIDREC[said.answer]}.`
    : null;
}

/** B-12. */
export function letterRecordsSentence(asked: ReportedEvent | null, formatDate: (date: string) => string): string | null {
  const said = answered(asked);
  return said ? `I asked for these records on ${formatDate(said.date)}. ${LETTER[said.answer]}` : null;
}
