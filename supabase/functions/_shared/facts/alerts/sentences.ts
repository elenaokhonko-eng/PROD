// U-27 (requirements 15.13, "What prints"): the two sentences proposed for the U-27 release. NOT APPROVED: Elena,
// 11 Dec 2026, "build with them as placeholders, clearly marked, and list them for me". Every line printed from here
// starts with PLACEHOLDER_MARK until she approves the words; then the mark is removed and `approved` set, in one commit
// that names her approval.

import type { AlertFileReading } from "./types.ts";

export const PLACEHOLDER_MARK = "[PLACEHOLDER U-27, NOT APPROVED]";

export const U27_PLACEHOLDER_SENTENCES = [
  {
    id: "U27-S1-cut-off",
    approved: false,
    render: (n: number) => `${PLACEHOLDER_MARK} ${n} messages are cut off at the edge of a screenshot and are not counted.`,
  },
  {
    id: "U27-S2-no-year",
    approved: false,
    render: (_n: number) =>
      `${PLACEHOLDER_MARK} The times in the screenshots of payment alerts are not shown: the messages carry no year, and no statement in the case gives one.`,
  },
] as const;

/** The lines an alerts file adds to the record section. E-1 and E-2 stay with the existing code. */
export function alertFileLines(marker: Omit<AlertFileReading, "entries">): string[] {
  if (!marker.used) return marker.reason === "no_year" ? [U27_PLACEHOLDER_SENTENCES[1].render(0)] : [];
  return marker.cut_off > 0 ? [U27_PLACEHOLDER_SENTENCES[0].render(marker.cut_off)] : [];
}
