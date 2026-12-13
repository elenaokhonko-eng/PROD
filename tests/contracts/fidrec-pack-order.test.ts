// U-10 (requirements section 15.2, approved by Elena, 30 Nov 2026): the order of the FIDReC pack with the update.
// Sections that repeat each other are merged; every comparison line and clause reference is kept; the evidence
// checklist is no longer printed. Read from the Word file, which is written by the same code as the PDF.
// "Remedy sought" (section 2) is not printed until its sentences are approved (U-2). Synthetic cases only.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { inflateRawSync } from 'node:zlib'

import { buildFidrecPackDocx } from '../../lib/server/facts/fidrec-pack-pdf'
import { renderUpdateSections } from '../../supabase/functions/_shared/facts/update/render.ts'

function paragraphs(bytes: Uint8Array) {
  const zip = Buffer.from(bytes)
  const end = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]).toString('latin1'), undefined, 'latin1')
  let at = zip.readUInt32LE(end + 16)
  let xml = ''
  for (let i = 0; i < zip.readUInt16LE(end + 10); i++) {
    const size = zip.readUInt32LE(at + 20)
    const name = zip.readUInt16LE(at + 28)
    const local = zip.readUInt32LE(at + 42)
    if (zip.toString('utf8', at + 46, at + 46 + name) === 'word/document.xml') {
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28)
      xml = inflateRawSync(new Uint8Array(zip.subarray(start, start + size))).toString('utf8')
    }
    at += 46 + name + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32)
  }
  const decode = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&')
  return [...xml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)].map(([p]) => ({
    style: /<w:pStyle w:val="([^"]+)"/.exec(p)?.[1] ?? null,
    text: [...p.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => decode(m[1])).join(''),
  }))
}

const section = (id: string, heading: string, ...lines: Array<Record<string, unknown>>) => ({ id, heading, lines })
const line = (text: string, extra: Record<string, unknown> = {}) => ({ kind: 'paragraph', text, ...extra })
const step = (n: number, text: string, at?: string) => ({ kind: 'bullet', text: `${n}. ${text}`, entry: text, ...(at ? { at } : {}) })

const update_sections = [
  section('access_records', "The institution's record of logins, devices and alerts", line('Record row one (E4)')),
  section('card_authentication_records', "The institution's record of how the card payments were approved", line('Card row one (E6)')),
  section('ip_locations', 'Where the IP addresses in the records are registered', line('IP line (E4)')),
  section('account_access_sequence', 'The sequence the records show',
    step(1, 'Step without a time.'),
    step(2, 'Token activated.', '2025-07-03T21:06'),
    { ...step(3, 'That device is not theirs.'), follows: true },
    step(9, 'Reported to the institution.', '2025-07-04'),
    step(5, 'Payee added.', '2025-07-03T21:20'),
    line('Scheme standing sentence (R3)')),
  section('duty_time_checks', 'Time-stamped points', line('Factual Record: duty fact (E4)'), line('Applicable Standard: duty paragraph (R1)'), line('Side by side: duty ending (R1)')),
  section('disputed_amount_charges', 'Charges and credit records while a transaction is disputed', line('Charges line (R4)')),
  section('mas_notice_comparison', 'MAS notices', line('Notice line (R5)')),
  section('industry_practice_comparison', "Industry codes, announced measures and MAS's stated positions", line('Industry line (R6)')),
  section('card_dispute_comparison', 'Card scheme rules on disputing the card payments', line('Scheme line (R7)')),
  section('customer_fault_definitions', 'What each framework says about customer fault', line('Fault line (R8)')),
  section('customer_conduct_comparison', 'The conduct the records show, and what each document refers to', line('Conduct line (R9)')),
  section('police_investigation', 'Police investigation', line('Police line (R10)')),
]

