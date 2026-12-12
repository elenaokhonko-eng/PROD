// U-27.4, U-27.5 and U-27.7 (requirements 15.13): a whole file of alert screenshots, decided by code. Whole or nothing:
// nothing is used as if whole when part of it could not be read.

import { readDbsMessage } from "./dbs.ts";
import type { AlertEntry, AlertFileReading, AlertFileUnusedReason, AlertKind, PageReading, TranscribedEntry } from "./types.ts";

/**
 * An identity number after its label (13 Dec): an optional "no", "number" or "num", up to 12 characters that are not
 * letters or digits, then up to 2 letters, 6 to 12 digits and up to 1 letter.
 */
const ID_LABEL_ANY_CASE =
  /\b(?:passport|identity card|ID no|ID number)(?:\s*(?:no\.?|number|num))?[^A-Za-z\d\n]{0,12}[A-Za-z]{0,2}\d{6,12}[A-Za-z]?\b/i;
/** The same, for labels matched only as written, so ordinary words (fin, ic) cannot set it off. */
const ID_LABEL_AS_WRITTEN =
  /\b(?:NRIC|FIN|IC|KTP|HKID|MyKad)(?:\s*(?:[Nn]o\.?|[Nn]umber|[Nn]um))?[^A-Za-z\d\n]{0,12}[A-Za-z]{0,2}\d{6,12}[A-Za-z]?\b/;

/**
 * What the copying was told to redact and must not hold: a one-time code, a full card number, an identity number.
 * It refuses; it never masks (masking is L-57). Widened on 13 Dec, for U-26 as well, to passport numbers and other
 * identity formats: a Singapore passport (E or K, 7 digits, a letter), a MyKad with dashes, a Hong Kong identity
 * number, and any passport or identity number after its label.
 */
export function leftoverSensitive(text: string): boolean {
  return /\b(?:\d[ -]?){12,18}\d\b/.test(text) ||
    /\b[STFGMEK]\d{7}[A-Z]\b/.test(text) ||
    /\b(?:OTP|code|enter|PIN|passcode)\b[^\d\n]{0,20}\d{4,8}\b/i.test(text) ||
    /\b\d{6}-\d{2}-\d{4}\b/.test(text) ||
    /\b[A-Z]{1,2}\d{6}\s?\(\s?[\dA]\s?\)/.test(text) ||
    ID_LABEL_ANY_CASE.test(text) ||
    ID_LABEL_AS_WRITTEN.test(text);
}

const pad = (n: number) => String(n).padStart(2, "0");
const dayNumber = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d) / 86_400_000;

/**
 * U-27.4 rule 4: messages carry no year; it comes from the case's statements (as for card rows, C-11). The year chosen
 * puts the day nearest the statements' dates, so a file that crosses a year end takes each side's own year.
 */
function yearFor(day: number, month: number, statementDays: number[]): number {
  const first = Math.min(...statementDays);
  const last = Math.max(...statementDays);
  const firstYear = new Date(first * 86_400_000).getUTCFullYear();
  const lastYear = new Date(last * 86_400_000).getUTCFullYear();
  let best = firstYear;
  let bestDistance = Infinity;
  for (let y = firstYear - 1; y <= lastYear + 1; y++) {
    const n = dayNumber(y, month, day);
    const distance = n < first ? first - n : n > last ? n - last : 0;
    if (distance < bestDistance) [best, bestDistance] = [y, distance];
  }
  return best;
}

/** Line breaks and runs of spaces are the screenshot's layout, not words (the proof of 12 Dec). Words are compared. */
export const wordsOf = (s: string) => s.replace(/\s+/g, " ").trim();

const sameMessage = (a: TranscribedEntry, b: TranscribedEntry) =>
  wordsOf(a.text) === wordsOf(b.text) && wordsOf(a.sender) === wordsOf(b.sender) &&
  wordsOf(a.subject) === wordsOf(b.subject) && a.source_kind === b.source_kind;

const unused = (reason: AlertFileUnusedReason): AlertFileReading =>
  ({ used: false, reason, entries: [], cut_off: 0, no_time: 0, payment_alerts_no_time: 0, stitched: 0, by_kind: {}, statement_check: null });

