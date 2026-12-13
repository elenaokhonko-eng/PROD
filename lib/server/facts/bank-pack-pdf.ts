import { checklistStatus } from "@/lib/types/report"
import { APPROVED, formatSingaporeDate } from "@/lib/facts"
import { PAID_PACK_NOTICE } from "@/lib/legal/automated-output-notice"
import { DocxBuilder } from "@/lib/server/docx-document"
import { PdfBuilder } from "@/lib/server/fidrec/build-case-pack-pdf"
import type { PackDocument } from "@/lib/server/pack-document"
import type { ReportJson } from "@/lib/types/report"

// The bank pack as a file: the same sections as the screen (report-view.tsx), in the same order, with the generation
// date and the paid packs' notice (stage2-plan decision 8). It is written once and made into a PDF or a Word file, so
// the two hold the same content. The PDF has Unicode fonts, as the free evaluation does, so names print as written.

// W-13 and W-13b, approved by Elena, 30 Nov 2026.
export const BANK_UPDATE_HEADINGS = {
  requests: "Records I ask you to provide",
  section8: "What the E-Payments User Protection Guidelines say while a transaction is disputed",
} as const

export async function buildBankPackPdf(report: ReportJson, createdAt: string | null): Promise<Uint8Array> {
  const builder = new PdfBuilder()
  await builder.init()
  return writeBankPack(builder, report, createdAt)
}

export async function buildBankPackDocx(report: ReportJson, createdAt: string | null): Promise<Uint8Array> {
  return writeBankPack(new DocxBuilder(), report, createdAt)
}

async function writeBankPack(builder: PackDocument, report: ReportJson, createdAt: string | null): Promise<Uint8Array> {

  await builder.addHeading(report.title ?? "Your bank dispute pack")
  await builder.addParagraph(
    `Generated: ${createdAt ? formatSingaporeDate(createdAt) : "n/a"}`,
  )
  await builder.addParagraph(PAID_PACK_NOTICE)
  await builder.addFormatNotice()

  // U-2 (switch on only): "Remedy sought", in place of "Requested resolution", above the executive summary so that it
  // is on the first page whatever the summary's length (Elena, 1 Dec 2026).
  const remedy = Array.isArray(report.remedy_sought) ? (report.remedy_sought as string[]) : []
  if (remedy.length) {
    await builder.addSubHeading("Remedy sought")
    for (const line of remedy) await builder.addParagraph(line)
  }
  if (report.executive_summary) {
    await builder.addSubHeading("Executive summary")
    await builder.addParagraph(report.executive_summary)
  }
  await builder.addSubHeading("Timeline")
  if (!report.timeline?.length) await builder.addParagraph(APPROVED.noDatedEvents)
  else {
    for (const item of report.timeline) await builder.addBullet(item.date ? `${item.date}: ${item.event}` : item.event)
  }
  await builder.addSubHeading("Disputed transactions")
  if (!report.disputed_transactions?.length) await builder.addParagraph(APPROVED.noPayments)
  else await builder.addTable(report.disputed_transactions as Array<Record<string, string>>)
  await builder.addParagraph(typeof report.total_loss === "string" && report.total_loss ? `Amount lost: ${report.total_loss}` : APPROVED.noTotal)
  if (typeof report.rules_assessment === "string" && report.rules_assessment) {
    await builder.addSubHeading("How the rules may apply")
    await builder.addParagraph(report.rules_assessment)
  }
  if (report.requested_resolution && !remedy.length) {
    await builder.addSubHeading("Requested resolution")
    await builder.addParagraph(report.requested_resolution)
  }
  // The FIDReC update's lines (FIDREC_UPDATE_SECTIONS_ENABLED): absent from a report made with the switch off.
  const requests = Array.isArray(report.update_record_requests) ? (report.update_record_requests as string[]) : []
  if (requests.length) {
    await builder.addSubHeading(BANK_UPDATE_HEADINGS.requests)
    if (typeof report.update_requests_opening === "string") await builder.addParagraph(report.update_requests_opening)
    for (const [i, request] of requests.entries()) await builder.addParagraph(`${i + 1}. ${request}`)
    if (typeof report.update_records_asked === "string") await builder.addParagraph(report.update_records_asked)
  }
  const section8 = Array.isArray(report.update_section8) ? (report.update_section8 as Array<{ text: string; references: string }>) : []
  if (section8.length) {
    await builder.addSubHeading(BANK_UPDATE_HEADINGS.section8)
    for (const line of section8) await builder.addParagraph(line.references ? `${line.text} (${line.references})` : line.text)
  }
  await builder.addSubHeading("Evidence checklist")
  if (!report.evidence_checklist?.length) await builder.addParagraph(APPROVED.noDocuments)
  else {
    for (const item of report.evidence_checklist) await builder.addBullet(`${checklistStatus(item)}: ${item.label}`)
  }
  return builder.bytes()
}
