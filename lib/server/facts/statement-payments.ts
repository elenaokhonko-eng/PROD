// A statement holds ordinary spending as well as the payments in dispute (requirements 12.3, Elena, 29 Nov 2026). The
// payments the reading ties to the scam are the disputed ones. The rest are never hidden: the person ticks any that
// belong, and a ticked payment counts as shown by that statement.

import { describedAs, formatDate, formatMoney, notAStatementsPayment, type FactCandidate, type Transaction } from "@/lib/facts"
import { paymentMethod, type RowPayment } from "../../../supabase/functions/_shared/statement-rows"
import { paymentRows } from "./document-parts"

/** The answer that holds the ids of the ticked payments, as a JSON list. */
export const DISPUTED_PAYMENTS_KEY = "disputed_statement_payments"

const STATEMENTS = new Set(["bank_statement", "card_statement"])

type Ref = Record<string, unknown>

const isRest = (factKey: string, ref: Ref) => factKey === "transactions" && ref.context === true && STATEMENTS.has(String(ref.documentType))

/** In place of an id: the person is not sure which payments are part of the dispute (Elena, 30 Nov 2026). */
export const UNSURE_PAYMENTS = "unsure"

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

/** Whether any payment is listed as disputed before the person ticks one (from the story, an answer or a document). */
export const paymentsPreListed = (candidates: ReadonlyArray<{ fact_key: string; value: unknown; source_ref: unknown }>) =>
  candidates.some((c) => c.fact_key === "transactions" && (c.source_ref as Ref | null)?.context !== true &&
    !notAStatementsPayment(c.fact_key, c.source_ref as Ref | null) && Array.isArray(c.value) && c.value.length > 0)

/**
 * Where no payment is listed as disputed and a statement's payments are offered, the person ticks one or says they are
 * not sure before going on. Saying so on the payments card itself counts. null: nothing to wait for.
 */
export function paymentChoice(
  candidates: ReadonlyArray<{ fact_key: string; value: unknown; source_ref: unknown; source_type: string }>,
  ticked: readonly string[],
  findings: ReadonlyArray<{ factKey: string; status: string; resolution: { kind: string } | null }>,
): "unanswered" | "unsure" | null {
  const offered = otherPayments(candidates.filter((c) => c.source_type === "document"), ticked)
  if (!offered.length || paymentsPreListed(candidates) || offered.some((p) => p.ticked)) return null
  const card = findings.find((f) => f.factKey === "transactions")
  const saidOnCard = card && card.status !== "open" && (card.resolution?.kind === "not_sure" || card.resolution?.kind === "not_known")
  return ticked.includes(UNSURE_PAYMENTS) || saidOnCard ? "unsure" : "unanswered"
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

/** The lines that are not payment rows, with the first few rows left in so the kind of document can be named. */
export function textWithoutRows(text: string): string {
  let rows = 0
  return text.split("\n").filter((line) => !paymentRows(line) || ++rows <= 5).join("\n")
}

/** The rows ordinary code read, as one document's payments: none is chosen for the person (12.3). */
export function rowCandidate(source: { sourceType: FactCandidate["sourceType"]; sourceRef: Ref; text: string }, kind: string, rows: readonly RowPayment[]): FactCandidate {
  const wallet = /e-?wallet|grabpay|paylah/i.test(source.text.split("\n").slice(0, 5).join(" "))
  const statement = wallet ? "ewallet" : kind === "card_statement" ? "card" : "bank"
  const value: Transaction[] = rows.map((row) => ({
    date: row.date,
    amount: { amount: row.amount, currency: "SGD", amountSgd: row.amount },
    channel: null,
    ...describedAs(row.description),
    last4: null,
    instrument: paymentMethod(statement, row.description),
  }))
  return {
    factKey: "transactions",
    value,
    sourceType: source.sourceType,
    sourceRef: { ...source.sourceRef, quotes: [], documentType: kind, confidence: null, context: true, readByCode: true },
  } as FactCandidate
}

/** The answer that holds how each statement's payments were paid. */
export const METHOD_ANSWER_KEY = "statement_payment_methods"

export type MethodChoice = "bank" | "card" | "ewallet" | "other" | "unsure"
export type MethodAnswers = Record<string, { all?: MethodChoice | null; rows?: Record<string, MethodChoice> }>

const AS_METHOD: Record<MethodChoice, Pick<Transaction, "instrument" | "channel">> = {
  bank: { instrument: "account_transfer", channel: null },
  card: { instrument: "sg_card", channel: null },
  ewallet: { instrument: "ewallet", channel: null },
  other: { instrument: "other", channel: null },
  unsure: { instrument: null, channel: "Not sure" },
}

export function methodAnswers(value: unknown): MethodAnswers {
  try {
    const answers: unknown = JSON.parse(String(value ?? "{}"))
    return answers && typeof answers === "object" && !Array.isArray(answers) ? (answers as MethodAnswers) : {}
  } catch {
    return {}
  }
}

/** A statement's payments with no clear method take the answer for the whole statement; a single row's own answer wins. */
export function withMethods(candidates: readonly FactCandidate[], answers: MethodAnswers): FactCandidate[] {
  return candidates.map((candidate) => {
    const key = String((candidate.sourceRef as Ref).documentId ?? "")
    const answer = candidate.factKey === "transactions" ? answers[key] : undefined
    if (!answer) return candidate
    const value = withIds(candidate.sourceRef.sourceKey, candidate.value as Transaction[]).map(({ id, payment }) => {
      const choice = answer.rows?.[id] ?? (payment.instrument ? null : answer.all)
      return choice && AS_METHOD[choice] ? { ...payment, ...AS_METHOD[choice] } : payment
    })
    return { ...candidate, value } as FactCandidate
  })
}

export interface MethodQuestion {
  key: string
  document: string
  answer: MethodChoice | null
  rows: Array<{ id: string; date: string; amount: string; payee: string; own: MethodChoice | null }>
}

/** One question for each statement that has payments whose method is not clear. */
export function methodQuestions(
  candidates: ReadonlyArray<{ fact_key: string; value: unknown; source_ref: unknown }>,
  answers: MethodAnswers,
): MethodQuestion[] {
  const questions = new Map<string, MethodQuestion>()
  for (const candidate of candidates) {
    const ref = (candidate.source_ref ?? {}) as Ref
    if (candidate.fact_key !== "transactions" || !STATEMENTS.has(String(ref.documentType))) continue
    const key = String(ref.documentId ?? "")
    for (const { id, payment } of withIds(ref.sourceKey, candidate.value as Transaction[])) {
      if (payment.instrument && payment.instrument !== "other") continue
      const question = questions.get(key) ?? { key, document: String(ref.documentName ?? ""), answer: answers[key]?.all ?? null, rows: [] }
      question.rows.push({
        id,
        date: formatDate(payment.date) ?? "Not known",
        amount: formatMoney(payment.amount),
        payee: payment.payee ?? "Not known",
        own: answers[key]?.rows?.[id] ?? null,
      })
      questions.set(key, question)
    }
  }
  return [...questions.values()]
}
