import { NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import {
  buildCaseCapabilityBillingResponse,
  type CaseEntitlementCapabilityRow,
  type PackReadinessInput,
  type CasePurchaseCapabilityRow,
} from "@/lib/billing/case-capabilities"
import { loadProductReadiness } from "@/lib/billing/product-readiness"
import { bankPackEnabled, paidStagesState } from "@/lib/billing/paid-stages"
import { createUserClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { fidrecUpdateSectionsEnabled } from "../../../../../supabase/functions/_shared/facts/update/switch"

export const dynamic = "force-dynamic"

const STAGE_ONE_READINESS = { ready: true, reason: null } as const

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ caseId: string }> },
) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { caseId } = await params
  const supabase = await createUserClient()
  const { data: caseRow, error: caseError } = await supabase
    .from("cases")
    .select("id, user_id")
    .eq("id", caseId)
    .maybeSingle()

  if (caseError) {
    return NextResponse.json({ error: "Failed to load case capabilities" }, { status: 500 })
  }
  if (!caseRow) {
    return NextResponse.json({ error: "Case not found" }, { status: 404 })
  }

  const canPurchase = caseRow.user_id === user.supabaseUuid
  const [entitlementResult, purchasesResult] = await Promise.all([
    supabase
      .from("case_entitlements")
      .select("plan, features, purchased_at")
      .eq("case_id", caseId)
      .maybeSingle(),
    supabase
      .from("case_purchases")
      .select("id, product_code, payment_status, paid_at, created_at")
      .eq("case_id", caseId)
      .order("created_at", { ascending: false }),
  ])

  if (entitlementResult.error || purchasesResult.error) {
    return NextResponse.json({ error: "Failed to load case capabilities" }, { status: 500 })
  }

  // The case was read with the viewer's own client above, so the viewer can see it; readiness needs the service role.
  // With paid stages off nothing can be bought, so the buying rules aren't read (the buy buttons are off either way,
  // and a database without get_case_product_readiness_v1 still serves stage 1).
  const paidStages = paidStagesState()
  let readiness: PackReadinessInput = { report: STAGE_ONE_READINESS, fidrecPack: STAGE_ONE_READINESS }
  if (paidStages.enabled) {
    try {
      const service = createServiceClient()
      const [report, fidrecPack] = await Promise.all([
        loadProductReadiness(service, caseId, "self_serve_report"),
        loadProductReadiness(service, caseId, "fidrec_tier2_pack"),
      ])
      readiness = { report, fidrecPack }
    } catch {
      return NextResponse.json({ error: "Failed to load case capabilities" }, { status: 500 })
    }
  }

  return NextResponse.json(
    {
      // Which of the FIDReC update's screen questions to ask (U-4).
      updateSections: fidrecUpdateSectionsEnabled((name) => process.env[name]),
      ...buildCaseCapabilityBillingResponse({
      caseId,
      entitlement: entitlementResult.data as CaseEntitlementCapabilityRow | null,
      purchases: (purchasesResult.data ?? []) as CasePurchaseCapabilityRow[],
      canPurchase,
      readiness,
      paidStages,
      bankPackEnabled: bankPackEnabled(),
      }),
    },
    { headers: { "Cache-Control": "no-store" } },
  )
}
