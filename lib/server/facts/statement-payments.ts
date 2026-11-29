// A statement holds ordinary spending as well as the payments in dispute (requirements 12.3, Elena, 29 Nov 2026). The
// payments the reading ties to the scam are the disputed ones. The rest are never hidden: the person ticks any that
// belong, and a ticked payment counts as shown by that statement.

import { formatDate, formatMoney, type FactCandidate, type Transaction } from "@/lib/facts"

/** The answer that holds the ids of the ticked payments, as a JSON list. */
export const DISPUTED_PAYMENTS_KEY = "disputed_statement_payments"

const STATEMENTS = new Set(["bank_statement", "card_statement"])

type Ref = Record<string, unknown>

const isRest = (factKey: string, ref: Ref) => factKey === "transactions" && ref.context === true && STATEMENTS.has(String(ref.documentType))

/** One id per payment, stable while the document's reading is: two alike are told apart by their order. */
function withIds(sourceKey: unknown, list: readonly Transaction[]) {
  const seen = new Map<string, number>()
  return list.map((payment) => {
    const base = [sourceKey, payment.date, payment.amount.amount, payment.amount.currency, payment.payee].join("|")
    const nth = seen.get(base) ?? 0
    seen.set(base, nth + 1)
    return { id: `${base}|${nth}`, payment }
  })
}

export function tickedPayments(value: unknown): string[] {
  try {
    const ids: unknown = JSON.parse(String(value ?? "[]"))
    return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === "string") : []
  } catch {
    return []
  }
}

/** The candidates as they are compared: ticked payments move to the same document's disputed list. */
export function withTickedPayments(candidates: readonly FactCandidate[], ticked: readonly string[]): FactCandidate[] {
  if (!ticked.length) return [...candidates]
  const chosen = new Set(ticked)
  const moved = new Map<unknown, { ref: Ref; sourceType: FactCandidate["sourceType"]; payments: Transaction[] }>()
  const kept = candidates.flatMap((candidate) => {
    if (!isRest(candidate.factKey, candidate.sourceRef)) return [candidate]
    const rows = withIds(candidate.sourceRef.sourceKey, candidate.value as Transaction[])
    const picked = rows.filter((r) => chosen.has(r.id)).map((r) => r.payment)
    if (!picked.length) return [candidate]
    moved.set(candidate.sourceRef.sourceKey, { ref: candidate.sourceRef, sourceType: candidate.sourceType, payments: picked })
    const rest = rows.filter((r) => !chosen.has(r.id)).map((r) => r.payment)
    return rest.length ? [{ ...candidate, value: rest } as FactCandidate] : []
  })
  // Joined to the list already disputed from that document, so one document never disagrees with itself.
  const joined = kept.map((candidate) => {
    const add = candidate.factKey === "transactions" && candidate.sourceRef.context !== true ? moved.get(candidate.sourceRef.sourceKey) : undefined
    if (!add) return candidate
    moved.delete(candidate.sourceRef.sourceKey)
    return { ...candidate, value: [...(candidate.value as Transaction[]), ...add.payments] } as FactCandidate
  })
  return [
    ...joined,
    ...[...moved.values()].map((add) => ({
      factKey: "transactions",
      value: add.payments,
      sourceType: add.sourceType,
      sourceRef: { ...add.ref, context: false },
    }) as FactCandidate),
  ]
}

export interface OtherPayment {
  id: string
  document: string
  date: string
  amount: string
  payee: string
  ticked: boolean
}

/** Every payment the reading did not tie to the scam, ticked or not, from the stored candidates of a run. */
export function otherPayments(
  candidates: ReadonlyArray<{ fact_key: string; value: unknown; source_ref: unknown }>,
  ticked: readonly string[],
): OtherPayment[] {
  const chosen = new Set(ticked)
  return candidates.flatMap((candidate) => {
    const ref = (candidate.source_ref ?? {}) as Ref
    if (!isRest(candidate.fact_key, ref)) return []
    return withIds(ref.sourceKey, candidate.value as Transaction[]).map(({ id, payment }) => ({
      id,
      document: String(ref.documentName ?? ""),
      date: formatDate(payment.date) ?? "Not known",
      amount: formatMoney(payment.amount),
      payee: payment.payee ?? "Not known",
      ticked: chosen.has(id),
    }))
  })
}
