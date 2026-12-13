// U-7, approvals Part 6, C-1 and C-3 (approved by Elena, 1 Dec 2026): the seed step loads the card scheme statements
// as drafts; a statement counts for an edition only where its review against that edition is recorded; a record that no
// longer matches its hashes is refused; one sheet per edition sets each statement beside its clauses. The database
// side is scripts/sql/tests/test_standards_scheme_statement_reviews.sql. Synthetic documents and statements only.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { buildConfirmSql } from '../../scripts/standards/confirm-sql.ts'
import { type ConfirmationFile, planConfirmations, statementTextSha256, clausesSha256, type NamedManifest } from '../../scripts/standards/confirmations.ts'
import type { Manifest } from '../../scripts/standards/manifest.ts'
import { buildSeedSql, readStatements, type SeedStatement } from '../../scripts/standards/seeds.ts'
import { buildStatementSheet } from '../../scripts/standards/statement-sheet.ts'

test('the seed step reads the card scheme statements, as drafts', () => {
  const scheme = readStatements().filter((s) => s.framework === 'scheme')
  assert.equal(scheme.length, 14)
  assert.equal(scheme.filter((s) => s.statement_key.startsWith('visa.')).length, 9)
  assert.equal(scheme.filter((s) => s.statement_key.startsWith('mc.')).length, 5)
  const sql = buildSeedSql({ institutions: [], statements: scheme, citations: [] })
  for (const s of scheme) assert.ok(sql.includes(`'${s.statement_key}'`), s.statement_key)
  assert.doesNotMatch(sql, /'approved'/)
})

const edition = (n: number, from: string): NamedManifest => ({
  file: `test.scheme.${from}.json`,
  manifest: {
    document: { document_key: 'test.scheme', title: 'Synthetic scheme rules', publisher: 'Synthetic scheme', binding_level: 'scheme_rule', applies_to: ['card_issuer'], instrument_scope: ['sg_card'], institution: null, card_scheme: 'visa', canonical_url: null },
    version: { version_label: `edition ${n}`, effective_from: from, issued_on: from, retrieved_at: '2026-11-24T00:00:00Z', source_url: 'https://example.test/s.pdf', snapshot_path: `test/${n}.pdf`, content_sha256: String(n).repeat(64), provenance: 'publisher_site', coverage: 'selected_sections' },
    extraction: { format: 'pdf', extractor: 'synthetic', remove: [] },
    markers: [],
    // Word for word the same in both editions.
    clauses: [{ clause_key: 'test.scheme/1.1', clause_ref: '1.1', heading_path: [], tags: [], instrument_scope: null, effective_from_override: null, pages: [1], text_sha256: 'a'.repeat(64) }],
  } as unknown as Manifest,
})
const manifests = [edition(1, '2025-01-01'), edition(2, '2025-07-01')]
const statement = (revision = 1, text = 'Synthetic scheme statement.'): SeedStatement => ({ statement_key: 'test.scheme.condition', revision, framework: 'scheme', applies_to_instrument: ['sg_card'], text, clause_keys: ['test.scheme/1.1'], exclusion_clause_keys: [] })
const BY = 'Synthetic reviewer'
const AT = '2026-12-01T10:00:00+08:00'
const versions = manifests.map((m) => ({ manifest: m.file, content_sha256: m.manifest.version.content_sha256, clauses_sha256: clausesSha256(m.manifest) }))
const review = (manifest: NamedManifest, s = statement()) => ({ manifest: manifest.file, statement_key: s.statement_key, revision: s.revision, text_sha256: statementTextSha256(s.text), outcome: 'unchanged' as const })
const plan = (body: Partial<ConfirmationFile>, statements: SeedStatement[] = [statement()]) =>
  planConfirmations({ files: [{ file: 'a.json', by: BY, at: AT, ...body }], manifests, statements, citations: [] })

test('a scheme statement is waited on for every edition that holds its clauses, changed or not', () => {
  const none = plan({ versions })
  assert.deepEqual(none.versions.map((v) => v.waitingOn), [['statement test.scheme.condition r1'], ['statement test.scheme.condition r1']])
  const one = plan({ versions, statement_reviews: [review(manifests[0])] })
  assert.deepEqual(one.versions.map((v) => v.waitingOn.length), [0, 1])
  const both = plan({ versions, statement_reviews: manifests.map((m) => review(m)) })
  assert.deepEqual(both.versions.map((v) => v.waitingOn.length), [0, 0])
  assert.deepEqual(both.errors, [])
})

test('another statement is still waited on only for the clauses an edition changes', () => {
  const plain = { ...statement(), framework: 'eupg' }
  const reviewed = plan({ versions, statement_reviews: [review(manifests[0], plain)] }, [plain])
  // The second edition changes nothing the statement rests on.
  assert.deepEqual(reviewed.versions.map((v) => v.waitingOn.length), [0, 0])
})

test('a record that no longer matches its hashes is refused', () => {
  const stale = plan({ versions, statement_reviews: [review(manifests[0])] }, [statement(1, 'Synthetic scheme statement, reworded since.')])
  assert.equal(stale.stale.length, 1)
  assert.match(stale.stale[0], /wording has changed since it was reviewed/)
  const changed = plan({ versions: [{ ...versions[0], clauses_sha256: 'f'.repeat(64) }] })
  assert.match(changed.stale[0], /manifest has changed since it was confirmed/)
})

test('a review of a new revision is applied to an edition that is already verified', () => {
  const statements = [statement(), statement(2, 'Synthetic scheme statement, second wording.')]
  const sql = buildConfirmSql(plan({ versions: [versions[0]], statement_reviews: [review(manifests[0]), review(manifests[0], statements[1])] }, statements))!
  const verified = sql.slice(sql.indexOf("IF v_status = 'verified' THEN"), sql.indexOf('RETURN;'))
  assert.match(verified, /INSERT INTO public\.standard_dependant_reviews/)
  assert.match(verified, /s\.revision = 2/)
})

test('one sheet per edition: each statement beside the clauses it rests on, in that edition’s words', () => {
  const html = buildStatementSheet({ manifest: manifests[1].manifest, statements: [statement()], cut: [{ clause_key: 'test.scheme/1.1', text: 'Synthetic scheme condition <as held>.', text_sha256: 'a'.repeat(64), pages: [1] }] as never, generatedAt: '2026-12-01' })
  assert.match(html, /Synthetic scheme rules/)
  assert.match(html, /edition 2/)
  assert.match(html, /test\.scheme\.condition r1/)
  assert.match(html, /Synthetic scheme statement\./)
  assert.match(html, /Synthetic scheme condition &lt;as held&gt;\./)
  assert.match(html, /unchanged/)
})

test('the load step writes that sheet beside each card scheme edition’s verification sheet', () => {
  assert.match(readFileSync('scripts/standards/load.ts', 'utf8'), /buildStatementSheet\(/)
})
