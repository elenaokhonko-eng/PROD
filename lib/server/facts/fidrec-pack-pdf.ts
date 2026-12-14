import { APPROVED, formatSingaporeDate } from "@/lib/facts"
import { fidrecPackBody } from "@/lib/server/facts/fidrec-pack-order"
import { PAID_PACK_NOTICE } from "@/lib/legal/automated-output-notice"
import { DocxBuilder } from "@/lib/server/docx-document"
import { PdfBuilder } from "@/lib/server/fidrec/build-case-pack-pdf"
import type { PackDocument } from "@/lib/server/pack-document"
import { checklistStatus, type FidrecPackJson } from "@/lib/types/report"

// The FIDReC pack as a file: the same sections as the screen (fidrec-pack-view.tsx), in the same order, with the
// generation date and the paid packs' notice. It is written once and made into a PDF or a Word file, so the two hold
// the same content. The PDF has Unicode fonts, as for the bank pack.

// The FIDReC update's server-written sections (FIDREC_UPDATE_SECTIONS_ENABLED; brief v5 4i): printed between the
// positions and the points for each side, exactly as stored in the report. Absent from a report made with the switch
// off, so such a report prints as before.
type PrintedUpdateSection = {
  id: string
  heading: string
  lines: Array<{ kind: "heading" | "paragraph" | "bullet"; text: string; entry?: string; at?: string; follows?: boolean }>
}
type PinnedUpdateCitation = { id: string; clauseRef: string | null; clauseKey: string; documentTitle: string | null; versionLabel: string; sourceUrl: string | null }
export type FidrecPackWithUpdate = Omit<FidrecPackJson, "arguments_for_claimant" | "arguments_for_institution"> & {
  update_sections?: PrintedUpdateSection[]
  update_citations?: PinnedUpdateCitation[]
  rules_date_line?: string
  arguments_for_claimant?: Array<{ text: string; evidence_ids: string[]; clause_ids?: string[] }>
  arguments_for_institution?: Array<{ text: string; evidence_ids: string[]; clause_ids?: string[] }>
}

// wording awaiting Elena's approval: the heading of the list of clauses the update's sections cite.
export const UPDATE_SOURCES_HEADING = "Documents cited in the sections above"

export async function buildFidrecPackPdf(pack: FidrecPackWithUpdate, createdAt: string | null): Promise<Uint8Array> {
  const builder = new PdfBuilder()
  await builder.init()
  return writeFidrecPack(builder, pack, createdAt)
}

export async function buildFidrecPackDocx(pack: FidrecPackWithUpdate, createdAt: string | null): Promise<Uint8Array> {
  return writeFidrecPack(new DocxBuilder(), pack, createdAt)
}

async function writeFidrecPack(builder: PackDocument, pack: FidrecPackWithUpdate, createdAt: string | null): Promise<Uint8Array> {

  await builder.addHeading(pack.title ?? "Your FIDReC pack")
  await builder.addParagraph(
    `Generated: ${createdAt ? formatSingaporeDate(createdAt) : "n/a"}`,
  )
  await builder.addParagraph(PAID_PACK_NOTICE)
  await builder.addFormatNotice()

  // A report made with the update's switch on has its own order (U-10); any other prints as before.
  if (pack.update_sections) {
    await fidrecPackBody(builder, pack, UPDATE_SOURCES_HEADING)
    return builder.bytes()
  }

  const section = async (title: string, text: string | undefined | null) => {
    if (!text) return
    await builder.addSubHeading(title)
    await builder.addParagraph(text)
  }
  await section("Executive summary", pack.executive_summary)
  await section("Filing with FIDReC", pack.route)
  await builder.addSubHeading("Chronology")
  if (!pack.timeline?.length) await builder.addParagraph(APPROVED.noDatedEvents)
  for (const item of pack.timeline ?? []) await builder.addBullet(item.date ? `${item.date}: ${item.event}` : item.event)
  await builder.addSubHeading("Disputed transactions")
  if (!pack.disputed_transactions?.length) await builder.addParagraph(APPROVED.noPayments)
  await builder.addTable(pack.disputed_transactions ?? [])
  await builder.addParagraph(pack.total_loss ? `Amount lost: ${pack.total_loss}` : APPROVED.noTotal)
  await section("The Complainant’s position", pack.claimant_position)
  await section("The institution’s position", pack.institution_position)
  for (const update of pack.update_sections ?? []) {
    await builder.addSubHeading(update.heading)
    for (const line of update.lines) {
      if (line.kind === "heading") await builder.addSubHeading(line.text, 11)
      else if (line.kind === "bullet") await builder.addBullet(line.text)
      else await builder.addParagraph(line.text)
    }
  }
  if (pack.update_sections?.length && pack.update_citations?.length) {
    await builder.addSubHeading(UPDATE_SOURCES_HEADING)
    for (const c of pack.update_citations) {
      const where = c.clauseRef ?? c.clauseKey.split("/")[1] ?? c.clauseKey
      await builder.addBullet(`${c.id}: ${[c.documentTitle, where, `version ${c.versionLabel}`, c.sourceUrl].filter(Boolean).join(", ")}`)
    }
  }
  for (const [title, items, none] of [
    ["Points for the Complainant", pack.arguments_for_claimant, APPROVED.noClaimantPoint],
    ["Points for the institution", pack.arguments_for_institution, APPROVED.noInstitutionPoint],
  ] as const) {
    if (!items?.length && !none) continue
    await builder.addSubHeading(title)
    if (!items?.length) await builder.addParagraph(none!)
    for (const item of items ?? []) {
      const ids = [...item.evidence_ids, ...(item.clause_ids ?? [])]
      await builder.addBullet(ids.length ? `${item.text} (${ids.join(", ")})` : item.text)
    }
  }
  await builder.addSubHeading("The institution’s duties and what the records show")
  if (pack.duties_note) await builder.addParagraph(pack.duties_note)
  if (!pack.institution_duties?.length) await builder.addParagraph(APPROVED.noDutySetOut)
  for (const duty of pack.institution_duties ?? []) {
    await builder.addBullet(`${duty.text} (${[...duty.clause_ids, ...duty.evidence_ids].join(", ")})`)
  }
  for (const source of pack.regulatory_sources ?? []) {
    await builder.addParagraph(`${source.id}: ${[source.source, source.clause_ref, source.title].filter(Boolean).join(", ")}`)
  }
  await builder.addSubHeading("Evidence index")
  if (!pack.evidence_index?.length) await builder.addParagraph(APPROVED.noDocuments)
  for (const item of pack.evidence_index ?? []) await builder.addBullet(`${item.id}: ${item.document}`)
  await section("How the rules may apply", pack.rules_assessment)
  await builder.addSubHeading("Evidence checklist")
  if (!pack.evidence_checklist?.length) await builder.addParagraph(APPROVED.noDocuments)
  for (const item of pack.evidence_checklist ?? []) await builder.addBullet(`${checklistStatus(item)}: ${item.label}`)
  return builder.bytes()
}
