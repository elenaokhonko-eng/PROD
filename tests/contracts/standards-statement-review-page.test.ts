// U-7 (Elena, 1 Dec 2026): one page for the card scheme statement reviews. One row per distinct pair of statement and
// clause wording, listing the editions that wording covers; where wording differs, the versions side by side with the
// differing words marked. Synthetic clauses and statements only.

import assert from 'node:assert/strict'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import { buildStatementReviewPage, isInside, markDifferences, statementWordings, type ReviewEdition } from '../../scripts/standards/statement-review-page.ts'
import type { SeedStatement } from '../../scripts/standards/seeds.ts'

const statement = (statement_key: string, keys: string[]): SeedStatement =>
  ({ statement_key, revision: 1, framework: 'scheme', applies_to_instrument: ['sg_card'], text: `Synthetic statement ${statement_key}.`, clause_keys: keys, exclusion_clause_keys: [] })
const edition = (label: string, from: string, clauses: Record<string, string>): ReviewEdition =>
  ({ document_key: 'test.scheme', title: 'Synthetic rules', version_label: label, effective_from: from, clauses: new Map(Object.entries(clauses)) })

const EDITIONS = [
  edition('edition 1', '2025-01-01', { 'test.scheme/1': 'A synthetic condition applies.', 'test.scheme/2': 'The limit is 120 days.' }),
  edition('edition 2', '2025-07-01', { 'test.scheme/1': 'A synthetic condition applies.', 'test.scheme/2': 'The limit is 90 days.' }),
  edition('edition 3', '2026-01-01', { 'test.scheme/1': 'A synthetic condition applies.', 'test.scheme/2': 'The limit is 90 days.' }),
]
const statements = [statement('test.same', ['test.scheme/1']), statement('test.changed', ['test.scheme/2'])]

test('one entry per distinct statement and wording, with the editions it covers', () => {
  const rows = statementWordings(statements, EDITIONS)
  assert.deepEqual(rows.map((r) => [r.statement.statement_key, r.variants.map((v) => v.editions)]), [
    ['test.same', [['edition 1', 'edition 2', 'edition 3']]],
    ['test.changed', [['edition 1'], ['edition 2', 'edition 3']]],
  ])
})

test('the differing words are marked, and only those', () => {
  assert.equal(markDifferences('The limit is 90 days.', 'The limit is 120 days.'), 'The limit is <mark>90</mark> days.')
  assert.equal(markDifferences('a <b> c', 'a <b> c'), 'a &lt;b&gt; c')
})

test('the page numbers each pair, and says how many pairs of statement and edition it saves', () => {
  const page = buildStatementReviewPage({ statements, editions: EDITIONS, generatedAt: '2026-12-01' })
  assert.deepEqual(page.counts, { rows: 3, pairs: 6, leftOut: 3 })
  assert.match(page.html, />1</)
  assert.match(page.html, />2a</)
  assert.match(page.html, />2b</)
  assert.match(page.html, /edition 2, edition 3/)
  assert.match(page.html, /<mark>120<\/mark>/)
  assert.match(page.html, /<mark>90<\/mark>/)
})

test('the page is never written inside the repo', () => {
  assert.equal(isInside(process.cwd(), 'docs/review.html'), true)
  assert.equal(isInside(process.cwd(), '../outside/review.html'), false)
  // An absolute path on whichever system runs this: a drive letter is a relative path on Linux.
  assert.equal(isInside(process.cwd(), join(tmpdir(), 'standards-review', 'review.html')), false)
})
