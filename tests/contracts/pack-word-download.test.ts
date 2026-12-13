// Elena, 30 Nov 2026: a Word download for the Bank dispute pack and the FIDReC pack, beside the PDF. Both formats come
// from the same pack content, so a Word file and a PDF of one pack hold the same sections, the same payment rows and
// the same total. W-3 (walkthrough, 13 Dec): the free evaluation has a Word download too (walkthrough-w2-w4.test.ts).
// Synthetic values only.

import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { inflateRawSync } from 'node:zlib'
import { extractText, getDocumentProxy } from 'unpdf'

import { buildBankPackDocx, buildBankPackPdf } from '../../lib/server/facts/bank-pack-pdf'
import { buildFidrecPackDocx, buildFidrecPackPdf } from '../../lib/server/facts/fidrec-pack-pdf'
import { EDITABLE_COPY_NOTICE, PAID_PACK_NOTICE } from '../../lib/legal/automated-output-notice'

const CREATED = '2026-11-30T02:00:00.000Z'
const rows = Array.from({ length: 70 }, (_, i) => ({
  Date: '14 Aug 2026', Amount: `S$${(100 + i).toFixed(2)}`, 'Paid to': `SAMPLE PAYEE ${i}`, Method: 'Bank transfer',
}))
const TOTAL = 'S$9,415.00'

const bank = {
  title: 'Synthetic bank pack', executive_summary: 'I did not make these payments.',
  timeline: [{ date: '14 Aug 2026', event: 'I told my bank.' }],
  disputed_transactions: rows, total_loss: TOTAL, rules_assessment: 'Synthetic rules text.\nA second line.',
  requested_resolution: 'Please refund me.', update_record_requests: ['Please give me the synthetic record.'],
  update_section8: [{ text: 'Synthetic statement.', references: 'paragraph 8.1; Synthetic Guidelines' }],
  evidence_checklist: [{ label: 'Synthetic fact: shown by a document.', present: true }, { label: 'Another synthetic fact.', present: false }],
}
const fidrec = {
  title: 'Synthetic FIDReC pack', executive_summary: 'The Complainant did not make these payments.',
  route: 'Synthetic filing text.', timeline: [{ date: '14 Aug 2026', event: 'The Complainant told the bank.' }],
  disputed_transactions: rows, total_loss: TOTAL, claimant_position: 'Synthetic position one.',
  institution_position: 'Synthetic position two.',
  update_sections: [{ id: 'police_investigation', heading: 'Police investigation', lines: [
    { kind: 'heading', text: 'A synthetic sub-heading' }, { kind: 'paragraph', text: 'Synthetic paragraph (R2).' }, { kind: 'bullet', text: 'Synthetic bullet.' },
  ] }],
  update_citations: [{ id: 'R2', clauseRef: '5', clauseKey: 'fidrec.tor/5', documentTitle: 'Synthetic Terms', versionLabel: 'v1', sourceUrl: 'https://example.test/terms.pdf' }],
  arguments_for_claimant: [{ text: 'Synthetic point.', evidence_ids: ['E1'], clause_ids: ['R2'] }], arguments_for_institution: [],
  institution_duties: [{ text: 'Synthetic duty.', clause_ids: ['R1'], evidence_ids: ['E1'] }],
  regulatory_sources: [{ id: 'R1', source: 'Synthetic Guidelines', clause_ref: '4.7', title: null }],
  evidence_index: [{ id: 'E1', document: 'the bank statement (uploaded)' }], rules_assessment: 'Synthetic rules text.',
  evidence_checklist: [{ label: 'Synthetic fact.', present: true, differs: true }],
}

// One file out of a zip, by its central directory: a .docx is a zip.
function unzipped(bytes: Uint8Array, name: string): string {
  const zip = Buffer.from(bytes)
  const end = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]).toString('latin1'), undefined, 'latin1')
  let at = zip.readUInt32LE(end + 16)
  for (let i = 0; i < zip.readUInt16LE(end + 10); i++) {
    const [method, size, nameLength, extra, comment, local] =
      [zip.readUInt16LE(at + 10), zip.readUInt32LE(at + 20), zip.readUInt16LE(at + 28), zip.readUInt16LE(at + 30), zip.readUInt16LE(at + 32), zip.readUInt32LE(at + 42)]
    if (zip.toString('utf8', at + 46, at + 46 + nameLength) === name) {
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28)
      const data = zip.subarray(start, start + size)
      return (method === 8 ? inflateRawSync(new Uint8Array(data)) : data).toString('utf8')
    }
    at += 46 + nameLength + extra + comment
  }
  throw new Error(`${name} is not in the file`)
}

function wordParagraphs(bytes: Uint8Array) {
  const xml = unzipped(bytes, 'word/document.xml')
  const decode = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&')
  return [...xml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)].map(([p]) => ({
    style: /<w:pStyle w:val="([^"]+)"/.exec(p)?.[1] ?? null,
    bullet: p.includes('<w:numPr>'),
    text: [...p.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => decode(m[1])).join(''),
  }))
}
const pdfText = async (bytes: Uint8Array) =>
  (await extractText(await getDocumentProxy(new Uint8Array(bytes)), { mergePages: true })).text as string
