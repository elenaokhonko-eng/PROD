import { NextResponse } from "next/server"

import { factsCaseAccess } from "@/lib/server/facts/case-access"
import { overPaymentLimit } from "@/lib/server/facts/run-reconcile"
import { createServiceClient } from "@/lib/supabase/service"

export const dynamic = "force-dynamic"

// Whether the case's files hold more payment lines than a case may have (requirements 12.13). It reads text already
// stored and makes no AI call, so the upload screen can say so as soon as the files are read.
export async function GET(_request: Request, { params }: { params: Promise<{ caseId: string }> }) {
  const { caseId } = await params
  const access = await factsCaseAccess(caseId)
  if (access instanceof NextResponse) return access
  try {
    return NextResponse.json({ over: await overPaymentLimit(createServiceClient(), caseId) }, { headers: { "Cache-Control": "no-store" } })
  } catch {
    return NextResponse.json({ error: "Facts are not available right now", reason: "facts_unavailable" }, { status: 503 })
  }
}
