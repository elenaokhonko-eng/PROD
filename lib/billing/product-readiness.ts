import type { SupabaseClient } from "@supabase/supabase-js"
import { bankPackEnabled, paidStagesEnabled } from "@/lib/billing/paid-stages"
import { safeErrorText } from "@/lib/server/safe-error"

// Whether a case may buy a pack (Elena, 13 Nov 2026; docs/release/stage2-plan.md §3a). The packs are sold on their
// own, and both need only a story (or a case opened for the pack): since CR-2 (27 Nov 2026) the FIDReC pack is sold
// upfront, and its timeline is checked after payment (lib/journey/fidrec-timeline.ts). The database decides
// (get_case_product_readiness_v1, also enforced inside reserve_checkout_purchase_v1). The capabilities API (buy
// buttons) and checkout share this check. The on/off switches (PAID_STAGES_ENABLED, BANK_PACK_ENABLED) are applied
// separately, so with paid stages off a case still reads as ready and shows "coming shortly", not a blocked screen.

export type ReadinessProductKey = "self_serve_report" | "fidrec_tier2_pack"

export type ProductReadinessReason =
  | "story_missing"
  | "product_not_available"
  | "already_purchased"
  | "fidrec_too_early"
  | "fidrec_window_expired"
  | "complaint_not_raised"

export const PRODUCT_READINESS_REASONS: readonly ProductReadinessReason[] = [
  "story_missing",
  "product_not_available",
  "already_purchased",
  "fidrec_too_early",
  "fidrec_window_expired",
  "complaint_not_raised",
]

export interface ProductReadiness {
  ready: boolean
  reason: ProductReadinessReason | null
  /** fidrec_too_early only: the first day the FIDReC pack can be bought (YYYY-MM-DD, Singapore). */
  opensOn?: string
}

export function productSwitchedOn(product: ReadinessProductKey): boolean {
  return product === "self_serve_report" ? bankPackEnabled() : paidStagesEnabled()
}

/** Reads the RPC's answer; anything unexpected is treated as not ready. */
export function parseProductReadiness(value: unknown): ProductReadiness {
  const row = (value ?? {}) as { ready?: unknown; reason?: unknown; opens_on?: unknown }
  if (row.ready === true) return { ready: true, reason: null }
  const reason = PRODUCT_READINESS_REASONS.includes(row.reason as ProductReadinessReason)
    ? (row.reason as ProductReadinessReason)
    : "product_not_available"
  return typeof row.opens_on === "string" && /^\d{4}-\d{2}-\d{2}$/.test(row.opens_on)
    ? { ready: false, reason, opensOn: row.opens_on }
    : { ready: false, reason }
}

// Needs a service-role client (the RPC is not granted to signed-in users). Throws on a query error, so callers fail
// closed.
export async function loadProductReadiness(
  service: SupabaseClient,
  caseId: string,
  product: ReadinessProductKey,
): Promise<ProductReadiness> {
  // One second attempt when the read fails, a failed connection included (12.72). The read only reads: a second one
  // is safe in every caller (pack step, pack page, capabilities, checkout).
  for (let attempt = 1; ; attempt++) {
    const { data, error, status } = await service.rpc("get_case_product_readiness_v1", {
      p_case_id: caseId,
      p_checkout_product_key: product,
    })
    if (!error) return parseProductReadiness(data)
    console.error(
      `[product-readiness] read failed (${readFailureKind(error, status)}, attempt ${attempt} of ${READ_ATTEMPTS}) case=${caseId} product=${product}: ${safeErrorText(error)}`,
    )
    if (attempt >= READ_ATTEMPTS) throw new Error("Failed to load product readiness")
  }
}

const READ_ATTEMPTS = 2

/**
 * Whether the case already owns the pack, for the pack step (POST /api/cases/pack-first). null when the read failed:
 * the failure is already logged, and the route answers with its own JSON error instead of an empty 500 (12.72).
 */
export async function packAlreadyOwned(
  service: SupabaseClient,
  caseId: string,
  product: ReadinessProductKey,
): Promise<boolean | null> {
  try {
    return (await loadProductReadiness(service, caseId, product)).reason === "already_purchased"
  } catch {
    return null
  }
}

/**
 * Gate run 47874868074 (12.72): a read that never reached the database looked the same as one the database refused.
 * supabase-js reports a failed fetch with status 0 and the fetch error's own code (usually none, sometimes a system
 * code such as ECONNRESET); a database or PostgREST refusal carries a SQLSTATE or PGRST code.
 */
export function readFailureKind(error: { code?: unknown }, status: number): "connection" | "database" {
  const code = typeof error.code === "string" ? error.code : ""
  return status !== 0 && /^(PGRST\d+|[0-9A-Z]{5})$/.test(code) ? "database" : "connection"
}
