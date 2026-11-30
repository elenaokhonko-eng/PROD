import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { decodePDFRawStream, PDFArray, PDFDocument, type PDFRawStream, StandardFonts } from '@cantoo/pdf-lib'
import { partPageRanges } from '../../supabase/functions/_shared/read-parts'
import { cutPdf } from '../../supabase/functions/_shared/pdf-parts'

// C-1 (requirements 13, conditions of 12.33): a statement the bank protected, which opens with no password, is cut
// into parts like any other. Every file here is made up.

/** What each page draws, with its text, once any protection is off. */
async function drawn(bytes: Uint8Array) {
  const doc = await PDFDocument.load(bytes, { password: '' })
  return doc.getPages().map((page) => {
    const contents = page.node.Contents() as any
    const streams: any[] = contents instanceof PDFArray ? contents.asArray().map((ref: any) => doc.context.lookup(ref)) : [contents]
    return streams.map((stream) => Buffer.from(decodePDFRawStream(stream as PDFRawStream).decode()).toString('latin1')).join('')
  })
}
const hex = (text: string) => Buffer.from(text, 'latin1').toString('hex').toUpperCase()
const pageText = (page: number) => `Synthetic statement page ${page} payment ${page}0.25`

async function statement(protection?: { userPassword?: string; ownerPassword: string }) {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  for (let page = 1; page <= 7; page++) doc.addPage().drawText(pageText(page), { x: 40, y: 700, size: 12, font })
  if (protection) doc.encrypt({ ...protection, permissions: {} })
  return doc.save()
}

test('each part of a protected file holds the same text as those pages of the original, unprotected', async () => {
  const original = await statement({ ownerPassword: 'synthetic-owner' })
  assert.equal((await PDFDocument.load(original, { ignoreEncryption: true })).isEncrypted, true, 'the made-up file is protected')
  const { pageCount, parts } = await cutPdf(PDFDocument, original, partPageRanges)
  assert.equal(pageCount, 7)
  assert.deepEqual(parts.map((p) => p.pages), [3, 3, 1])
  const cut = (await Promise.all(parts.map((p) => drawn(p.bytes)))).flat()
  assert.deepEqual(cut, await drawn(original))
  cut.forEach((page, i) => assert.ok(page.includes(hex(pageText(i + 1))), `page ${i + 1}`))
  for (const part of parts) assert.equal((await PDFDocument.load(part.bytes, { ignoreEncryption: true })).isEncrypted, false)
})

test('an ordinary file is cut as before, and one that needs a real password is refused', async () => {
  assert.equal((await cutPdf(PDFDocument, await statement(), partPageRanges)).parts.length, 3)
  const locked = await statement({ userPassword: 'synthetic-secret', ownerPassword: 'synthetic-owner' })
  await assert.rejects(cutPdf(PDFDocument, locked, partPageRanges))
})

test('the library is pinned, used only to cut a customer’s file, and a refusal shows the approved sentence', () => {
  const edge = readFileSync('supabase/functions/evidence_processed_v2/index.ts', 'utf8')
  assert.match(edge, /from "npm:@cantoo\/pdf-lib@2\.11\.1"/)
  assert.doesNotMatch(edge, /npm:pdf-lib@/)
  assert.match(edge, /cutPdf\(PDFDocument, bytes, partPageRanges\)/)
  const project = JSON.parse(readFileSync('package.json', 'utf8'))
  assert.equal(project.devDependencies['@cantoo/pdf-lib'], '2.11.1')
  assert.match(project.dependencies['pdf-lib'], /1\.17/, 'pack PDFs keep the present library')
  assert.match(readFileSync('components/state-machine/layer1/evidence-upload-panel.tsx', 'utf8'), /APPROVED\.unreadableFile/)
})
