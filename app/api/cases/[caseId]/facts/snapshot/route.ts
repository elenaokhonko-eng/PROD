import { NextResponse } from "next/server"

import { factsCaseAccess } from "@/lib/server/facts/case-access"
import { createSnapshot, parseStage } from "@/lib/server/facts/facts-service"
import { FactsInProgressError, FactsServiceUnavailableError, FactsUnavailableError } from "@/lib/server/facts/run-reconcile"
import { createServiceClient } from "@/lib/supabase/service"

export const dynamic = "force-dynamic"
export const maxDuration = 120

// Freezes the confirmed facts for a stage. Refused while any finding the stage needs is open (facts_unconfirmed)
// or a document is still processing.
export async function POST(request: Request, { params }: { params: Promise<{ caseId: string }> }) {
  const { caseId } = await params
  const body = (await request.json().catch(() => null)) as { stage?: unknown; confirmedDifference?: { total?: unknown; sum?: unknown }; confirmedDates?: unknown } | null
  const stage = parseStage(body?.stage)
  if (!stage) return NextResponse.json({ error: "stage must be free, bank or fidrec" }, { status: 400 })

  const access = await factsCaseAccess(caseId)
  if (access instanceof NextResponse) return access
  if (!access.isOwner) return NextResponse.json({ error: "Only the case owner can confirm facts" }, { status: 403 })

  try {
    // The two figures the person ticked as correct (12.11); they count only if they are still the case's figures.
    const { total, sum } = body?.confirmedDifference ?? {}
    const ticked = typeof total === "number" && typeof sum === "number" ? { total, sum } : null
    const dates = Array.isArray(body?.confirmedDates) ? body.confirmedDates.filter((d): d is string => typeof d === "string") : null
    const outcome = await createSnapshot(createServiceClient(), caseId, stage, access.profileId, undefined, ticked, dates)
    if (!outcome.ok) {
      return NextResponse.json({ error: "Facts need confirming first", ...outcome }, { status: 409 })
    }
    return NextResponse.json(outcome)
  } catch (error) {
    if (error instanceof FactsInProgressError) {
      return NextResponse.json({ error: "Your facts are still being checked", reason: "facts_in_progress" }, { status: 409 })
    }
    if (error instanceof FactsServiceUnavailableError) {
      return NextResponse.json({ error: "The AI service is unavailable", reason: "service_unavailable" }, { status: 503 })
    }
    if (error instanceof FactsUnavailableError) {
      return NextResponse.json({ error: "Facts are not available right now", reason: "facts_unavailable" }, { status: 503 })
    }
    throw error
  }
}