const pack = {
  title: 'Synthetic FIDReC pack', executive_summary: 'Summary.', route: 'Filing text.',
  timeline: [{ date: '3 Jul 2025', event: 'Found out.' }, { date: '5 Jul 2025', event: 'Told the police.' }, { event: 'An event with no date.' }],
  disputed_transactions: [{ Date: '3 Jul 2025', Amount: 'S$10.00' }], total_loss: 'S$10.00',
  claimant_position: 'The Complainant position text.', institution_position: 'The institution position text.',
  arguments_for_claimant: [{ text: 'Point for the Complainant.', evidence_ids: ['E1'], clause_ids: ['R1'] }],
  arguments_for_institution: [{ text: 'Point for the institution.', evidence_ids: ['E2'] }],
  institution_duties: [{ text: 'A duty.', clause_ids: ['R2'], evidence_ids: ['E1'] }],
  regulatory_sources: [{ id: 'R2', source: 'Synthetic Guidelines', clause_ref: '4.7', title: null }],
  evidence_index: [{ id: 'E1', document: 'the bank statement (uploaded)' }],
  rules_assessment: 'Rules assessment text.',
  evidence_checklist: [{ label: 'A checklist item.', present: true }],
  update_sections,
  update_citations: [{ id: 'R1', clauseRef: '4.2.1', clauseKey: 'mas.srf/4.2.1', documentTitle: 'Synthetic SRF', versionLabel: 'v1', sourceUrl: null }],
}

const write = async (report: unknown) => paragraphs(await buildFidrecPackDocx(report as never, '2026-11-30T00:00:00Z'))
const headings = (all: Awaited<ReturnType<typeof write>>) => all.filter((p) => p.style === 'Heading2').map((p) => p.text)
const between = (all: Awaited<ReturnType<typeof write>>, heading: string) => {
  const from = all.findIndex((p) => p.style === 'Heading2' && p.text === heading)
  const to = all.findIndex((p, i) => i > from && p.style === 'Heading2')
  return all.slice(from + 1, to < 0 ? undefined : to).map((p) => p.text)
}

test('the sections come in the order of 15.2, with no evidence checklist', async () => {
  assert.deepEqual(headings(await write(pack)), [
    'Executive summary', 'The Complainant’s position', 'The institution’s position', 'Filing with FIDReC', 'Chronology', 'Disputed transactions',
    "The institution's record of logins, devices and alerts", "The institution's record of how the card payments were approved",
    'Where the IP addresses in the records are registered', 'The institution’s duties and what the records show',
    'Charges and credit records while a transaction is disputed', 'MAS notices', "Industry codes, announced measures and MAS's stated positions",
    'Card scheme rules on disputing the card payments', 'What each framework says about customer fault',
    'The conduct the records show, and what each document refers to', 'Police investigation', 'Evidence index',
  ])
  const text = (await write(pack)).map((p) => p.text).join('\n')
  assert.doesNotMatch(text, /Evidence checklist|A checklist item|How the rules may apply\n|Points for the|Remedy sought/)
})

test('each side’s position and points are one section', async () => {
  const all = await write(pack)
  assert.deepEqual(between(all, 'The Complainant’s position'), ['The Complainant position text.', 'Point for the Complainant. (E1, R1)'])
  assert.deepEqual(between(all, 'The institution’s position'), ['The institution position text.', 'Point for the institution. (E2)'])
})

test('the chronology and the sequence are one dated list; what has no date follows it', async () => {
  assert.deepEqual(between(await write(pack), 'Chronology'), [
    '3 Jul 2025: Token activated.', 'That device is not theirs.', '3 Jul 2025: Payee added.', '3 Jul 2025: Found out.', '4 Jul 2025: Reported to the institution.',
    '5 Jul 2025: Told the police.', 'An event with no date.', 'Step without a time.', 'Scheme standing sentence (R3)',
  ])
})

test('the duties section holds the time-stamped points, the duties and the rules assessment', async () => {
  assert.deepEqual(between(await write(pack), 'The institution’s duties and what the records show'), [
    'Factual Record: duty fact (E4)', 'Applicable Standard: duty paragraph (R1)', 'Side by side: duty ending (R1)',
    'A duty. (R2, E1)', 'R2: Synthetic Guidelines, 4.7', 'Rules assessment text.',
  ])
})

test('the evidence index holds the Complainant’s documents and the documents cited', async () => {
  assert.deepEqual(between(await write(pack), 'Evidence index'), [
    'A. The Complainant’s documents', 'E1: the bank statement (uploaded)', 'B. Documents cited in the sections above', 'R1: Synthetic SRF, 4.2.1, version v1',
  ])
})

