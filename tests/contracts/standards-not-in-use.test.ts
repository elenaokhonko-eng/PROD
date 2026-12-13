// "Not in use" (Elena, 1 Dec 2026): the platform sets aside the DBS term requests and the Visa statements that no pack
// reads. They are not loaded, nothing waits on them, and nothing can be recorded against them: the mark is not a
// person's review, and it is not "retired", which is a review answer.
// The database test needs STANDARDS_TEST_PSQL, a psql command (with -q) for a local database.

import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

import { buildConfirmSql } from '../../scripts/standards/confirm-sql.ts'
import {
  clausesSha256, type ConfirmationFile, describePlan, type NamedManifest, planConfirmations, statementTextSha256, termRequestSha256,
} from '../../scripts/standards/confirmations.ts'
import { type Manifest, readManifest } from '../../scripts/standards/manifest.ts'
import {
  buildSeedSql, MANIFEST_DIR, type NotInUse, readNotInUse, readStatements, readTermRequests, type SeedStatement, type SeedTermRequest,
} from '../../scripts/standards/seeds.ts'
import { buildStatementReviewPage } from '../../scripts/standards/statement-review-page.ts'

const BY = 'Synthetic reviewer'
const AT = '2026-12-01T10:00:00+08:00'

const manifest: NamedManifest = {
  file: 'test.terms.json',
  manifest: {
    document: { document_key: 'test.terms', title: 'Synthetic terms', publisher: 'Synthetic bank', binding_level: 'contract', applies_to: ['bank'], instrument_scope: ['account_transfer'], institution: 'testbank', card_scheme: null, canonical_url: null },
    version: { version_label: 'v1', effective_from: '2025-01-01', issued_on: '2025-01-01', retrieved_at: '2026-11-24T00:00:00Z', source_url: 'https://example.test/t.pdf', snapshot_path: 'test/t.pdf', content_sha256: 'c'.repeat(64), provenance: 'publisher_site', coverage: 'full' },
    extraction: { format: 'pdf', extractor: 'synthetic', remove: [] },
    markers: [],
    clauses: [{ clause_key: 'test.terms/a', clause_ref: 'a', heading_path: [], tags: [], instrument_scope: null, effective_from_override: null, pages: [1], text_sha256: 'a'.repeat(64) }],
  } as unknown as Manifest,
}
const request = (purpose: string): SeedTermRequest => ({
  institution: 'testbank', product: 'account', purpose: purpose as SeedTermRequest['purpose'], document_key: 'test.terms',
  selector: { tags: ['customer_security_duty'] }, quote_mode: 'quote', term_outcome: null, term: null, confirmed_by: null, confirmed_at: null,
})
const statement = (statement_key: string): SeedStatement =>
  ({ statement_key, revision: 1, framework: 'scheme', applies_to_instrument: ['sg_card'], text: `Synthetic statement ${statement_key}.`, clause_keys: ['test.terms/a'], exclusion_clause_keys: [] })

const requests = [request('fault_definition'), request('conclusive_evidence')]
const statements = [statement('test.printed'), statement('test.unprinted')]
const aside: NotInUse = {
  marked_by: 'platform', marked_on: '2026-12-01', reason: 'Synthetic: nothing reads it.',
  term_requests: [{ institution: 'testbank', product: 'account', purpose: 'conclusive_evidence' }],
  statements: [{ statement_key: 'test.unprinted', revision: 1 }],
}
const versions = [{ manifest: manifest.file, content_sha256: 'c'.repeat(64), clauses_sha256: clausesSha256(manifest.manifest) }]
const plan = (body: Partial<ConfirmationFile>, notInUse: NotInUse | undefined = aside) => planConfirmations({
  files: [{ file: 'a.json', by: BY, at: AT, ...body }], manifests: [manifest], statements, citations: [], termRequests: requests, notInUse,
})

const READ = [{ manifest: manifest.file, clause_key: 'test.terms/a', text_sha256: 'a'.repeat(64) }]
const confirm = (r: SeedTermRequest) => ({ institution: r.institution, product: r.product, purpose: r.purpose, request_sha256: termRequestSha256(r), outcome: 'uses_undefined' as const, term: 'care', clauses: READ })
const termReview = (r: SeedTermRequest) => ({ manifest: manifest.file, institution: r.institution, product: r.product, purpose: r.purpose, clauses_sha256: clausesSha256(manifest.manifest), outcome: 'unchanged' as const })
const statementReview = (s: SeedStatement) => ({ manifest: manifest.file, statement_key: s.statement_key, revision: 1, text_sha256: statementTextSha256(s.text), outcome: 'unchanged' as const })

