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
