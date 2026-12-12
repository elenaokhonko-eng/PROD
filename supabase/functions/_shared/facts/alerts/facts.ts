// U-27 (requirements 15.13): what a read alerts file gives the case's facts. Only messages with the institution's own
// time take part (U-27.7, "Messages with no time of their own"); alerts are never a source of payments (U-27.5).

import type { AccessEvent, AccessEventKind } from "../update/contract.ts";
import type { AlertFileReading, AlertKind } from "./types.ts";

/** A marker row in case_fact_candidates, like _source_scanned: the counts only, never the messages' words. */
export const ALERT_FILE_MARKER = "_alert_file";

/**
 * Each alert kind as one of the record's existing kinds, so no new word prints (W-9 as approved). The mapping is the
 * agent's, to be confirmed by Elena: a payment alert stays "Alert sent" (15.13, "What prints").
 */
export const ALERT_KIND_AS_RECORD_KIND: Record<AlertKind, AccessEventKind> = {
  payment_alert: "alert_sent",
  transaction_limit_change: "limit_changed",
  token_setup_code_sent: "otp_sent",
  digital_token_activated: "token_activated",
  token_cooling_notice: "alert_sent",
  card_added_to_wallet: "alert_sent",
  card_multiple_transactions_notice: "alert_sent",
  card_blocked: "alert_sent",
  alert_sent: "alert_sent",
};

const SGT = "+08:00";

type Candidate = { factKey: string; value: unknown; sourceType: "document"; sourceRef: Record<string, unknown> };

export function alertFileCandidates(reading: AlertFileReading, sourceRef: Record<string, unknown>): Candidate[] {
  const { entries: _entries, ...counts } = reading;
  const marker: Candidate = { factKey: ALERT_FILE_MARKER, value: counts, sourceType: "document", sourceRef: { ...sourceRef } };
  if (!reading.used) return [marker];
  const timed = reading.entries.filter((e) => e.event_at !== null);
  if (!timed.length) return [marker];
  const events: AccessEvent[] = timed.map((e) => ({
    timestamp: `${e.event_at}:00${SGT}` as AccessEvent["timestamp"],
    kind: ALERT_KIND_AS_RECORD_KIND[e.kind],
    deviceLabel: null,
    deviceRef: null,
    ip: null,
    channel: null,
    authorisedBy: null,
    sentTo: null,
    tokenRef: null,
    relatedTransactionIndex: null,
    fromAlerts: true,
    ...(e.kind === "payment_alert" ? { paymentAlert: true } : {}),
  }));
  return [
    {
      factKey: "access_events",
      value: events,
      sourceType: "document",
      sourceRef: { ...sourceRef, quotes: timed.map((e) => e.text), documentType: "payment_alerts", confidence: null, context: true },
    },
    marker,
  ];
}

/**
 * U-27.7: the payment alerts with no time of their own, summed over the alerts file markers of the case's ready documents
 * (rows of case_fact_candidates: their value and source_ref), as L-56 reads its marker. A row of another document, or
 * one without a whole count, adds nothing.
 */
export function paymentAlertsWithoutTimeFrom(rows: ReadonlyArray<{ value: unknown; source_ref: unknown }>, documentIds: readonly string[]): number {
  return rows.reduce((sum, r) => {
    const id = (r.source_ref as { documentId?: unknown } | null)?.documentId;
    const n = (r.value as { payment_alerts_no_time?: unknown } | null)?.payment_alerts_no_time;
    return typeof id === "string" && documentIds.includes(id) && Number.isInteger(n) && (n as number) > 0 ? sum + (n as number) : sum;
  }, 0);
}

/** The dates of the payments the case's statements list: where the year of each alert comes from (U-27.4 rule 4). */
export function statementPayments(candidates: ReadonlyArray<{ factKey: string; value: unknown; sourceType: string; sourceRef: Record<string, unknown> }>) {
  return candidates
    .filter((c) => c.factKey === "transactions" && c.sourceType === "document" &&
      (c.sourceRef.documentType === "bank_statement" || c.sourceRef.documentType === "card_statement"))
    .flatMap((c) => (Array.isArray(c.value) ? c.value : []).map((t) => ({ date: typeof t?.date === "string" ? t.date : null })));
}
