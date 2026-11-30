// From stored findings to the confirmed facts a stage is generated from (design 4.2). Nothing is frozen while a
// finding the stage depends on is open; the server enforces this before any report is generated.

import { CONFIRMED_DIFFERENCE, type LossDifference, UNSURE_DIFFERENCE } from "./difference.ts";
import { CONFIRMED_DATES, type DateCheck, dateChecks } from "./dates.ts";
import { type FactKey, type Money, requiredFactsFor, type ScamType, type Stage, type Transaction } from "./keys.ts";
import { combineChoices, type FindingType, type FindingValue } from "./reconcile.ts";

export type FindingStatus = "open" | "resolved" | "not_sure" | "acknowledged";

export type Resolution =
  | { kind: "agreed" }
  | { kind: "choice"; index: number; note?: string }
  | { kind: "choices"; indices: number[]; note?: string }
  | { kind: "value"; value: unknown; note?: string }
  | { kind: "not_sure"; note?: string }
  | { kind: "not_known"; note?: string }
  | { kind: "acknowledged"; note?: string };

export interface CurrentFinding {
  id: string;
  factKey: FactKey;
  findingType: FindingType;
  values: FindingValue[];
  status: FindingStatus;
  resolution: Resolution | null;
}

// How a fact may be written in a report (design 4.3).
export type FactLabel = "confirmed" | "not_sure" | "claimant_only" | "not_known";

export interface SnapshotFact {
  value: unknown;
  label: FactLabel;
}

export type SnapshotBlock =
  | { reason: "open_finding"; factKey: FactKey; findingId: string }
  | { reason: "total_differs_from_transactions"; factKey: "total_loss"; total: number; sum: number }
  | { reason: "inconsistent_facts"; factKey: FactKey; relatedFactKey: FactKey }
  | { reason: "too_many_payments"; factKey: "transactions"; fromDocuments: boolean }
  | { reason: "payments_not_chosen"; factKey: "transactions" }
  | { reason: "dates_to_check"; factKey: FactKey };

// Requirements 9.3: up to this many go through every step; above it the person is told and nothing is cut.
export const MAX_PAYMENTS = 180;

export interface SnapshotResult {
  facts: Partial<Record<FactKey, SnapshotFact>>;
  blocks: SnapshotBlock[];
  /** The amount lost against the payments disputed, where they differ, ticked or not. */
  difference: LossDifference | null;
  /** Both figures are there, but a payment is in another currency, so they were not compared. */
  notCompared: boolean;
  /** Dates that may not fit together, ticked or not (12.24). */
  dates: Array<DateCheck & { confirmed: boolean }>;
}

function effective(finding: CurrentFinding): SnapshotFact | null {
  const first = finding.values[0]?.value;
  const resolution = finding.resolution;
  // An agreed fact counts as confirmed unless the person corrected it.
  if (finding.findingType === "agreed" && (!resolution || resolution.kind === "agreed")) return { value: first, label: "confirmed" };
  if (finding.status === "open" || !resolution) return null;
  switch (resolution.kind) {
    case "choice":
      return { value: finding.values[resolution.index]?.value ?? null, label: "confirmed" };
    case "choices":
      return { value: combineChoices(finding.factKey, resolution.indices.map((i) => finding.values[i]?.value).filter((v) => v != null)), label: "confirmed" };
    case "value":
      return { value: resolution.value, label: "confirmed" };
    case "not_sure":
      return { value: null, label: "not_sure" };
    case "not_known":
      return { value: null, label: "not_known" };
    case "acknowledged":
      return { value: first, label: "claimant_only" };
    default:
      return null;
  }
}

/**
 * Facts whose chosen value comes from a document (an uploaded file), not only the story or answers. "Confirmed"
 * includes values agreed from the story alone, so the output check asks this instead (corpus, 8 Nov).
 */
export function documentedFacts(
  findings: ReadonlyArray<{ fact_key: string; finding_type: string; values: unknown; resolution: unknown }>,
): FactKey[] {
  type Stored = { sources?: Array<{ sourceType?: string }> };
  const fromDocument = (v: Stored | undefined) => Boolean(v?.sources?.some((s) => s.sourceType === "document"));
  return findings
    .filter((f) => {
      const values = (f.values ?? []) as Stored[];
      const r = f.resolution as Resolution | null;
      if (f.finding_type === "agreed" && (!r || r.kind === "agreed")) return values.some(fromDocument);
      if (r?.kind === "choice") return fromDocument(values[r.index]);
      if (r?.kind === "choices") return r.indices.some((i) => fromDocument(values[i]));
      return false;
    })
    .map((f) => f.fact_key as FactKey);
}

// Conflicts and unsupported claims block every stage; a missing fact blocks only the stages that require it.
export function relevantFindings(findings: readonly CurrentFinding[], stage: Stage): CurrentFinding[] {
  const scam = findings.find((f) => f.factKey === "scam_type");
  const scamValue = scam ? (effective(scam)?.value as ScamType[] | null) ?? null : null;
  const required = new Set(requiredFactsFor(stage, scamValue));
  return findings.filter((f) => f.findingType !== "missing" || required.has(f.factKey));
}

