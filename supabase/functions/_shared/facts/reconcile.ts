// Deterministic reconciliation (design section 2): candidate values from the story, answers and documents are
// compared per fact key and turned into findings. The model never takes part here; it only extracted the candidates.

import {
  ANSWER_ONLY_FACT_KEYS,
  type BankReply,
  COMBINED_LIST_FACT_KEYS,
  DOCUMENT_ONLY_FACT_KEYS,
  type FactKey,
  type FactValues,
  type Institution,
  type Money,
  RECONCILED_FACT_KEYS,
  type ReportedEvent,
  type SourceType,
  TECHNICAL_RECORD_FACT_KEYS,
  type TotalLoss,
  type Transaction,
  UPDATE_RECONCILED_FACT_KEYS,
} from "./keys.ts";
import { daysBetween } from "./normalise.ts";
import {
  type AccessEvent,
  type CardAuthEvent,
  type CardDisputeResponse,
  type DeviceRecognition,
  type FidrecDisputeDates,
  type InstitutionFaultLabel,
  TECHNICAL_RECORD_DOCUMENT_TYPES,
  type TransactionAlertThreshold,
} from "./update/contract.ts";

export interface FactCandidate<K extends FactKey = FactKey> {
  factKey: K;
  value: FactValues[K];
  sourceType: SourceType;
  sourceRef: Record<string, unknown>;
}

export type FindingType = "conflict" | "unsupported" | "missing" | "agreed";

export interface FindingValue {
  value: unknown;
  sources: Array<{ sourceType: SourceType; sourceRef: Record<string, unknown> }>;
}

export interface ReconciledFinding {
  factKey: FactKey;
  findingType: FindingType;
  values: FindingValue[];
  valuesHash: string;
}

// Facts that normally come with a document. A "yes" here with no document behind it is `unsupported`.
const DOCUMENT_EXPECTED: ReadonlySet<FactKey> = new Set(["transactions", "total_loss", "reported_to_police", "bank_reply"]);

const MONEY_TOLERANCE = 1;
const DATE_TOLERANCE_DAYS = 1;
const TRANSACTION_AMOUNT_TOLERANCE = 0.01;

function sameMoney(a: Money, b: Money, tolerance = MONEY_TOLERANCE): boolean {
  if (a.currency !== b.currency) return false;
  return Math.abs(a.amount - b.amount) <= tolerance;
}

function sameDate(a: string | null, b: string | null): boolean {
  if (!a || !b) return true;
  return Math.abs(daysBetween(a, b)) <= DATE_TOLERANCE_DAYS;
}

// When something was reported or answered: a date one day away is another answer (Elena, 29 Nov 2026).
const sameDay = (a: string | null, b: string | null) => !a || !b || a === b;

// References are compared as their own facts (bank_case_reference, police_report_number), so a missing or different
// reference never turns "Yes" into a conflict (finding A2).
function sameEvent(a: ReportedEvent, b: ReportedEvent): boolean {
  return a.value === b.value && sameDay(a.date, b.date);
}

function sameReference(a: string, b: string): boolean {
  const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  return key(a) === key(b);
}

function sameLoss(a: TotalLoss, b: TotalLoss): boolean {
  return sameMoney(a, b) && (!a.account || !b.account || a.account === b.account);
}

function sameBankReply(a: BankReply, b: BankReply): boolean {
  // "No final reply yet" (the FIDReC route answer) agrees with any reply that is not final and conflicts only with a
  // final reply, so a final-reply letter is put to the person on the confirm screen (PB-24).
  if (a.status === "not_final" || b.status === "not_final") return a.status !== "final_reply" && b.status !== "final_reply";
  return a.status === b.status && sameDay(a.date, b.date) && (!a.outcome || !b.outcome || a.outcome === b.outcome);
}

function setKey(values: readonly string[]): string[] {
  return [...new Set(values.map((v) => v.toLowerCase()))].sort();
}

function isSubset(a: readonly string[], b: readonly string[]): boolean {
  return a.every((v) => b.includes(v));
}

function setValues(key: FactKey, value: unknown): string[] | null {
  if (key === "institution_names") return setKey((value as Institution[]).map((i) => i.name));
  if (key === "account_types" || key === "scam_type") return setKey(value as string[]);
  return null;
}

// "Unsure" adds no information when another source gives a definite value.
function isUnsure(key: FactKey, value: unknown): boolean {
  if (value === "unsure") return true;
  if (
    key === "reported_to_bank" || key === "reported_to_police" || key === "written_complaint_sent" || key === "fidrec_filed" ||
    key === "access_record_requested" || key === "card_dispute_requested"
  ) {
    return (value as ReportedEvent).value === "unsure";
  }
  if (key === "token_activation_method") return value === "not_known";
  if (key === "card_dispute_response") return (value as CardDisputeResponse).status === "not_known";
  return false;
}

