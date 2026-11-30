// The pages a case already holds, for the 150-page limit (requirements 12.31). A processed document records its page
// count; one not yet processed is counted from the stored file. A file that could not be read is not part of the case.
import type { SupabaseClient } from "@supabase/supabase-js"

import { pdfPageCount } from "@/lib/upload-limits"

export async function pagesHeld(service: SupabaseClient, caseId: string): Promise<number> {
  const { data: documents, error } = await service
    .from("case_documents")
    .select("mime_type, content_latest_id, storage_bucket, storage_path, processing_status")
    .eq("case_id", caseId)
    .neq("processing_status", "failed")
  if (error) throw new Error("Failed to load case documents")
  const ids = (documents ?? []).map((d) => d.content_latest_id as string | null).filter((id): id is string => Boolean(id))
  const contents = ids.length
    ? await service.from("case_documents_content").select("id, page_count").in("id", ids)
    : { data: [] as Array<{ id: string; page_count: number | null }>, error: null }
  if (contents.error) throw new Error("Failed to load page counts")
  const counted = new Map((contents.data ?? []).map((c) => [c.id as string, c.page_count as number | null]))

  let total = 0
  for (const document of documents ?? []) {
    if (document.mime_type !== "application/pdf") {
      total += 1
      continue
    }
    let pages = counted.get(document.content_latest_id as string) ?? null
    if (pages === null) {
      const file = await service.storage.from(document.storage_bucket as string).download(document.storage_path as string)
      // A file that cannot be fetched or counted is not held against the person.
      pages = file.data ? await pdfPageCount(new Uint8Array(await file.data.arrayBuffer())) : null
    }
    total += pages ?? 0
  }
  return total
}