test('a version does not wait on what is not in use, and nothing is recorded for it', () => {
  const result = plan({
    versions, term_confirmations: [confirm(requests[0])], term_reviews: [termReview(requests[0])], statement_reviews: [statementReview(statements[0])],
  })
  assert.deepEqual(result.errors, [])
  assert.deepEqual(result.versions[0].waitingOn, [])
  assert.deepEqual(result.versions[0].reviews.map((r) => r.id).sort(), ['test.printed', 'testbank/account/fault_definition'])
  const sql = buildConfirmSql(result)!
  assert.doesNotMatch(sql, /conclusive_evidence|test\.unprinted|retired'/)
  // The same records without the mark are still refused.
  assert.equal(plan({ versions, term_confirmations: [confirm(requests[0])], term_reviews: [termReview(requests[0])], statement_reviews: [statementReview(statements[0])] }, { ...aside, term_requests: [], statements: [] }).versions[0].waitingOn.length, 2)
})

test('the plan names what is not in use, as the platform’s mark and not as a review', () => {
  const text = describePlan(plan({}))
  assert.match(text, /NOT IN USE {2}term request testbank\/account\/conclusive_evidence: marked by the platform on 2026-12-01; no review recorded/)
  assert.match(text, /NOT IN USE {2}statement test\.unprinted r1: marked by the platform on 2026-12-01; no review recorded/)
  assert.match(text, /No confirmations recorded\./)
})

test('a record that answers something not in use stops everything', () => {
  const refused = (body: Partial<ConfirmationFile>) => {
    const result = plan(body)
    assert.equal(buildConfirmSql(result), null)
    return result.errors.join('\n')
  }
  assert.match(refused({ term_confirmations: [confirm(requests[1])] }), /conclusive_evidence is not in use: nothing can be recorded for it/)
  assert.match(refused({ term_reviews: [termReview(requests[1])] }), /conclusive_evidence is not in use/)
  assert.match(refused({ statement_reviews: [{ ...statementReview(statements[1]), outcome: 'retired' }] }), /test\.unprinted r1 is not in use/)
  assert.match(refused({ statements: [{ statement_key: 'test.unprinted', revision: 1, text_sha256: statementTextSha256(statements[1].text), clauses_as_of: '2026-12-01' }] }), /test\.unprinted r1 is not in use/)
})

test('the seed step does not load what is not in use', () => {
  const sql = buildSeedSql({ institutions: [], statements, citations: [], termRequests: requests, termInstitutions: ['testbank'], notInUse: aside })
  assert.match(sql, /'test\.printed'/)
  assert.match(sql, /'fault_definition'/)
  assert.doesNotMatch(sql, /test\.unprinted|conclusive_evidence/)
})

test('the register: 18 DBS term requests and the two Visa statements, marked by the platform', () => {
  const register = readNotInUse()
  assert.equal(register.marked_by, 'platform')
  assert.equal(register.marked_on, '2026-12-01')
  // Every DBS request except the two purposes a pack section reads.
  const unread = readTermRequests().filter((r) => r.institution === 'dbs' && r.purpose !== 'fault_definition' && r.purpose !== 'wallet_provisioning')
  const name = (r: { institution: string; product: string; purpose: string }) => `${r.institution}/${r.product}/${r.purpose}`
  assert.equal(unread.length, 18)
  assert.deepEqual(register.term_requests.map(name).sort(), unread.map(name).sort())
  assert.deepEqual(register.statements, [{ statement_key: 'visa.parties', revision: 1 }, { statement_key: 'visa.resolve', revision: 1 }])
  for (const s of register.statements) assert.ok(readStatements().some((x) => x.statement_key === s.statement_key && x.revision === s.revision))
  assert.doesNotMatch(JSON.stringify(register), /retired|outcome|reviewed_by|elena/i)
})

test('no pack section asks for a statement that is not in use', () => {
  const dir = 'supabase/functions/_shared/facts/rules'
  const code = readdirSync(dir).filter((f) => f.endsWith('.ts')).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n')
  // CARD_DISPUTE_CLAUSE_KEYS.visa.resolve is a clause of the rules, quoted from the document; not this statement.
  for (const s of readNotInUse().statements) assert.ok(!code.includes(`"${s.statement_key}"`), s.statement_key)
})

test('the real corpus: with the register, DBS and scheme versions wait only on what a pack can print', () => {
  const manifests = readdirSync(MANIFEST_DIR).filter((f) => f.endsWith('.json')).sort()
    .map((file) => ({ file, manifest: readManifest(join(MANIFEST_DIR, file)) }))
    .filter((m) => m.manifest.document.card_scheme || m.manifest.document.institution === 'dbs')
  const result = planConfirmations({
    files: [{ file: 'made-up.json', by: BY, at: AT, versions: manifests.map((m) => ({ manifest: m.file, content_sha256: m.manifest.version.content_sha256, clauses_sha256: clausesSha256(m.manifest) })) }],
    manifests, statements: readStatements(), citations: [], termRequests: readTermRequests(), notInUse: readNotInUse(),
  })
  const waits = result.versions.flatMap((v) => v.waitingOn)
  assert.ok(waits.length > 0)
  for (const w of waits) {
    assert.doesNotMatch(w, /customer_security_duty|liability_unauthorised|notification_deadline|dispute_chargeback|conclusive_evidence|visa\.parties|visa\.resolve/)
  }
})

test('the review page shows a statement not in use without asking for an answer, and keeps the row numbers', () => {
  const editions = [{ document_key: 'test.terms', title: 'Synthetic rules', version_label: 'v1', effective_from: '2025-01-01', clauses: new Map([['test.terms/a', 'A synthetic clause.']]) }]
  const page = buildStatementReviewPage({ statements, editions, generatedAt: '2026-12-01', notInUse: aside })
  assert.deepEqual(page.counts, { rows: 1, pairs: 2, leftOut: 0 })
  const second = page.html.slice(page.html.indexOf('test.unprinted'))
  assert.match(second, />2</)
  assert.match(second, /Not in use: no answer needed\./)
  assert.doesNotMatch(second, /retired ☐/)
})