// ---------------------------------------------------------------------------------------------------------------
// Technical records (brief 3b). Two records of the same account can cover different days, so their lines are
// combined; they differ only when the same line (same time and kind) says different things.
// ---------------------------------------------------------------------------------------------------------------

type RecordEvent = AccessEvent | CardAuthEvent;

function eventKey(key: FactKey, event: RecordEvent): string {
  if (!event.timestamp) return `untimed:${JSON.stringify(event)}`;
  const when = Date.parse(event.timestamp);
  if (key === "access_events") return `${when}|${(event as AccessEvent).kind}`;
  const card = event as CardAuthEvent;
  return `${when}|${(card.merchant ?? "").toLowerCase()}|${card.walletProvisionedAt ? Date.parse(card.walletProvisionedAt) : ""}`;
}

// The fields a comparison turns on. Wording such as the channel's name can differ between two exports of one line.
const COMPARED_FIELDS: Record<"access_events" | "card_auth_events", string[]> = {
  access_events: ["deviceRef", "ip"],
  card_auth_events: ["deviceRef", "tokenRef", "entryMode", "authentication", "authenticationResult"],
};

function eventsAgree(key: FactKey, a: RecordEvent, b: RecordEvent): boolean {
  const x = a as unknown as Record<string, unknown>;
  const y = b as unknown as Record<string, unknown>;
  return COMPARED_FIELDS[key as "access_events" | "card_auth_events"].every((field) => {
    if (x[field] === null || y[field] === null || x[field] === undefined || y[field] === undefined) return true;
    if (x[field] === "not_known" || y[field] === "not_known") return true;
    return typeof x[field] === "string" && typeof y[field] === "string"
      ? (x[field] as string).toLowerCase() === (y[field] as string).toLowerCase()
      : x[field] === y[field];
  });
}

function sameEventLists(key: FactKey, a: readonly RecordEvent[], b: readonly RecordEvent[]): boolean {
  const byKey = new Map(a.map((e) => [eventKey(key, e), e]));
  return b.every((e) => {
    const other = byKey.get(eventKey(key, e));
    return !other || eventsAgree(key, other, e);
  });
}

function fillEvent(a: RecordEvent, b: RecordEvent): RecordEvent {
  const x = a as unknown as Record<string, unknown>;
  const y = b as unknown as Record<string, unknown>;
  const out: Record<string, unknown> = { ...x };
  for (const field of Object.keys(y)) {
    if (out[field] === null || out[field] === undefined || out[field] === "not_known") out[field] = y[field] ?? out[field];
  }
  return out as unknown as RecordEvent;
}

function byTime(a: { timestamp: string | null }, b: { timestamp: string | null }): number {
  if (!a.timestamp || !b.timestamp) return a.timestamp ? -1 : b.timestamp ? 1 : 0;
  return Date.parse(a.timestamp) - Date.parse(b.timestamp);
}

function mergeEventLists(key: FactKey, a: readonly RecordEvent[], b: readonly RecordEvent[]): RecordEvent[] {
  const merged = new Map<string, RecordEvent>();
  for (const [i, event] of [...a, ...b].entries()) {
    // U-12: two alerts in one minute are two alerts. Only lines of the bank's own record are combined.
    const k = (event as AccessEvent).fromAlerts ? `alert:${i}` : eventKey(key, event);
    const prior = merged.get(k);
    merged.set(k, prior ? fillEvent(prior, event) : event);
  }
  return [...merged.values()].sort(byTime);
}

/** A device the records show, before the complainant says whether it is theirs (the confirm screen's list). */
export type RecordedDevice = Omit<DeviceRecognition, "answer">;

function earlier(a: string | null, b: string | null): string | null {
  if (!a || !b) return a ?? b;
  return Date.parse(b) < Date.parse(a) ? b : a;
}

/**
 * Each distinct device in the records, with the time it was first seen. A device is known by its reference; a line
 * that names a device only by its label (a wallet provisioned on "Phone model X") is the device with that label.
 */
