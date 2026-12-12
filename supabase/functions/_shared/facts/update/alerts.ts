// A file of payment alert screenshots (requirement U-12, section 15.3): a record of events, not a statement. Its entries
// are the bank's messages as the Complainant holds them, not the bank's own record, so no check that concludes something
// from what a record does not show ever sees them. No alert is matched to a payment.

import type { AccessEvent } from "./contract.ts";

export const PAYMENT_ALERTS_EVIDENCE_TYPE = "PAYMENT_ALERT_SCREENSHOTS";

export interface PaymentAlertSummary {
  count: number;
  first: string;
  last: string;
}

/** The number of payment alerts and the times of the first and last. Null where there is none with a time. */
export function paymentAlertSummary(events: readonly AccessEvent[]): PaymentAlertSummary | null {
  const times = events.filter((e) => e.fromAlerts && e.paymentAlert).map((e) => e.timestamp);
  const timed = times.filter((t): t is string => Boolean(t)).sort();
  // An alert with no time would leave the first or last unknown, so nothing is summarised.
  if (!timed.length || timed.length !== times.length) return null;
  return { count: timed.length, first: timed[0], last: timed[timed.length - 1] };
}

// E-1 to E-5 (approvals Part 9, Elena, 1 Dec 2026). `at` words a time as the section does.
const alerts = (n: number) => `${n} payment alert${n === 1 ? "" : "s"}`;

/** E-2: the screenshots were uploaded and nothing of them could be used: no part of a sequence is shown as whole. */
export const ALERT_FILE_UNREAD_SENTENCE = "The times in the screenshots of payment alerts are not shown: the file could not be read in full.";

/** E-1, under the record table. */
export const alertCountSentence = (s: PaymentAlertSummary, at: (t: string) => string) =>
  `The screenshots of payment alerts hold ${alerts(s.count)}, the first at ${at(s.first)} and the last at ${at(s.last)}.`;

/**
 * E-1 with the payment alerts that carry no time of their own (a card alert, for one; U-27.7). The count-only forms are
 * Elena's words of 12 Dec 2026, "payment alert(s)" as written, one form for every count. Where every payment alert
 * carries a time, E-1 as approved. `timed` is the summary of the timed ones (paymentAlertSummary); null where none.
 */
export function alertCountLine(timed: PaymentAlertSummary | null, withoutTime: number, at: (t: string) => string): string | null {
  if (withoutTime <= 0) return timed ? alertCountSentence(timed, at) : null;
  const total = (timed?.count ?? 0) + withoutTime;
  if (!timed) {
    return `The screenshots of payment alerts hold ${total} payment alert(s). They carry no time of their own, so no first or last time is shown.`;
  }
  return `The screenshots of payment alerts hold ${total} payment alert(s). ${timed.count} of them carry a time: the first at ${at(timed.first)} and the last at ${at(timed.last)}.`;
}

/** E-3, 12 hours after a token was activated. Null where none falls in them: the screenshots are not the whole record. */
export function alertsAfterActivationSentence(events: readonly AccessEvent[], activatedAt: string): string | null {
  const from = Date.parse(activatedAt);
  const n = events.filter((e) => {
    if (!e.fromAlerts || !e.paymentAlert || !e.timestamp) return false;
    const gap = Date.parse(e.timestamp) - from;
    return gap >= 0 && gap <= 12 * 3_600_000;
  }).length;
  return n ? `The screenshots show ${alerts(n)} in the 12 hours after it.` : null;
}

/** E-4, the chronology's two entries. */
export const firstAlertSentence = (s: PaymentAlertSummary, at: (t: string) => string) =>
  `The first payment alert in the screenshots was at ${at(s.first)}.`;
export const lastAlertSentence = (s: PaymentAlertSummary, at: (t: string) => string) => `The last was at ${at(s.last)}.`;

/** E-5, the fraud surveillance comparison's record line. */
export const alertSpanSentence = (s: PaymentAlertSummary, at: (t: string) => string) =>
  `The screenshots show ${alerts(s.count)} between ${at(s.first)} and ${at(s.last)}.`;
