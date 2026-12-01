import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { PDFDocument } from 'pdf-lib'
import { MAX_CASE_PAGES, sortSelection, UPLOAD_CASE_PAGES_MESSAGE } from '../../lib/upload-limits'
import { pagesHeld } from '../../lib/server/upload-pages'

// 150 pages in a case (requirements 12.31); the sentence was approved by Elena on 29 Nov 2026. Made-up files only.

test('the limit and its approved sentence', () => {
  assert.equal(MAX_CASE_PAGES, 150)
  assert.equal(UPLOAD_CASE_PAGES_MESSAGE, 'This file would take your case over 150 pages. Please upload only the pages that matter, as a separate file.')
})

test('in one selection, the file that would pass 150 pages is refused by name and the others are sent', () => {
  const file = (name: string, pages: number) => ({ name, pages, size: 1000 })
  const sorted = sortSelection([file('a.pdf', 30), file('b.pdf', 30), file('c.pdf', 30), file('d.pdf', 30), file('e.pdf', 29), file('over.pdf', 2), file('fits.pdf', 1)], 0, { max: 15, of: 'evaluation' })
  assert.deepEqual(sorted.send.map((f) => f.name), ['a.pdf', 'b.pdf', 'c.pdf', 'd.pdf', 'e.pdf', 'fits.pdf'])
  assert.deepEqual(sorted.refused, [{ name: 'over.pdf', fault: 'too_long', message: UPLOAD_CASE_PAGES_MESSAGE }])
})

test('pages already held: from the processed content, else counted from the stored file; an image is one', async () => {
  const doc = await PDFDocument.create()
  for (let i = 0; i < 4; i++) doc.addPage()
  const stored = await doc.save()
  const documents = [
    { mime_type: 'application/pdf', content_latest_id: 'c1', storage_bucket: 'b', storage_path: 'one.pdf', processing_status: 'ready' },
    { mime_type: 'application/pdf', content_latest_id: null, storage_bucket: 'b', storage_path: 'two.pdf', processing_status: 'processing' },
    { mime_type: 'image/png', content_latest_id: null, storage_bucket: 'b', storage_path: 'three.png', processing_status: 'ready' },
    { mime_type: 'application/pdf', content_latest_id: null, storage_bucket: 'b', storage_path: 'failed.pdf', processing_status: 'failed' },
  ]
  const downloads: string[] = []
  const service = {
    from: (table: string) => {
      const query: any = {
        select: () => query,
        eq: () => query,
        in: () => query,
        neq: () => query,
        then: (resolve: any) => resolve({ error: null, data: table === 'case_documents' ? documents.filter((d) => d.processing_status !== 'failed') : [{ id: 'c1', page_count: 17 }] }),
      }
      return query
    },
    storage: { from: () => ({ download: async (path: string) => (downloads.push(path), { data: new Blob([stored as BlobPart]), error: null }) }) },
  } as any
  assert.equal(await pagesHeld(service, 'case-1'), 17 + 4 + 1)
  assert.deepEqual(downloads, ['two.pdf'])
})

test('the server checks the total before storing and again after saving', () => {
  const route = readFileSync('app/api/evidence/upload/route.ts', 'utf8')
  assert.equal(route.match(/UPLOAD_CASE_PAGES_MESSAGE \}/g)?.length, 2)
  assert.match(route, /await pagesHeld\(supabaseService, caseId\)\) \+ newPages > MAX_CASE_PAGES/)
})