export function devicesInRecords(access: readonly AccessEvent[], card: readonly CardAuthEvent[]): RecordedDevice[] {
  const sightings = [
    ...access.map((e) => ({ ref: e.deviceRef, label: e.deviceLabel, at: e.timestamp })),
    ...card.map((e) => ({ ref: e.deviceRef, label: e.deviceLabel, at: e.timestamp })),
    ...card.map((e) => ({ ref: null, label: e.walletDeviceLabel, at: e.walletProvisionedAt ?? e.timestamp })),
  ].filter((s) => s.ref || s.label);
  const devices: RecordedDevice[] = [];
  const sameLabel = (a: string | null, b: string | null) => Boolean(a && b && a.trim().toLowerCase() === b.trim().toLowerCase());
  for (const s of [...sightings.filter((s) => s.ref), ...sightings.filter((s) => !s.ref)]) {
    const known = s.ref
      ? devices.find((d) => d.deviceRef === s.ref)
      : devices.find((d) => sameLabel(d.deviceLabel, s.label));
    if (known) {
      known.firstSeenAt = earlier(known.firstSeenAt, s.at);
      known.deviceLabel = known.deviceLabel ?? s.label;
    } else {
      devices.push({ deviceRef: s.ref, deviceLabel: s.label, firstSeenAt: s.at });
    }
  }
  return devices.sort((a, b) => byTime({ timestamp: a.firstSeenAt }, { timestamp: b.firstSeenAt }));
}

/** The key the confirm screen and the validation use for one device. */
export function deviceKey(device: { deviceRef: string | null; deviceLabel: string | null }): string {
  return device.deviceRef ? `ref:${device.deviceRef}` : `label:${(device.deviceLabel ?? "").trim().toLowerCase()}`;
}