// Line wrapping, page breaks and bullet marks differ between the formats; the words and their order may not.
const bare = (s: string) => s.replace(/[\s•]+/g, '')

const packs = [
  { name: 'bank dispute pack', pdf: () => buildBankPackPdf(bank as never, CREATED), word: () => buildBankPackDocx(bank as never, CREATED),
    sections: ['Executive summary', 'Timeline', 'Disputed transactions', 'How the rules may apply', 'Requested resolution',
      'Records I ask you to provide', 'What the E-Payments User Protection Guidelines say while a transaction is disputed', 'Evidence checklist'] },
  { name: 'FIDReC pack', pdf: () => buildFidrecPackPdf(fidrec as never, CREATED), word: () => buildFidrecPackDocx(fidrec as never, CREATED),
    // A report with the update's sections: the order of requirement U-10.
    sections: ['Executive summary', 'The Complainant’s position', 'The institution’s position', 'Filing with FIDReC', 'Chronology',
      'Disputed transactions', 'The institution’s duties and what the records show', 'Police investigation', 'A synthetic sub-heading',
      'Evidence index', 'A. The Complainant’s documents', 'B. Documents cited in the sections above'] },
]

for (const pack of packs) {
  test(`${pack.name}: the Word file and the PDF hold the same sections, in the same order`, async () => {
    const paragraphs = wordParagraphs(await pack.word())
    assert.deepEqual(paragraphs.filter((p) => /^Heading[23]$/.test(p.style ?? '')).map((p) => p.text), pack.sections)
    const text = bare(await pdfText(await pack.pdf()))
    let from = 0
    for (const heading of pack.sections) {
      const at = text.indexOf(bare(heading), from)
      assert.ok(at >= 0, `PDF: ${heading}`)
      from = at + bare(heading).length
    }
  })

  test(`${pack.name}: the same payment rows and the same total`, async () => {
    const word = bare(wordParagraphs(await pack.word()).map((p) => p.text).join(''))
    const pdf = bare(await pdfText(await pack.pdf()))
    for (const row of rows) {
      const line = bare(Object.values(row).join(''))
      assert.equal(word.split(line).length - 1, 1, `Word: ${row['Paid to']}`)
      assert.equal(pdf.split(line).length - 1, 1, `PDF: ${row['Paid to']}`)
    }
    for (const [format, text] of [['Word', word], ['PDF', pdf]]) assert.ok(text.includes(bare(`Amount lost: ${TOTAL}`)), format)
  })

  test(`${pack.name}: word for word the same, apart from the notice on the editable copy`, async () => {
    const word = wordParagraphs(await pack.word()).map((p) => p.text).join('')
    // The PDF repeats the table's column names on each new page.
    const header = bare(Object.keys(rows[0]).join(''))
    const once = (s: string) => { const [first, ...rest] = s.split(header); return `${first}${header}${rest.join('')}` }
    assert.equal(word.split(EDITABLE_COPY_NOTICE).length - 1, 1)
    assert.equal(once(bare(await pdfText(await pack.pdf()))), once(bare(word.replace(EDITABLE_COPY_NOTICE, ''))))
  })

  test(`${pack.name}: the editable-copy notice follows the automated notice, in the Word file only`, async () => {
    const texts = wordParagraphs(await pack.word()).map((p) => p.text)
    assert.equal(texts[texts.indexOf(PAID_PACK_NOTICE) + 1], EDITABLE_COPY_NOTICE)
    assert.ok(!bare(await pdfText(await pack.pdf())).includes(bare(EDITABLE_COPY_NOTICE)))
  })
}

test('the notice and the button use the approved words, on both packs and the free evaluation', () => {
  assert.equal(EDITABLE_COPY_NOTICE, 'This is an editable copy. Its text can be changed after GuideBuoy AI generated it.')
  for (const file of ['components/state-machine/layer2/report-view.tsx', 'components/state-machine/layer3/fidrec-pack-view.tsx']) {
    assert.match(readFileSync(file, 'utf8'), /Download Word/, file)
  }
  assert.ok(existsSync('app/api/cases/[caseId]/bank-pack/docx/route.ts'))
  assert.ok(existsSync('app/api/cases/[caseId]/fidrec-pack/docx/route.ts'))
  const dashboard = readFileSync('app/(case)/app/case/[id]/dashboard/_components/dashboard-client.tsx', 'utf8')
  assert.match(dashboard, /report_type === 'bank_pack_v1'\s*\?[^:]*bank-pack\/docx/)
  assert.match(readFileSync('components/state-machine/layer1/tier0-draft-view.tsx', 'utf8'), /Download Word/)
})

test('each Word route reads the pack with the same access check as its PDF', () => {
  for (const pack of ['bank-pack', 'fidrec-pack']) {
    const route = readFileSync(`app/api/cases/[caseId]/${pack}/docx/route.ts`, 'utf8')
    assert.match(route, /await factsCaseAccess\(caseId\)/)
    assert.match(route, /await createUserClient\(\)/)
    assert.match(route, /Cache-Control": "no-store"/)
  }
})
