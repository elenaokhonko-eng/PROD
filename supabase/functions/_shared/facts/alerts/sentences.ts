// U-27 (requirements 15.13, "What prints"): the two sentences of the U-27 release. Approved by Elena on 12 Dec 2026,
// with the placeholder mark removed, including the singular form for one message. Change no word without her approval.

import type { AlertFileReading } from "./types.ts";

export const U27_SENTENCES = [
  {
    id: "U27-S1-cut-off",
    approved: true,
    render: (n: number) =>
      n === 1
        ? "1 message is cut off at the edge of a screenshot and is not counted."
        : `${n} messages are cut off at the edge of a screenshot and are not counted.`,
  },
  {
    id: "U27-S2-no-year",
    approved: true,
    render: (_n: number) =>
      "The times in the screenshots of payment alerts are not shown: the messages carry no year, and no statement in the case gives one.",
  },
] as const;

/** The lines an alerts file adds to the record section. E-1 and E-2 stay with the existing code. */
export function alertFileLines(marker: Omit<AlertFileReading, "entries">): string[] {
  if (!marker.used) return marker.reason === "no_year" ? [U27_SENTENCES[1].render(0)] : [];
  return marker.cut_off > 0 ? [U27_SENTENCES[0].render(marker.cut_off)] : [];
}