function normalisedName(value: string | null): string {
  return (value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function localDate(timestamp: string | null): string | null {
  return timestamp ? timestamp.slice(0, 10) : null;
}

/**
 * Links record lines to the confirmed payments (`transactionIndex`, `relatedTransactionIndex`) where exactly one
 * payment fits: same date and, for a card line, the same merchant. Everything else stays null; nothing is guessed.
 * Indices the record already carries are kept.
 */
export function linkRecordsToTransactions(
  transactions: readonly Transaction[],
  access: readonly AccessEvent[],
  card: readonly CardAuthEvent[],
): { access: AccessEvent[]; card: CardAuthEvent[] } {
  const only = (matches: number[]) => (matches.length === 1 ? matches[0] : null);
  const indices = transactions.map((_, i) => i);
  const linkedCard = card.map((e) => {
    if (e.transactionIndex !== null || !e.merchant || !e.timestamp) return e;
    const merchant = normalisedName(e.merchant);
    const matches = indices.filter((i) => {
      const t = transactions[i];
      const payee = normalisedName(t.payee);
      return t.date === localDate(e.timestamp) && (t.instrument === "sg_card" || t.instrument === null) &&
        payee.length > 0 && (payee.includes(merchant) || merchant.includes(payee));
    });
    return { ...e, transactionIndex: only(matches) };
  });
  const linkedAccess = access.map((e) => {
    if (e.relatedTransactionIndex !== null || e.kind !== "payment_authenticated" || !e.timestamp) return e;
    const matches = indices.filter((i) => transactions[i].date === localDate(e.timestamp) && transactions[i].instrument !== "sg_card");
    return { ...e, relatedTransactionIndex: only(matches) };
  });
  return { access: linkedAccess, card: linkedCard };
}

// Matching for transactions: date within a day and amount within 1%, one-to-one, largest amounts first.
// Matching for transactions: date within a day and amount within 1%, one-to-one, largest amounts first. The same
// amount pairs before a close one and the same day before the next, so that a payment is never left unmatched because
// its own row was given to a neighbour (staging, 29 Nov: 14 of 146 payments marked as in no document).
export function matchTransactions(a: readonly Transaction[], b: readonly Transaction[]) {
  const pairs: Array<[number, number]> = [];
  const usedA = new Set<number>();
  const usedB = new Set<number>();
  const order = a.map((_, i) => i).sort((x, y) => a[y].amount.amount - a[x].amount.amount);
  for (const [exactAmount, exactDay] of [[true, true], [true, false], [false, true], [false, false]]) {
    for (const i of order) {
      if (usedA.has(i)) continue;
      const ta = a[i];
      const room = exactAmount ? 0.005 : Math.max(TRANSACTION_AMOUNT_TOLERANCE * ta.amount.amount, 0.01);
      const j = b.findIndex((tb, idx) =>
        !usedB.has(idx) &&
        ta.amount.currency === tb.amount.currency &&
        Math.abs(ta.amount.amount - tb.amount.amount) <= room &&
        (exactDay ? ta.date === tb.date : sameDate(ta.date, tb.date)) &&
        (!ta.last4 || !tb.last4 || ta.last4 === tb.last4)
      );
      if (j >= 0) {
        usedA.add(i);
        usedB.add(j);
        pairs.push([i, j]);
      }
    }
  }
  return {
    pairs,
    unmatchedA: a.map((_, i) => i).filter((i) => !usedA.has(i)),
    unmatchedB: b.map((_, j) => j).filter((j) => !usedB.has(j)),
  };
}

function equivalent(key: FactKey, a: unknown, b: unknown): boolean {
  switch (key) {
    case "institution_names":
    case "account_types":
    case "scam_type": {
      const sa = setValues(key, a)!;
      const sb = setValues(key, b)!;
      return isSubset(sa, sb) || isSubset(sb, sa);
    }
    case "total_loss":
      return sameLoss(a as TotalLoss, b as TotalLoss);
    case "amount_recovered_or_offered":
      return sameMoney(a as Money, b as Money);
    case "bank_case_reference":
    case "police_report_number":
      return sameReference(a as string, b as string);
    case "reported_to_bank":
    case "reported_to_police":
    case "written_complaint_sent":
    case "fidrec_filed":
      return sameEvent(a as ReportedEvent, b as ReportedEvent);
    case "bank_reply":
      return sameBankReply(a as BankReply, b as BankReply);
    case "transactions": {
      const m = matchTransactions(a as Transaction[], b as Transaction[]);
      return m.unmatchedA.length === 0 && m.unmatchedB.length === 0;
    }
    case "access_events":
    case "card_auth_events":
      return sameEventLists(key, a as RecordEvent[], b as RecordEvent[]);
    case "access_record_requested":
    case "card_dispute_requested":
      return sameEvent(a as ReportedEvent, b as ReportedEvent);
    case "card_dispute_response": {
      const x = a as CardDisputeResponse;
      const y = b as CardDisputeResponse;
      return x.status === y.status && sameDate(x.date, y.date);
    }
    case "institution_fault_label":
      return (a as InstitutionFaultLabel).label.toLowerCase() === (b as InstitutionFaultLabel).label.toLowerCase();
    case "balance_before_first_disputed_payment":
      return sameMoney(a as Money, b as Money);
    case "transaction_alert_threshold": {
      const x = a as TransactionAlertThreshold;
      const y = b as TransactionAlertThreshold;
      return sameMoney(x.amount, y.amount, 0) && (x.setBy === y.setBy || x.setBy === "not_known" || y.setBy === "not_known");
    }
    // EUPG Section 8 (decision 8): lists from different sources are combined, never set against each other.
    case "disputed_amount_payment_requests":
    case "charges_on_disputed_amount":
    case "credit_bureau_reports":
    case "credit_account_status":
      return true;
    case "fidrec_dispute_dates": {
      const x = a as FidrecDisputeDates;
      const y = b as FidrecDisputeDates;
      return sameDate(x.startedOn, y.startedOn) && sameDate(x.institutionToldOn, y.institutionToldOn) &&
        sameDate(x.completedOrClosedOn, y.completedOrClosedOn);
    }
    default:
      return JSON.stringify(a) === JSON.stringify(b);
  }
}

// Section 8 list entries (requests, charges, credit bureau reports, account statuses): the union, one entry per distinct
// entry, by date (an account status by its "as at" date).
// A report stated both by a letter and by the complainant stays twice, each with its own label.
function combineListEntries(a: readonly unknown[], b: readonly unknown[]): unknown[] {
  const byKey = new Map<string, unknown>();
  for (const entry of [...a, ...b]) byKey.set(stableStringify(entry), entry);
  return [...byKey.values()].sort((x, y) => {
    const dx = (x as { date?: string | null; asOf?: string | null }).date ?? (x as { asOf?: string | null }).asOf ?? "";
    const dy = (y as { date?: string | null; asOf?: string | null }).date ?? (y as { asOf?: string | null }).asOf ?? "";
    return dx < dy ? -1 : dx > dy ? 1 : 0;
  });
}

// Merging equivalent values: sets take the union, events and replies keep the most complete record.
function merge(key: FactKey, a: unknown, b: unknown): unknown {
  if (key === "institution_names") {
    const byName = new Map<string, Institution>();
    for (const i of [...(a as Institution[]), ...(b as Institution[])]) byName.set(i.name.toLowerCase(), i);
    return [...byName.values()];
  }
  if (key === "account_types" || key === "scam_type") return [...new Set([...(a as string[]), ...(b as string[])])];
  if (key === "total_loss") {
    const x = a as TotalLoss;
    const y = b as TotalLoss;
    const portions = x.portions?.length ? x.portions : y.portions;
    return { ...x, account: x.account ?? y.account ?? null, ...(portions?.length ? { portions } : {}) };
  }
  if (
    key === "reported_to_bank" || key === "reported_to_police" || key === "written_complaint_sent" || key === "fidrec_filed" ||
    key === "access_record_requested" || key === "card_dispute_requested"
  ) {
    const x = a as ReportedEvent;
    const y = b as ReportedEvent;
    return { value: x.value, date: x.date ?? y.date, reference: x.reference ?? y.reference, channel: x.channel ?? y.channel };
  }
  if (key === "access_events" || key === "card_auth_events") return mergeEventLists(key, a as RecordEvent[], b as RecordEvent[]);
  if (key === "card_dispute_response") {
    const x = a as CardDisputeResponse;
    const y = b as CardDisputeResponse;
    return { status: x.status, date: x.date ?? y.date, reasonStated: x.reasonStated ?? y.reasonStated, outcome: x.outcome ?? y.outcome };
  }
  if (key === "institution_fault_label") {
    const x = a as InstitutionFaultLabel;
    const y = b as InstitutionFaultLabel;
    return { ...x, conduct: x.conduct ?? y.conduct };
  }
  if (key === "transaction_alert_threshold") {
    const x = a as TransactionAlertThreshold;
    const y = b as TransactionAlertThreshold;
    return { amount: x.amount, setBy: x.setBy === "not_known" ? y.setBy : x.setBy };
  }
  if (COMBINED_LIST_FACT_KEYS.has(key)) return combineListEntries(a as unknown[], b as unknown[]);
  if (key === "fidrec_dispute_dates") {
    const x = a as FidrecDisputeDates;
    const y = b as FidrecDisputeDates;
    return {
      startedOn: x.startedOn ?? y.startedOn,
      institutionToldOn: x.institutionToldOn ?? y.institutionToldOn,
      completedOrClosedOn: x.completedOrClosedOn ?? y.completedOrClosedOn,
    };
  }
  if (key === "bank_reply") {
    const x = a as BankReply;
    const y = b as BankReply;
    // The more specific reply wins over "no final reply yet".
    if (x.status === "not_final") return y;
    if (y.status === "not_final") return x;
    return {
      status: x.status,
      date: x.date ?? y.date,
      outcome: x.outcome ?? y.outcome,
      qualifies: x.qualifies ?? y.qualifies,
      reference: x.reference ?? y.reference,
    };
  }
  return a;
}

// A payment is read only from a statement (12.44), so for payments a document source is a statement.
const fromStatement = (sources: FindingValue["sources"]) => sources.some((s) => s.sourceType === "document");

// F-1 (requirements 14.2, Elena, 7 Dec 2026). Two lists that agree are the same payments, paired one to one. For each
// pair the version with a date is kept; where both or neither has one, the statement's version is kept. A missing date
// still matches any date, so the lists agree; before this the first source's list was kept whole, and a story read
// without the date printed "Date not given" beside a statement that showed it. The list follows the statement's order.
function mergeTransactions(a: Transaction[], aStatement: boolean, b: Transaction[], bStatement: boolean): Transaction[] {
  const { pairs } = matchTransactions(a, b);
  const preferB = bStatement && !aStatement;
  const pick = (own: Transaction, other: Transaction | undefined, preferOther: boolean): Transaction => {
    if (!other) return own;
    if (Boolean(own.date) !== Boolean(other.date)) return own.date ? own : other;
    return preferOther ? other : own;
  };
  if (preferB) {
    const fromB = new Map(pairs.map(([i, j]) => [j, i]));
    return b.map((t, j) => pick(t, fromB.has(j) ? a[fromB.get(j)!] : undefined, false));
  }
  const fromA = new Map(pairs);
  return a.map((t, i) => pick(t, fromA.has(i) ? b[fromA.get(i)!] : undefined, false));
}

function assertsExistence(key: FactKey, value: unknown): boolean {
  if (key === "transactions") return (value as Transaction[]).length > 0;
  if (key === "total_loss") return (value as Money).amount > 0;
  if (key === "reported_to_police") return (value as ReportedEvent).value === "yes";
  if (key === "bank_reply") return (value as BankReply).status === "final_reply";
  return false;
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value as Record<string, unknown>).sort()
      .map((k) => `${JSON.stringify(k)}:${stableStringify((value as Record<string, unknown>)[k])}`).join(",")}}`;
  }
  return JSON.stringify(value ?? null);
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// The hash covers the competing values only, not where they came from, so a resolution survives a re-run that
// finds the same values (design 2.3).
export async function valuesHash(values: readonly FindingValue[]): Promise<string> {
  return sha256Hex(values.map((v) => stableStringify(v.value)).sort().join("\n"));
}

// A source that names several amounts lost (S$4,250 from savings, S$780 on the card) is stating one total in parts.
// Kept apart, the parts were offered beside the total and ticking all three counted the loss twice (walkthrough,
// 9 Nov), so each source's amounts become one total with its portions before comparing.
function oneLossPerSource(candidates: readonly FactCandidate[]): FactCandidate[] {
  const bySource = new Map<string, FactCandidate[]>();
  const single: FactCandidate[] = [];
  for (const c of candidates) {
    const sourceKey = c.sourceRef.sourceKey;
    if (typeof sourceKey !== "string") single.push(c);
    else bySource.set(sourceKey, [...(bySource.get(sourceKey) ?? []), c]);
  }
  const combined = [...bySource.values()].map((group) => {
    if (group.length === 1 || group.some((c) => (c.value as Money).currency !== (group[0].value as Money).currency)) return group;
    const value = combineChoices("total_loss", group.map((c) => c.value));
    const quotes = group.flatMap((c) => (Array.isArray(c.sourceRef.quotes) ? c.sourceRef.quotes : []));
    return [{ ...group[0], value, sourceRef: { ...group[0].sourceRef, quotes } } as FactCandidate];
  });
  return [...single, ...combined.flat()];
}

function reconcileKey(key: FactKey, input: readonly FactCandidate[]): { findingType: FindingType; values: FindingValue[] } {
  const candidates = key === "total_loss" ? oneLossPerSource(input) : input;
  const definite = candidates.filter((c) => !isUnsure(key, c.value));
  const usable = definite.length ? definite : candidates;
  if (!usable.length) return { findingType: "missing", values: [] };

  const groups: FindingValue[] = [];
  for (const candidate of usable) {
    const sources = (candidate as TogetherCandidate).sources ?? [{ sourceType: candidate.sourceType, sourceRef: candidate.sourceRef }];
    const group = groups.find((g) => equivalent(key, g.value, candidate.value));
    if (group) {
      group.value = key === "transactions"
        ? mergeTransactions(group.value as Transaction[], fromStatement(group.sources), candidate.value as Transaction[], fromStatement(sources))
        : merge(key, group.value, candidate.value);
      group.sources.push(...sources);
    } else {
      groups.push({ value: candidate.value, sources: [...sources] });
    }
  }

  if (groups.length > 1) return { findingType: "conflict", values: groups };

  const only = groups[0];
  if (
    DOCUMENT_EXPECTED.has(key) &&
    assertsExistence(key, only.value) &&
    !only.sources.some((s) => s.sourceType === "document")
  ) {
    return { findingType: "unsupported", values: groups };
  }
  return { findingType: "agreed", values: groups };
}

// Each source's list of payments is compared as a whole (one-to-one matching), so a statement that lists a payment
// the user did not mention, or the reverse, becomes a conflict for the user to settle. The same payment named by
// two of the user's own sources (story and an answer) is one value, not two.
function reconcileTransactions(candidates: readonly FactCandidate[]): { findingType: FindingType; values: FindingValue[] } {
  return reconcileKey("transactions", statementsTogether(candidates));
}

type TogetherCandidate = FactCandidate & { sources?: FindingValue["sources"] };

const STATEMENT_TYPES: ReadonlySet<string> = new Set(["bank_statement", "card_statement"]);

// Two statements are two parts of one list, not two answers (Elena, 29 Nov 2026). A row that two of them carry is one
// payment (13.2 L-1): the same only where date, amount, card digits and the whole description with its references are
// (13.6 C-13). Each statement keeps its own rows, so what each document shows is still known.
function statementsTogether(candidates: readonly FactCandidate[]): FactCandidate[] {
  const isStatement = (c: FactCandidate) => c.sourceType === "document" && STATEMENT_TYPES.has(String(c.sourceRef.documentType));
  const byDocument = new Map<unknown, FactCandidate[]>();
  for (const c of candidates.filter(isStatement)) byDocument.set(c.sourceRef.documentId, [...(byDocument.get(c.sourceRef.documentId) ?? []), c]);
  if (byDocument.size < 2) return [...candidates];

  const together: Transaction[] = [];
  const counted = new Map<string, number>();
  const sources = [...byDocument.values()].map((group) => {
    const payments = group.flatMap((c) => c.value as Transaction[]);
    const here = new Map<string, number>();
    for (const t of payments) {
      const row = JSON.stringify([t.date, t.amount.amount, t.amount.currency, t.row ?? t.payee, t.last4]);
      const nth = (here.get(row) ?? 0) + 1;
      here.set(row, nth);
      if (nth <= (counted.get(row) ?? 0)) continue;
      counted.set(row, nth);
      together.push(t);
    }
    const quotes = group.flatMap((c) => (Array.isArray(c.sourceRef.quotes) ? c.sourceRef.quotes : []));
    return { sourceType: "document" as const, sourceRef: { ...group[0].sourceRef, quotes, payments } };
  });
  const first = candidates.findIndex(isStatement);
  const combined = { factKey: "transactions", value: together, sourceType: "document", sourceRef: sources[0].sourceRef, sources } as TogetherCandidate;
  return candidates.flatMap((c, i) => (i === first ? [combined] : isStatement(c) ? [] : [c]));
}

// Dependency rules (Elena, 2026-11-05): a reply from the bank means the bank was told, and a final reply needs a
// report or written complaint. Each reply candidate therefore implies "reported to the bank: yes" from the same
// source, so a "No" elsewhere becomes an ordinary conflict for the user to settle.
const REPLY_STATUSES: ReadonlySet<string> = new Set(["acknowledged", "interim", "answered", "final_reply"]);

// A reference given with "told the bank" or "police report" becomes a candidate for its own fact, from the same
// source (finding A2).
const REFERENCE_FACTS: ReadonlyArray<[FactKey, FactKey]> = [
  ["reported_to_bank", "bank_case_reference"],
  ["reported_to_police", "police_report_number"],
];

export function withImpliedCandidates(candidates: readonly FactCandidate[]): FactCandidate[] {
  const implied: FactCandidate[] = candidates
    .filter((c) => c.factKey === "bank_reply" && REPLY_STATUSES.has((c.value as BankReply).status))
    .map((c) => ({
      factKey: "reported_to_bank",
      value: { value: "yes", date: null, reference: null, channel: null },
      sourceType: c.sourceType,
      // The reply's words are not shown as if they spoke of the report (Elena, 29 Nov 2026).
      sourceRef: { ...c.sourceRef, quotes: [], impliedBy: "bank_reply" },
    }));
  const references: FactCandidate[] = [];
  for (const [eventKey, referenceKey] of REFERENCE_FACTS) {
    for (const c of candidates.filter((c) => c.factKey === eventKey)) {
      const event = c.value as ReportedEvent;
      // A case or report number has digits; "morning" typed in the reference box is not one (walkthrough, 9 Nov).
      if (event.value === "yes" && event.reference?.trim() && /\d/.test(event.reference)) {
        references.push({ factKey: referenceKey, value: event.reference.trim(), sourceType: c.sourceType, sourceRef: { ...c.sourceRef, impliedBy: eventKey } } as FactCandidate);
      }
    }
  }
  return [...candidates, ...implied, ...references];
}

// A document value the extraction marked as context (wrong kind of document for the fact, or low confidence) is
// kept for the record but never compared (finding A7).
export function isContext(candidate: FactCandidate): boolean {
  return candidate.sourceRef.context === true;
}

// A payment is read only from a bank or card statement (Elena, 30 Nov 2026; 12.44). Other documents repeat those rows:
// their payments are kept with the reading and never compared. Their other facts count as before.
export function notAStatementsPayment(factKey: string, sourceRef: Record<string, unknown> | null | undefined): boolean {
  const kind = sourceRef?.documentType;
  return factKey === "transactions" && typeof kind === "string" && !STATEMENT_TYPES.has(kind);
}

// The value of a multi-select answer: several chosen value boxes combined into one (finding A1).
export function combineChoices(key: FactKey, values: readonly unknown[]): unknown {
  if (!values.length) return null;
  if (key === "transactions") return values.flatMap((v) => v as Transaction[]);
  if (key === "total_loss") {
    // A total ticked together with its own parts counts once: the parts are kept as its portions.
    if (values.length >= 3) {
      const losses = values as TotalLoss[];
      const whole = losses.findIndex((v, i) => {
        const others = losses.filter((_, j) => j !== i);
        return !v.portions?.length && others.every((o) => o.currency === v.currency) &&
          Math.abs(others.reduce((s, o) => s + o.amount, 0) - v.amount) <= MONEY_TOLERANCE;
      });
      if (whole >= 0) return combineChoices(key, values.filter((_, i) => i !== whole));
    }
    const portions = values.flatMap((v) => {
      const loss = v as TotalLoss;
      return loss.portions?.length ? loss.portions : [{ account: loss.account ?? null, amount: { amount: loss.amount, currency: loss.currency, amountSgd: loss.amountSgd } }];
    });
    const currency = portions[0].amount.currency;
    const amount = Math.round(portions.reduce((s, p) => s + p.amount.amount, 0) * 100) / 100;
    return { amount, currency, amountSgd: currency === "SGD" ? amount : null, account: null, portions };
  }
  return values.slice(1).reduce((acc, v) => merge(key, acc, v), values[0]);
}

export async function reconcile(input: readonly FactCandidate[]): Promise<ReconciledFinding[]> {
  const candidates = withImpliedCandidates(input.filter((c) => !isContext(c) && !notAStatementsPayment(c.factKey, c.sourceRef)));
  const findings: ReconciledFinding[] = [];
  for (const key of RECONCILED_FACT_KEYS) {
    const forKey = candidates.filter((c) => c.factKey === key);
    const { findingType, values } = key === "transactions" ? reconcileTransactions(forKey) : reconcileKey(key, forKey);
    findings.push({ factKey: key, findingType, values, valuesHash: await valuesHash(values) });
  }
  // Answer-only facts are not compared at launch (design 2.2a): the latest answer wins, otherwise the first source.
  for (const key of ANSWER_ONLY_FACT_KEYS) {
    const forKey = candidates.filter((c) => c.factKey === key);
    const chosen = forKey.find((c) => c.sourceType === "answer") ?? forKey[0];
    const values: FindingValue[] = chosen ? [{ value: chosen.value, sources: [{ sourceType: chosen.sourceType, sourceRef: chosen.sourceRef }] }] : [];
    findings.push({ factKey: key, findingType: chosen ? "agreed" : "missing", values, valuesHash: await valuesHash(values) });
  }
  findings.push(...(await reconcileUpdateFacts(candidates)));
  return findings;
}

function isTechnicalRecordSource(candidate: FactCandidate): boolean {
  return candidate.sourceType === "document" &&
    (TECHNICAL_RECORD_DOCUMENT_TYPES as readonly unknown[]).includes(candidate.sourceRef.documentType);
}

/** Whether a candidate may state this fact at all (brief 3b): some facts only a document, the record lists only a technical record. */
export function canStateUpdateFact(candidate: FactCandidate): boolean {
  // U-12: a file of alert screenshots states events too, never how a card payment was approved.
  if (candidate.factKey === "access_events" && candidate.sourceType === "document" && candidate.sourceRef.documentType === "payment_alerts") return true;
  if (TECHNICAL_RECORD_FACT_KEYS.has(candidate.factKey)) return isTechnicalRecordSource(candidate);
  if (DOCUMENT_ONLY_FACT_KEYS.has(candidate.factKey)) return candidate.sourceType === "document";
  return true;
}

// The FIDReC update's facts get a finding only when a source states them: no "missing" finding asks for a record the
// complainant may not have. The device list becomes its own finding, which the complainant answers on the confirm
// screen ("Is this one of your devices?"); its values are the devices, so a new device in a later record reopens it.
async function reconcileUpdateFacts(candidates: readonly FactCandidate[]): Promise<ReconciledFinding[]> {
  const findings: ReconciledFinding[] = [];
  const stated = (key: FactKey) => candidates.filter((c) => c.factKey === key && canStateUpdateFact(c));
  for (const key of UPDATE_RECONCILED_FACT_KEYS) {
    const forKey = stated(key);
    if (!forKey.length) continue;
    const { findingType, values } = reconcileKey(key, forKey);
    findings.push({ factKey: key, findingType, values, valuesHash: await valuesHash(values) });
  }
  const access = stated("access_events");
  const card = stated("card_auth_events");
  const devices = devicesInRecords(
    access.flatMap((c) => c.value as AccessEvent[]),
    card.flatMap((c) => c.value as CardAuthEvent[]),
  );
  if (devices.length) {
    const values: FindingValue[] = [{
      value: devices,
      sources: [...access, ...card].map((c) => ({ sourceType: c.sourceType, sourceRef: c.sourceRef })),
    }];
    findings.push({ factKey: "device_recognition", findingType: "missing", values, valuesHash: await valuesHash(values) });
  }
  return findings;
}

export interface StoredFinding {
  factKey: FactKey;
  valuesHash: string;
  status: "open" | "resolved" | "not_sure" | "acknowledged";
  resolution: unknown;
}

// A resolution carries over to a new run only when the values it chose between are unchanged; otherwise the
// finding reopens (design 2.3). Agreed findings need no action and are never "open"; a correction the person made
// to one (walkthrough 7 Nov) carries over on the same terms.
export function carryOverStatus(next: ReconciledFinding, previous: readonly StoredFinding[]) {
  const prior = previous.find((p) => p.factKey === next.factKey);
  const sameValues = Boolean(prior && prior.status !== "open" && prior.valuesHash === next.valuesHash);
  if (next.findingType === "agreed") {
    const corrected = sameValues && (prior!.resolution as { kind?: string } | null)?.kind !== "agreed";
    if (corrected) return { status: prior!.status, resolution: prior!.resolution, reopened: false };
    return { status: "resolved" as const, resolution: { kind: "agreed" }, reopened: false };
  }
  if (prior && sameValues) {
    return { status: prior.status, resolution: prior.resolution, reopened: false };
  }
  return { status: "open" as const, resolution: null, reopened: Boolean(prior && prior.status !== "open") };
}
