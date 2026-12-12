// The FIDReC pack with the update, in the order Elena approved (requirement U-10, section 15.2, 30 Nov 2026). Sections
// that repeat each other are merged; every comparison line and clause reference is kept. The evidence checklist is for
// the Complainant only: it stays on the screen and is not printed here. "Remedy sought" (U-2) comes first, above the
// executive summary, so that it is always on page one (Elena, 1 Dec 2026).
// "Other standards" prints nothing until it has content.

import { APPROVED } from "@/lib/facts"
import type { FidrecPackWithUpdate } from "@/lib/server/facts/fidrec-pack-pdf"
import type { PackDocument } from "@/lib/server/pack-document"
import { normaliseDate } from "../../../supabase/functions/_shared/facts/normalise"
import { formatDate } from "../../../supabase/functions/_shared/facts/display"
import { REPORTED_TO_INSTITUTION_EVENT } from "../../../supabase/functions/_shared/facts/fidrec-pack"
import { REPORT_LINE_LEAD } from "../../../supabase/functions/_shared/facts/rules/account-access-sequence"

type Section = NonNullable<FidrecPackWithUpdate["update_sections"]>[number]
type Line = Section["lines"][number]

// Placed by this order; a section this list does not know is still printed, after the ones it does.
const SEQUENCE = "account_access_sequence"
const DUTY_TIMES = "duty_time_checks"
const RECORDS = ["access_records", "card_authentication_records", "ip_locations"]
const AFTER_DUTIES = [
  "disputed_amount_charges", "mas_notice_comparison", "industry_practice_comparison", "card_dispute_comparison",
  "customer_fault_definitions", "customer_conduct_comparison", "police_investigation",
]

async function writeLines(builder: PackDocument, lines: readonly Line[]) {
  for (const line of lines) {
    if (line.kind === "heading") await builder.addSubHeading(line.text, 11)
    else if (line.kind === "bullet") await builder.addBullet(line.text)
    else await builder.addParagraph(line.text)
  }
}

const withIds = (text: string, ids: readonly string[]) => (ids.length ? `${text} (${ids.join(", ")})` : text)

interface Entry {
  /** "YYYY-MM-DD", or with a time "YYYY-MM-DDTHH:mm". */
  at: string
  text: string
  after: string[]
}

/** Within a day, entries with a time come first, in time order; entries with a date only follow. */
const order = (a: Entry, b: Entry) =>
  a.at.slice(0, 10).localeCompare(b.at.slice(0, 10)) || Number(a.at.length === 10) - Number(b.at.length === 10) || a.at.localeCompare(b.at)

/**
 * The chronology and "The sequence the records show" as one dated list. A line about the entry before it stays with it;
 * what has no date follows the list, in its own order.
 */
async function chronology(builder: PackDocument, pack: FidrecPackWithUpdate, sequence: Section | undefined) {
  const dated: Entry[] = []
  const undated: string[] = []
  const rest: Line[] = []
  // G-4 (Elena, 2 Dec 2026): step 9 states the report to the institution, so the chronology's own line for it is left
  // out on a day step 9 gives it; where the two days differ, both stay.
  const reportDays = new Set(
    (sequence?.lines ?? [])
      .filter((l) => l.entry?.toLowerCase().startsWith(REPORT_LINE_LEAD.toLowerCase()) && l.at)
      .map((l) => l.at!.slice(0, 10)),
  )
  for (const item of pack.timeline ?? []) {
    const at = item.date ? normaliseDate(item.date) : null
    if (at && reportDays.has(at.slice(0, 10)) && item.event.toLowerCase() === REPORTED_TO_INSTITUTION_EVENT.toLowerCase()) continue
    if (at) dated.push({ at, text: item.event, after: [] })
    else undated.push(item.date ? `${item.date}: ${item.event}` : item.event)
  }
  let last: Entry | null = null
  const loose: string[] = []
  for (const line of sequence?.lines ?? []) {
    if (line.entry === undefined) {
      rest.push(line)
      continue
    }
    if (line.at) {
      last = { at: line.at.slice(0, 16), text: line.entry, after: [] }
      dated.push(last)
    } else if (line.follows && last) last.after.push(line.entry)
    else {
      loose.push(line.entry)
      // What follows an undated line stays with it, not with an earlier dated one.
      last = null
    }
  }
  await builder.addSubHeading("Chronology")
  if (!dated.length && !undated.length && !loose.length) await builder.addParagraph(APPROVED.noDatedEvents)
  for (const entry of dated.sort(order)) {
    await builder.addBullet(`${formatDate(entry.at.slice(0, 10)) ?? entry.at.slice(0, 10)}: ${entry.text}`)
    for (const text of entry.after) await builder.addBullet(text)
  }
  for (const text of [...undated, ...loose]) await builder.addBullet(text)
  await writeLines(builder, rest)
}

