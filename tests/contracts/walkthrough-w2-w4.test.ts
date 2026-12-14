// Step 10 walkthrough of 13 Dec (requirements 15.16), W-2 to W-4, with the wording Elena approved on 13 Dec:
// - W-2: "Check or change your facts" on both pack pages, with "Your pack was made from the facts you confirmed on
//   [date]. Changing your facts now does not change this pack."
// - W-3: the free evaluation downloads as PDF and as Word, its buttons "Download PDF" and "Download Word".
// - W-4: on the FIDReC pack page the Bank dispute pack is not shown again: "Your Bank dispute pack" with its two
//   downloads, and no "Generated" line.
// Synthetic values only.

import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { inflateRawSync } from 'node:zlib'
import { extractText, getDocumentProxy } from 'unpdf'

import { EDITABLE_COPY_NOTICE } from '../../lib/legal/automated-output-notice'
import { buildFreeEvaluationDocx, buildFreeEvaluationPdf } from '../../lib/server/facts/free-evaluation-pdf'
import {
  BANK_PACK_DOWNLOADS_HEADING,
  bankSectionOnPage,
  FACTS_BUTTON,
  packFactsHref,
  packMadeFromFactsLine,
} from '../../components/state-machine/facts/pack-page-actions'

const read = (file: string) => readFileSync(file, 'utf8')
const DASHBOARD = 'app/(case)/app/case/[id]/dashboard/_components/dashboard-client.tsx'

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
const wordText = (bytes: Uint8Array) =>
  [...unzipped(bytes, 'word/document.xml').matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)]
    .map(([p]) => [...p.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1].replace(/&amp;/g, '&').replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')).join(''))
const bare = (s: string) => s.replace(/[\s•]+/g, '')

const ROWS = [
  { narrative_type: 'tier0_summary', title: 'Free evaluation summary', text_content: 'You received a synthetic SMS on 3 Oct 2026.', created_at: '2026-11-07T00:00:00Z' },
  { narrative_type: 'tier0_report_now', title: 'Report it now', text_content: 'Synthetic step one.', created_at: '2026-11-07T00:00:00Z' },
  { narrative_type: 'tier0_srf_signal', title: 'How the rules may apply', text_content: 'Line one\nLine two', created_at: '2026-11-07T00:00:00Z' },
]

test('W-3: the free evaluation as Word holds the same words, in the same order, as its PDF', async () => {
  const word = wordText(await buildFreeEvaluationDocx(ROWS))
  const pdf = bare((await extractText(await getDocumentProxy(new Uint8Array(await buildFreeEvaluationPdf(ROWS))), { mergePages: true })).text as string)
  assert.equal(word.filter((t) => t === EDITABLE_COPY_NOTICE).length, 1, 'the editable-copy notice, once, as on the packs')
  assert.equal(pdf, bare(word.join('').replace(EDITABLE_COPY_NOTICE, '')))
  for (const title of ['Free evaluation summary', 'Report it now', 'How the rules may apply']) assert.ok(word.includes(title), title)
})

test('W-3: the Word route reads the free evaluation with the same access check as its PDF', () => {
  const file = 'app/api/cases/[caseId]/free-evaluation/docx/route.ts'
  assert.ok(existsSync(file))
  const route = read(file)
  assert.match(route, /const access = await factsCaseAccess\(caseId\)\s*if \(access instanceof NextResponse\) return access/)
  assert.match(route, /await createUserClient\(\)/)
  assert.match(route, /Cache-Control": "no-store"/)
  assert.match(route, /buildFreeEvaluationDocx/)
})

test('W-3: the free evaluation buttons are "Download PDF" and "Download Word", as on the packs', () => {
  const view = read('components/state-machine/layer1/tier0-draft-view.tsx')
  assert.match(view, />\s*Download PDF\s*</)
  assert.match(view, />\s*Download Word\s*</)
  assert.match(view, /free-evaluation\/pdf/)
  assert.match(view, /free-evaluation\/docx/)
  assert.doesNotMatch(view, /Download your free evaluation/)
})

test('W-2: the approved wording, and where the button goes', () => {
  assert.equal(FACTS_BUTTON, 'Check or change your facts')
  assert.equal(packMadeFromFactsLine('3 March 2026'), 'Your pack was made from the facts you confirmed on 3 March 2026. Changing your facts now does not change this pack.')
  assert.equal(packFactsHref('case-1', 'bank'), '/app/case/case-1/facts?stage=bank')
  assert.equal(packFactsHref('case-1', 'fidrec'), '/app/case/case-1/facts?stage=fidrec')
})

test('W-2: both pack pages show the button and the line; the pack read includes the snapshot it was made from', () => {
  const dashboard = read(DASHBOARD)
  assert.match(dashboard, /<PackFactsLink[^>]*stage="fidrec"/)
  assert.match(dashboard, /<PackFactsLink[^>]*stage="bank"/)
  assert.match(read('hooks/state-machine/layer2/use-report-realtime.ts'), /fact_snapshot_id/)
})

test('W-4: with the FIDReC pack made, the bank pack shows as its downloads only', () => {
  assert.equal(bankSectionOnPage({ fidrecMade: true, bankMade: true }), 'downloads')
  assert.equal(bankSectionOnPage({ fidrecMade: false, bankMade: true }), 'full')
  assert.equal(bankSectionOnPage({ fidrecMade: true, bankMade: false }), null)
  assert.equal(bankSectionOnPage({ fidrecMade: false, bankMade: false }), null)
  assert.equal(BANK_PACK_DOWNLOADS_HEADING, 'Your Bank dispute pack')
  const actions = read('components/state-machine/facts/pack-page-actions.tsx')
  const downloads = actions.slice(actions.indexOf('export function BankPackDownloads'))
  assert.match(downloads, /Download PDF/)
  assert.match(downloads, /Download Word/)
  assert.doesNotMatch(downloads.slice(0, downloads.indexOf('\n}\n')), /Generated/)
  const dashboard = read(DASHBOARD)
  assert.match(dashboard, /bankSectionOnPage\(/)
  assert.match(dashboard, /<BankPackDownloads/)
})
