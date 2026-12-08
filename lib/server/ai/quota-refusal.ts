// L-27 (Elena, 7 Dec 2026): the AI provider refuses every call while its spending limit or quota is reached (6 Dec:
// HTTP 429 organization_spend_limit_exceeded). That is told apart from an ordinary rate limit, where trying again in
// a moment helps. No database access and no AI call here.

/** The AI service will not answer until its limit is raised: the person is asked to try later. */
export class ModelServiceUnavailable extends Error {}

const QUOTA = /quota|spend(?:ing)?[ _]limit|billing/i

export function refusedForQuota(error: unknown): boolean {
  if (!error || typeof error !== "object") return false
  const { status, code, message } = error as { status?: unknown; code?: unknown; message?: unknown }
  if (status !== 429) return false
  return (typeof code === "string" && QUOTA.test(code)) || (typeof message === "string" && QUOTA.test(message))
}