export async function fidrecPackBody(builder: PackDocument, pack: FidrecPackWithUpdate, citedHeading: string) {
  const sections = pack.update_sections ?? []
  const byId = (id: string) => sections.find((s) => s.id === id)
  const update = async (id: string) => {
    const section = byId(id)
    if (!section) return
    await builder.addSubHeading(section.heading)
    await writeLines(builder, section.lines)
  }

  if (pack.remedy_sought?.length) {
    await builder.addSubHeading("Remedy sought")
    for (const line of pack.remedy_sought) await builder.addParagraph(line)
  }
  if (pack.executive_summary) {
    await builder.addSubHeading("Executive summary")
    await builder.addParagraph(pack.executive_summary)
  }
  // Each side's position and its points, together.
  const claimant = pack.arguments_for_claimant ?? []
  await builder.addSubHeading("The Complainant’s position")
  if (pack.claimant_position) await builder.addParagraph(pack.claimant_position)
  if (!claimant.length) await builder.addParagraph(APPROVED.noClaimantPoint)
  for (const item of claimant) await builder.addBullet(withIds(item.text, [...item.evidence_ids, ...(item.clause_ids ?? [])]))
  const institution = pack.arguments_for_institution ?? []
  await builder.addSubHeading("The institution’s position")
  if (pack.institution_position) await builder.addParagraph(pack.institution_position)
  if (!institution.length) await builder.addParagraph(APPROVED.noInstitutionPoint)
  for (const item of institution) await builder.addBullet(withIds(item.text, [...item.evidence_ids, ...(item.clause_ids ?? [])]))

  if (pack.route) {
    await builder.addSubHeading("Filing with FIDReC")
    await builder.addParagraph(pack.route)
  }
  await chronology(builder, pack, byId(SEQUENCE))

  await builder.addSubHeading("Disputed transactions")
  if (!pack.disputed_transactions?.length) await builder.addParagraph(APPROVED.noPayments)
  await builder.addTable(pack.disputed_transactions ?? [])
  await builder.addParagraph(pack.total_loss ? `Amount lost: ${pack.total_loss}` : APPROVED.noTotal)
  if (pack.credit_limit_line) await builder.addParagraph(pack.credit_limit_line)

  for (const id of RECORDS) await update(id)

  // The time-stamped points, the duties and how the rules may apply, under one heading.
  await builder.addSubHeading("The institution’s duties and what the records show")
  // P-1, Fix A: no payment has a date, so the rules below are read on the discovery date. Said once.
  if (pack.rules_date_line) await builder.addParagraph(pack.rules_date_line)
  const times = byId(DUTY_TIMES)?.lines ?? []
  await writeLines(builder, times)
  if (pack.duties_note) await builder.addParagraph(pack.duties_note)
  if (!pack.institution_duties?.length && !times.length) await builder.addParagraph(APPROVED.noDutySetOut)
  for (const duty of pack.institution_duties ?? []) await builder.addBullet(`${duty.text} (${[...duty.clause_ids, ...duty.evidence_ids].join(", ")})`)
  for (const source of pack.regulatory_sources ?? []) {
    await builder.addParagraph(`${source.id}: ${[source.source, source.clause_ref, source.title].filter(Boolean).join(", ")}`)
  }
  if (pack.rules_assessment) await builder.addParagraph(pack.rules_assessment)

  for (const id of AFTER_DUTIES) await update(id)
  const placed = new Set([SEQUENCE, DUTY_TIMES, ...RECORDS, ...AFTER_DUTIES])
  for (const section of sections.filter((s) => !placed.has(s.id))) await update(section.id)

  await builder.addSubHeading("Evidence index")
  await builder.addSubHeading("A. The Complainant’s documents", 11)
  if (!pack.evidence_index?.length) await builder.addParagraph(APPROVED.noDocuments)
  for (const item of pack.evidence_index ?? []) await builder.addBullet(`${item.id}: ${item.document}`)
  if (pack.update_citations?.length) {
    await builder.addSubHeading(`B. ${citedHeading}`, 11)
    for (const c of pack.update_citations) {
      const where = c.clauseRef ?? c.clauseKey.split("/")[1] ?? c.clauseKey
      await builder.addBullet(`${c.id}: ${[c.documentTitle, where, `version ${c.versionLabel}`, c.sourceUrl].filter(Boolean).join(", ")}`)
    }
  }
}