test('every line of every update section is kept, with its clause reference', async () => {
  const text = (await write(pack)).map((p) => p.text).join('\n')
  for (const s of update_sections) {
    for (const l of s.lines as Array<{ text: string; entry?: string }>) assert.ok(text.includes(l.entry ?? l.text), `${s.id}: ${l.text}`)
  }
})

test('a pack made with the switch off keeps today’s order and its evidence checklist', async () => {
  const { update_sections: _s, update_citations: _c, ...off } = pack
  const list = headings(await write(off))
  assert.deepEqual(list.slice(0, 5), ['Executive summary', 'Filing with FIDReC', 'Chronology', 'Disputed transactions', 'The Complainant’s position'])
  assert.equal(list.at(-1), 'Evidence checklist')
})

// Requirements 7a9fe78 and 4.8 (Elena, 8 Dec 2026): the approved sentence prints whenever there are no duties, with
// the PB-23 note or without it, so the note never points at duties that are not there. Synthetic packs only.
const NO_DUTY = 'No duty could be set out from the matched rule clauses and the documents.'
const PB23_NOTE = 'Synthetic note: the duties below are listed because FIDReC can consider how the institution handled the case.'
const DUTIES = 'The institution’s duties and what the records show'

test('no duties and a note: the note, then the approved sentence (switch off)', async () => {
  const { update_sections: _s, update_citations: _c, ...off } = pack
  const lines = between(await write({ ...off, institution_duties: [], regulatory_sources: [], duties_note: PB23_NOTE }), DUTIES)
  assert.deepEqual(lines.slice(0, 2), [PB23_NOTE, NO_DUTY])
})

test('no duties and a note: the note, then the approved sentence (switch on, no time-stamped points)', async () => {
  const sections = update_sections.filter((s) => s.id !== 'duty_time_checks')
  const lines = between(await write({ ...pack, update_sections: sections, institution_duties: [], regulatory_sources: [], duties_note: PB23_NOTE }), DUTIES)
  assert.deepEqual(lines.slice(0, 2), [PB23_NOTE, NO_DUTY])
})

test('the pack page shows the approved sentence whenever there are no duties, note or not', () => {
  const view = readFileSync('components/state-machine/layer3/fidrec-pack-view.tsx', 'utf8')
  assert.match(view, /\{!pack\.institution_duties\?\.length \? <p className="text-sm">\{APPROVED\.noDutySetOut\}<\/p> : null\}/)
  assert.doesNotMatch(view, /!pack\.duties_note \?/)
})

test('the sequence lines reach the pack with their times and without their step numbers as entries', () => {
  const { sections } = renderUpdateSections([{
    sectionId: 'account_access_sequence', citations: [], flags: [],
    lines: [{ kind: 'text', text: 'Token activated.', step: 2, evidenceIds: ['E4'], clauseKeys: [], at: '2025-07-03T21:06' } as never],
  }])
  assert.deepEqual(sections[0].lines, [{ kind: 'bullet', text: '2. Token activated. (E4)', entry: 'Token activated. (E4)', at: '2025-07-03T21:06' }])
})

// Requirement 4.8 (Elena, 8 Dec 2026, taken from the parked d9f8b243): "Points for the Complainant" with no point
// prints its approved line, as the points for the institution do, with the switch off and on. Synthetic packs only.
const NO_CLAIMANT_POINT = 'No point for the Complainant could be set out from the documents.'

test('no point for the Complainant: the approved line (switch off)', async () => {
  const { update_sections: _s, update_citations: _c, ...off } = pack
  assert.deepEqual(between(await write({ ...off, arguments_for_claimant: [] }), 'Points for the Complainant'), [NO_CLAIMANT_POINT])
})

test('no point for the Complainant: the approved line under the position (switch on)', async () => {
  assert.deepEqual(between(await write({ ...pack, arguments_for_claimant: [] }), 'The Complainant’s position'), ['The Complainant position text.', NO_CLAIMANT_POINT])
})

test('the pack page shows the approved line when there is no point for the Complainant', () => {
  const view = readFileSync('components/state-machine/layer3/fidrec-pack-view.tsx', 'utf8')
  assert.match(view, /<Arguments title="Points for the Complainant" items=\{pack\.arguments_for_claimant\} none=\{APPROVED\.noClaimantPoint\} \/>/)
})
