import { NextResponse } from "next/server"

import { factsCaseAccess } from "@/lib/server/facts/case-access"
import { buildFidrecPackDocx } from "@/lib/server/facts/fidrec-pack-pdf"
import { createUserClient } from "@/lib/supabase/server"
import type { FidrecPackJson } from "@/lib/types/report"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// "Download Word" on the FIDReC pack: the editable copy of the same content as the PDF. Anyone who can view the case can
// download it; the pack is read with the user's own client, so access is the same as on screen.
export async function GET(_request: Request, { params }: { params: Promise<{ caseId: string }> }) {
  const { caseId } = await params
  const access = await factsCaseAccess(caseId)
  if (access instanceof NextResponse) return access

  const supabase = await createUserClient()
  const { data, error } = await supabase
    .from("reports")
    .select("report_json, created_at")
    .eq("case_id", caseId)
    .eq("report_type", "fidrec_pack_v1")
    .not("report_json", "is", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) return NextResponse.json({ error: "Failed to load the FIDReC pack" }, { status: 500 })
  if (!data) return NextResponse.json({ error: "There is no FIDReC pack for this case yet" }, { status: 404 })

  const docx = await buildFidrecPackDocx(data.report_json as FidrecPackJson, data.created_at)
  return new NextResponse(Buffer.from(docx) as unknown as BodyInit, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="guidebuoy-fidrec-pack-${caseId}.docx"`,
      "Cache-Control": "no-store",
    },
  })
}
