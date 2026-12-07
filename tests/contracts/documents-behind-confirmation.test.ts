import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

// Requirements 12.67 (gate run 47685389763, 7 Dec 2026): a confirmed set of facts stays current only while the same
// documents stand behind it. Removing a statement that changed no fact value or label left the evaluation saying
// "Shown by your bank statement (uploaded)" and not marked out of date. The fact values alone cannot show this.

test('the documents behind a fact check are the source keys of its document candidates, once each, in order', async () => {
  const { documentKeys } = await import('../../lib/server/facts/documents-behind')
  const rows = [
    { source_type: 'story', source_ref: { sourceKey: 'story:s1' } },
    { source_type: 'document', source_ref: { sourceKey: 'document:content:b' } },
    { source_type: 'answer', source_ref: { sourceKey: 'answer:r1' } },
    { source_type: 'document', source_ref: { sourceKey: 'document:content:a' } },
    { source_type: 'document', source_ref: { sourceKey: 'document:content:b' } },
    { source_type: 'document', source_ref: null },
  ]
  assert.deepEqual(documentKeys(rows), ['document:content:a', 'document:content:b'])
  assert.deepEqual(documentKeys([]), [])
})

test('a removed, added, re-read or newly marked document makes the confirmed set out of date', async () => {
  const { sameDocuments } = await import('../../lib/server/facts/documents-behind')
  const confirmed = ['document:content:a', 'document:content:b']
  assert.equal(sameDocuments(confirmed, ['document:content:a', 'document:content:b']), true)
  assert.equal(sameDocuments(confirmed, ['document:content:a']), false, 'a document removed')
  assert.equal(sameDocuments(confirmed, [...confirmed, 'document:content:c']), false, 'a document added')
  assert.equal(sameDocuments(confirmed, ['document:content:a', 'document:content:b2']), false, 'a document read again')
  assert.equal(sameDocuments(confirmed, ['document:content:a', 'document:content:b:marked:police_report']), false, 'a document marked')
  assert.equal(sameDocuments([], []), true)
})

test('the facts view, a new confirmation and generation all compare the documents as well as the facts', () => {
  const service = readFileSync('lib/server/facts/facts-service.ts', 'utf8')
  // The confirmed set keeps the fact check it came from, so its documents can be compared without a new column.
  assert.match(service, /\.select\("id, hash, facts, run_id, created_at"\)/)
  // 1. The confirm screen: "unchanged" needs the same facts and the same documents.
  assert.match(service, /const unchanged = Boolean\(\s*latest &&\s*!snapshot\.blocks\.length &&\s*\(await snapshotHash\(snapshot\.facts\)\) === latest\.hash &&\s*\(await sameDocumentsBehind\(service, latest\.run_id, runId\)\),?\s*\)/)
  // 2. Confirming again after a change of documents stores a new set rather than reusing the old one.
  assert.match(service, /if \(latest\?\.hash === hash && \(await sameDocumentsBehind\(service, latest\.run_id, runId\)\)\) return \{ ok: true, snapshotId: latest\.id, unchanged: true \}/)
  // 3. Generation refuses a confirmed set whose documents have changed.
  assert.match(service, /if \(current\.blocks\.length \|\| \(await snapshotHash\(current\.facts\)\) !== latest\.hash\) return null\s*if \(!\(await sameDocumentsBehind\(service, latest\.run_id, runId\)\)\) return null/)
})
