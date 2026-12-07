// Dates the browser tests give the app. Singapore time. No Playwright imports, so a contract test can check them.

// The day the synthetic story says the payment was made (fresh-account.ts, syntheticNarrative).
export const SYNTHETIC_PAYMENT_DATE = '2026-10-03'

export const daysAgo = (days: number, now = Date.now()) => new Date(now + 8 * 3_600_000 - days * 86_400_000).toISOString().slice(0, 10)

const daysAfter = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10)

export type TimelineAnswer = (
  // complaintDaysAgo, null: not complained in writing yet. A count back from today suits only a test of the waiting time.
  | { complaintDaysAgo: number | null }
  // A fixed date: where the facts are confirmed, it must follow the payment, or the app asks to check the two dates.
  | { complaintDate: string }
) & {
  /** Null: no answer from the bank. "looking": it says it is still looking into it. */
  reply?: { daysAgo: number; final: boolean } | 'looking' | null
}

// The complaint is five days after the payment. The reply stays recent: FIDReC takes it for six months.
export const FINAL_REPLY_TEN_DAYS_AGO: TimelineAnswer = { complaintDate: daysAfter(SYNTHETIC_PAYMENT_DATE, 5), reply: { daysAgo: 10, final: true } }

export function timelineDates(answer: TimelineAnswer, now = Date.now()): { complaint: string | null; reply: string | null } {
  const complaint = 'complaintDate' in answer ? answer.complaintDate : answer.complaintDaysAgo === null ? null : daysAgo(answer.complaintDaysAgo, now)
  const reply = answer.reply && answer.reply !== 'looking' ? daysAgo(answer.reply.daysAgo, now) : null
  return { complaint, reply }
}