export function readAlertFile(input: {
  institution: "dbs";
  pages: PageReading[];
  statementPayments: ReadonlyArray<{ date: string | null }>;
}): AlertFileReading {
  const { pages } = input;
  if (pages.some((p) => !p.ok)) return unused("page_not_transcribed");
  const all = pages.flatMap((p) => p.entries);
  if (all.some((e) => leftoverSensitive([e.text, e.subject, e.sent_line, e.phone_time_line].join("\n")))) return unused("entry_refused");

  const read = new Map<TranscribedEntry, ReturnType<typeof readDbsMessage>>();
  for (const e of all) if (e.complete) read.set(e, readDbsMessage(e));
  if ([...read.values()].some((f) => f.time_source === "unreadable")) return unused("time_unreadable");

  const statementDays = input.statementPayments
    .map((p) => (p.date && /^\d{4}-\d{2}-\d{2}$/.test(p.date) ? dayNumber(+p.date.slice(0, 4), +p.date.slice(5, 7), +p.date.slice(8, 10)) : null))
    .filter((n): n is number => n !== null);
  const timed = [...read.values()].some((f) => f.time_source === "in_message");
  if (timed && !statementDays.length) return unused("no_year");

  const at = (e: TranscribedEntry): string | null => {
    const f = read.get(e);
    if (!f || f.time_source !== "in_message") return null;
    const y = yearFor(f.event_day!, f.event_month!, statementDays);
    return `${y}-${pad(f.event_month!)}-${pad(f.event_day!)}T${f.event_time}`;
  };

  // Rule 3 and rule 7: pages in the order of the institution's times. A page whose complete messages hold no time keeps
  // its place after the timed pages, in the file's order.
  const byOrder = (p: PageReading) => [...p.entries].sort((a, b) => a.order - b.order);
  const firstTime = (p: PageReading) => byOrder(p).filter((e) => e.complete).map(at).filter((t): t is string => t !== null).sort()[0] ?? null;
  const ordered = pages
    .map((p, i) => ({ p, i, t: firstTime(p) }))
    .sort((a, b) => (a.t && b.t ? a.t.localeCompare(b.t) || a.i - b.i : a.t ? -1 : b.t ? 1 : a.i - b.i))
    .map((x) => x.p);

  // Rule 7: overlapping screenshots of the same thread are stitched; the run they share is counted once. Two identical
  // messages inside one screenshot are always both counted. Screenshots of different kinds (an email, an SMS thread)
  // are never stitched to each other.
  const dropped = new Set<TranscribedEntry>();
  let stitched = 0;
  const lastOfKind = new Map<string, TranscribedEntry[]>();
  for (const page of ordered) {
    const complete = byOrder(page).filter((e) => e.complete);
    if (!complete.length) continue;
    const kind = complete[0].source_kind;
    const before = lastOfKind.get(kind) ?? [];
    let run = 0;
    for (let k = Math.min(before.length, complete.length); k > 0; k--) {
      const tail = before.slice(-k);
      if (tail.every((e, i) => sameMessage(e, complete[i]))) {
        run = k;
        break;
      }
    }
    complete.slice(0, run).forEach((e) => dropped.add(e));
    stitched += run;
    lastOfKind.set(kind, complete);
  }

  const pageRank = new Map(ordered.map((p, i) => [p.page, i]));
  const entries: AlertEntry[] = all
    .filter((e) => e.complete && !dropped.has(e))
    .map((e) => ({ ...e, ...read.get(e)!, event_at: at(e) }))
    .sort((a, b) => {
      if (a.event_at && b.event_at) return a.event_at.localeCompare(b.event_at) || pageRank.get(a.page)! - pageRank.get(b.page)! || a.order - b.order;
      if (a.event_at || b.event_at) return a.event_at ? -1 : 1;
      return pageRank.get(a.page)! - pageRank.get(b.page)! || a.order - b.order;
    });

  const by_kind: Partial<Record<AlertKind, number>> = {};
  for (const e of entries) by_kind[e.kind] = (by_kind[e.kind] ?? 0) + 1;

  // Rule 7: the check on a wrong stitch. Recorded only; no alert is matched to a payment (L-1 and L-2 stay postponed).
  const paymentAlerts = entries.filter((e) => e.kind === "payment_alert" && e.event_at);
  const days = new Set(paymentAlerts.map((e) => e.event_at!.slice(0, 10)));
  const payments = input.statementPayments.filter((p) => p.date && days.has(p.date)).length;

  return {
    used: true,
    reason: null,
    entries,
    cut_off: all.filter((e) => !e.complete).length,
    no_time: entries.filter((e) => e.time_source === "none").length,
    payment_alerts_no_time: entries.filter((e) => e.kind === "payment_alert" && !e.event_at).length,
    stitched,
    by_kind,
    statement_check: { alerts: paymentAlerts.length, payments, agree: paymentAlerts.length === payments },
  };
}

/**
 * DBS first (15.13); OCBC and UOB follow, each with its own patterns. A file is read by the DBS table only where its
 * copied messages name DBS, POSB or digibank; any other file is read as before.
 */
export function isDbsAlertFile(pages: readonly PageReading[]): boolean {
  return pages.some((p) => p.entries.some((e) => /\b(?:DBS|POSB|digibank)\b/i.test(`${e.sender}\n${e.subject}\n${e.text}`)));
}
