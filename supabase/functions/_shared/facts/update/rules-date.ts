// P-1, Fix A (Elena, 12 Dec 2026; approvals file, Part 15): where no disputed payment has a date, the rules are read as
// they stood on the date the person discovered the scam, and the FIDReC pack says so once, where the rules start.
// Only the date a rule is read on falls back: a payment's own date is never filled, so a check that compares payment
// times with alerts or reports, or prints a payment's date, sees no date, as before.
//
// Plain TypeScript for Deno and Node: relative imports with .ts extensions, no npm imports.

import type { IsoDate, SectionInput } from "./contract.ts";

/** Approved wording (P-1), FIDReC pack. */
export const RULES_READ_ON_DISCOVERY_LINE = (date: string) =>
  `The payment dates are not confirmed by a statement. The rules below are read as they stood on ${date}, the date the Complainant discovered the scam.`;

/** Approved wording (P-1), bank pack. Not printed: the bank pack reads no rule by payment date (see the patch report). */
export const RULES_READ_ON_DISCOVERY_LINE_BANK = (date: string) =>
  `The payment dates are not confirmed by a statement. The rules below are read as they stood on ${date}, the date I discovered the scam.`;

const dayOf = (d: string | null | undefined): IsoDate | null =>
  typeof d === "string" && /^\d{4}-\d{2}-\d{2}/.test(d) ? d.slice(0, 10) : null;

/** The discovery date to read the rules on: only where there are disputed payments and none has a date. */
export function rulesReadOnFrom(payments: ReadonlyArray<{ date: string | null }>, discovered: unknown): IsoDate | undefined {
  if (!payments.length || payments.some((p) => dayOf(p.date))) return undefined;
  return dayOf(typeof discovered === "string" ? discovered : null) ?? undefined;
}

/**
 * The earliest of a group's payment dates, or, where the group has payments and none has a date, the discovery date of
 * Fix A. An empty group reads nothing: a card-only case does not bring in the account rules.
 */
export function rulesDate(input: Pick<SectionInput, "rulesReadOn">, dates: ReadonlyArray<string | null | undefined>): IsoDate | null {
  const known = dates.map(dayOf).filter((d): d is IsoDate => d !== null).sort();
  return known[0] ?? (dates.length ? input.rulesReadOn ?? null : null);
}

/** Each distinct known date in order, or, as rulesDate, the discovery date of Fix A for a group of undated payments. */
export function rulesDates(input: Pick<SectionInput, "rulesReadOn">, dates: ReadonlyArray<string | null | undefined>): IsoDate[] {
  const known = [...new Set(dates.map(dayOf).filter((d): d is IsoDate => d !== null))].sort();
  return known.length ? known : dates.length && input.rulesReadOn ? [input.rulesReadOn] : [];
}