export function buildSnapshot(
  findings: readonly CurrentFinding[],
  stage: Stage,
  /** The two figures the person ticked as both correct (12.11). Figures that have changed since do not match. */
  ticked?: { total: number; sum: number } | null,
  // The date pairs the person ticked, today in Singapore, and where no payment is listed as disputed, whether the person
  // has yet to choose among a statement's payments or chose "I'm not sure" (Elena, 30 Nov 2026).
  options: { tickedDates?: readonly string[] | null; today?: string; payments?: "unanswered" | "unsure" | null } = {},
): SnapshotResult {
  const facts: SnapshotResult["facts"] = {};
  const blocks: SnapshotBlock[] = [];

  for (const finding of relevantFindings(findings, stage)) {
    const fact = effective(finding);
    if (fact) facts[finding.factKey] = fact;
    else if (finding.findingType !== "missing" || finding.status === "open") {
      blocks.push({ reason: "open_finding", factKey: finding.factKey, findingId: finding.id });
    }
  }

  if (options.payments === "unanswered") blocks.push({ reason: "payments_not_chosen", factKey: "transactions" });
  if (options.payments === "unsure" && !facts.transactions) facts.transactions = { value: null, label: "not_sure" };

  // The amount lost is compared with the payments disputed, also where the person keeps either as their own account with
  // no document. A difference stands once the person ticks both figures as correct (12.11, Elena, 29 Nov 2026). A figure
  // they are not sure of, or do not know, is not compared.
  const stated = (fact: SnapshotFact | undefined) => fact && (fact.label === "confirmed" || fact.label === "claimant_only") ? fact.value : null;
  let difference: LossDifference | null = null;
  const total = stated(facts.total_loss) as Money | null;
  const transactions = stated(facts.transactions) as Transaction[] | null;
  const notCompared = Boolean(total && transactions?.some((t) => t.amount.currency !== total.currency));
  if (total && transactions?.length) {
    const same = transactions.filter((t) => t.amount.currency === total.currency);
    if (same.length === transactions.length) {
      const sum = Math.round(same.reduce((s, t) => s + t.amount.amount, 0) * 100) / 100;
      if (Math.abs(sum - total.amount) > 1) {
        difference = { total: total.amount, sum, difference: Math.round(Math.abs(total.amount - sum) * 100) / 100, currency: total.currency };
        if (ticked?.total === total.amount && ticked.sum === sum) {
          (facts as Record<string, SnapshotFact>)[CONFIRMED_DIFFERENCE] = { value: difference, label: "confirmed" };
        } else {
          blocks.push({ reason: "total_differs_from_transactions", factKey: "total_loss", total: total.amount, sum });
        }
      }
    }
  }

  // One of the two marked "I'm not sure": nothing to tick, but where they differ the packs state both (12.4, 12.11).
  const marked = (["total_loss", "transactions"] as const).filter((key) => facts[key]?.label === "not_sure");
  if (marked.length) {
    // The figure that was marked is the one the sources gave; where they gave several, there is none to state.
    const figure = (key: "total_loss" | "transactions") => {
      if (!marked.includes(key)) return stated(facts[key]);
      const values = findings.find((f) => f.factKey === key)?.values ?? [];
      return values.length === 1 ? values[0].value : null;
    };
    const lost = figure("total_loss") as Money | null;
    const list = figure("transactions") as Transaction[] | null;
    if (lost && list?.length && list.every((t) => t.amount.currency === lost.currency)) {
      const sum = Math.round(list.reduce((s, t) => s + t.amount.amount, 0) * 100) / 100;
      if (Math.abs(sum - lost.amount) > 1) {
        (facts as Record<string, SnapshotFact>)[UNSURE_DIFFERENCE] = {
          value: { total: lost.amount, sum, currency: lost.currency, unsure: marked },
          label: "not_sure",
        };
      }
    }
  }

  // Dependency rule: a reply from the bank (kept as fact or as the user's own account) needs "reported to the bank:
  // yes". Resolutions can still combine "No" with a reply, so the snapshot refuses that combination.
  const reply = facts.bank_reply && facts.bank_reply.label !== "not_sure" && facts.bank_reply.label !== "not_known"
    ? (facts.bank_reply.value as { status?: string } | null)
    : null;
  const reported = facts.reported_to_bank?.value as { value?: string } | null | undefined;
  if (reply?.status && reply.status !== "none" && reply.status !== "not_final" && reported?.value !== "yes") {
    blocks.push({ reason: "inconsistent_facts", factKey: "reported_to_bank", relatedFactKey: "bank_reply" });
  }

  const paid = facts.transactions?.value as Transaction[] | null | undefined;
  if (paid && paid.length > MAX_PAYMENTS) {
    const stated = findings.find((f) => f.factKey === "transactions")?.values ?? [];
    const fromDocuments = stated.some((v) => v.sources.some((s) => s.sourceType === "document"));
    blocks.push({ reason: "too_many_payments", factKey: "transactions", fromDocuments });
  }

  const today = options.today ?? new Date(Date.now() + 8 * 60 * 60_000).toISOString().slice(0, 10);
  const dates = dateChecks(facts, today).map((check) => ({ ...check, confirmed: check.confirmable && Boolean(options.tickedDates?.includes(check.key)) }));
  for (const check of dates.filter((c) => !c.confirmed)) blocks.push({ reason: "dates_to_check", factKey: check.factKeys[0] });
  const confirmedDates = dates.filter((c) => c.confirmed).map((c) => c.key);
  if (confirmedDates.length) (facts as Record<string, SnapshotFact>)[CONFIRMED_DATES] = { value: confirmedDates, label: "confirmed" };

  return { facts, blocks, difference, notCompared, dates };
}

export function openCount(findings: readonly CurrentFinding[], stage: Stage): number {
  return relevantFindings(findings, stage).filter((f) => f.findingType !== "agreed" && f.status === "open").length;
}
