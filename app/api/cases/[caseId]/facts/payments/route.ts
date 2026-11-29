import { NextResponse } from "next/server"

import { factsCaseAccess } from "@/lib/server/facts/case-access"
import { DISPUTED_PAYMENTS_KEY, METHOD_ANSWER_KEY } from "@/lib/server/facts/statement-payments"
import { createServiceClient } from "@/lib/supabase/service"
import { storedResponseType } from "@/lib/validation-gaps"

export const dynamic = "force-dynamic"

// Which of a statement's other payments the person says are part of the dispute (requirements 12.3). Saved as one of
// the case's answers, so the next facts view takes it into account without reading anything again.
export async function PUT(request: Request, { params }: { params: Promise<{ caseId: string }> }) {
  const { caseId } = await params
  const body = (await request.json().catch(() => null)) as { ids?: unknown; methods?: unknown } | null
  const ids = Array.isArray(body?.ids) ? body.ids.filter((id): id is string => typeof id === "string" && id.length <= 500) : null
  const methods = body?.methods && typeof body.methods === "object" && !Array.isArray(body.methods) ? JSON.stringify(body.methods) : null
  if ((!ids && !methods) || (ids?.length ?? 0) > 1000 || (methods?.length ?? 0) > 200_000) {
    return NextResponse.json({ error: "ids or methods are required" }, { status: 400 })
  }

  const access = await factsCaseAccess(caseId)
  if (access instanceof NextResponse) return access
  if (!access.isOwner) return NextResponse.json({ error: "Only the case owner can change the payments" }, { status: 403 })

  const service = createServiceClient()
  const key = methods ? METHOD_ANSWER_KEY : DISPUTED_PAYMENTS_KEY
  const row = { response_value: methods ?? JSON.stringify(ids), response_type: storedResponseType(undefined) }
  const updated = await service.from("case_responses").update(row).eq("case_id", caseId).eq("question_key", key).select("id")
  const failed = updated.error ??
    (updated.data?.length ? null : (await service.from("case_responses").insert({ case_id: caseId, question_key: key, ...row })).error)
  if (failed) return NextResponse.json({ error: "Could not save", reason: "facts_unavailable" }, { status: 503 })
  return NextResponse.json({ ok: true })
}
