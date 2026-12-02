// C-2 (approved 1 Dec 2026, DBS only) and C-3: a bank term request is confirmed (what the terms say, with the hashes of
// the clauses read), then reviewed for each version of its document. A version with an unreviewed request is refused,
// and a record that no longer matches its hashes is refused. Synthetic bank, documents, wording and reviewer only.
// Set STANDARDS_TEST_PSQL to a psql command for a local database to also apply the SQL there. The command needs -q:
// without it psql prints its own messages into the output the tests read.

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import test from 'node:test'
import { buildConfirmSql } from '../../scripts/standards/confirm-sql.ts'
import {
  clausesSha256, type ConfirmationFile, describePlan, type NamedManifest, planConfirmations, termRequestSha256,
} from '../../scripts/standards/confirmations.ts'
import type { Manifest } from '../../scripts/standards/manifest.ts'
import { buildSeedSql, readTermRequests, type SeedTermRequest } from '../../scripts/standards/seeds.ts'
import { sha256Hex } from '../../scripts/standards/segment.ts'
import { buildLoadSql, sqlLiteral } from '../../scripts/standards/sql.ts'

type File = ConfirmationFile & { file: string }

const BY = 'Synthetic reviewer'
const AT = '2026-11-25T10:00:00+08:00'

function world(tag = 'x') {
  const key = `test.terms-${tag}`
  // A bank code allows letters, digits and underscores only (standard_institutions_code_check).
  const institution = `testbank_${tag}`
  const texts = {
    v1: { a: 'A synthetic duty to take care.', b: 'A second synthetic clause.' },
    v2: { a: 'A synthetic duty to take care.', b: 'A second synthetic clause, reworded.' },
    v3: { a: 'A synthetic duty to take care, reworded.', b: 'A second synthetic clause, reworded.' },
  }
  type Label = keyof typeof texts
  const manifest = (label: Label, from: string): Manifest => ({
    document: {
      document_key: key, title: 'Synthetic account terms', publisher: 'Synthetic bank', binding_level: 'contract',
      applies_to: ['bank'], instrument_scope: ['account_transfer'], institution, card_scheme: null,
      canonical_url: 'https://example.test/terms',
    },
    version: {
      version_label: label, effective_from: from, issued_on: from, retrieved_at: '2026-11-24T00:00:00Z',
      source_url: `https://example.test/${label}.pdf`, snapshot_path: `${key}/${label}/terms.pdf`,
      content_sha256: sha256Hex(`${key} ${label}`), provenance: 'publisher_site', coverage: 'full',
    },
    extraction: { format: 'pdf', extractor: 'synthetic', remove: [] },
    markers: [],
    clauses: (['a', 'b'] as const).map((ref) => ({
      clause_key: `${key}/${ref}`, clause_ref: ref, heading_path: ['Duties'], tags: [], instrument_scope: null,
      effective_from_override: null, pages: [1], text_sha256: sha256Hex(texts[label][ref]),
    })),
  })
  const manifests: NamedManifest[] = (['v1', 'v2', 'v3'] as const).map((label, i) => ({
    file: `${key}.${label}.json`, manifest: manifest(label, `202${4 + i}-01-01`),
  }))
  const request = (purpose: string): SeedTermRequest => ({
    institution, product: 'account', purpose: purpose as SeedTermRequest['purpose'], document_key: key,
    selector: { tags: ['customer_security_duty'] }, quote_mode: 'quote', term_outcome: null, term: null, confirmed_by: null, confirmed_at: null,
  })
  const requests = [request('customer_security_duty'), request('dispute_chargeback')]
  const read = (i: number, ref: 'a' | 'b') => ({
    manifest: manifests[i].file, clause_key: `${key}/${ref}`, text_sha256: manifests[i].manifest.clauses.find((c) => c.clause_ref === ref)!.text_sha256,
  })
  const confirm = (r: SeedTermRequest, outcome: 'defines' | 'uses_undefined' | 'not_used', term: string | null, clauses: ReturnType<typeof read>[]) => ({
    institution: r.institution, product: r.product, purpose: r.purpose, request_sha256: termRequestSha256(r), outcome, term, clauses,
  })
  const review = (i: number, r: SeedTermRequest) => ({
    manifest: manifests[i].file, institution: r.institution, product: r.product, purpose: r.purpose,
    clauses_sha256: clausesSha256(manifests[i].manifest), outcome: 'unchanged' as const,
  })
  const version = (i: number) => ({
    manifest: manifests[i].file, content_sha256: manifests[i].manifest.version.content_sha256,
    clauses_sha256: clausesSha256(manifests[i].manifest),
  })
  const cut = (i: number) => manifests[i].manifest.clauses.map((c) => ({
    clause_key: c.clause_key, text: texts[(['v1', 'v2', 'v3'] as const)[i]][c.clause_ref as 'a' | 'b'], text_sha256: c.text_sha256, pages: [1],
  }))
  const id = (r: SeedTermRequest) => `term request ${r.institution}/${r.product}/${r.purpose}`
  const plan = (files: File[]) => planConfirmations({ files, manifests, statements: [], citations: [], termRequests: requests })
  return { key, institution, manifests, requests, read, confirm, review, version, cut, id, plan }
}

const file = (name: string, body: Partial<ConfirmationFile>): File => ({ file: name, by: BY, at: AT, ...body })

/** Both requests confirmed: the first on clause a; the second found no clause. */
function confirmed(w: ReturnType<typeof world>) {
  const [duty, dispute] = w.requests
  return [w.confirm(duty, 'uses_undefined', 'care', [w.read(0, 'a')]), w.confirm(dispute, 'not_used', null, [])]
}

test('a bank version with an unreviewed term request is refused', () => {
  const w = world()
  const plan = w.plan([file('a.json', { versions: [w.version(0)] })])
  assert.deepEqual(plan.errors, [])
  assert.deepEqual(plan.versions[0].waitingOn, w.requests.map(w.id))
  assert.equal(buildConfirmSql(plan), null)
})

test('a review counts only for a confirmed request', () => {
  const w = world()
  const plan = w.plan([file('a.json', { versions: [w.version(0)], term_reviews: w.requests.map((r) => w.review(0, r)) })])
  assert.deepEqual(plan.versions[0].waitingOn, w.requests.map((r) => `${w.id(r)} (not confirmed)`))
  assert.equal(buildConfirmSql(plan), null)
})

test('confirmed and reviewed, a version is ready: the request is written first, then its review, then the version', () => {
  const w = world()
  const plan = w.plan([file('a.json', {
    versions: [w.version(0)], term_confirmations: confirmed(w), term_reviews: w.requests.map((r) => w.review(0, r)),
  })])
  assert.deepEqual(plan.errors, [])
  assert.deepEqual(plan.stale, [])
  assert.deepEqual(plan.versions[0].waitingOn, [])
  assert.deepEqual(plan.terms.map((t) => [t.purpose, t.outcome, t.term, t.clauseKeys]), [
    ['customer_security_duty', 'uses_undefined', 'care', [`${w.key}/a`]],
    ['dispute_chargeback', 'not_used', null, []],
  ])
  const sql = buildConfirmSql(plan)!
  const at = (needle: RegExp) => sql.search(needle)
  assert.ok(at(/UPDATE public\.institution_term_requests/) >= 0)
  assert.ok(at(/UPDATE public\.institution_term_requests/) < at(/INSERT INTO public\.standard_dependant_reviews AS r \(version_id, term_request_id/))
  assert.ok(at(/INSERT INTO public\.standard_dependant_reviews AS r \(version_id, term_request_id/) < at(/SET status = 'verified'/))
  // The confirmed clauses become the request's selector; where none was found the selector is left alone.
  assert.equal((sql.match(/selector = jsonb_build_object\('clause_keys'/g) ?? []).length, 1)
  assert.doesNotMatch(sql, /now\(\)/)
  assert.match(describePlan(plan), new RegExp(`READY {2}${w.id(w.requests[0])}: confirmed by ${BY}`))
})

test('a later version waits on a request only where it changes the clauses that request was confirmed on', () => {
  const w = world()
  const [duty, dispute] = w.requests
  const plan = w.plan([file('a.json', {
    versions: [w.version(0), w.version(1), w.version(2)], term_confirmations: confirmed(w), term_reviews: w.requests.map((r) => w.review(0, r)),
  })])
  // v2 changes clause b only: the request confirmed on clause a is not asked again; the one with no clause is.
  assert.deepEqual(plan.versions[1].waitingOn, [w.id(dispute)])
  assert.deepEqual(plan.versions[2].waitingOn, [w.id(duty), w.id(dispute)])
})

test('a record that no longer matches its hashes is refused', () => {
  const w = world()
  const [duty] = w.requests
  const files = [file('a.json', { versions: [w.version(0)], term_confirmations: confirmed(w), term_reviews: w.requests.map((r) => w.review(0, r)) })]

  // The clause read, and so the version, changes after the record was made.
  w.manifests[0].manifest.clauses[0].text_sha256 = sha256Hex('A different duty.')
  const changed = w.plan(files)
  assert.equal(changed.stale.filter((s) => /clause .* has changed since it was read/.test(s)).length, 1)
  assert.equal(changed.stale.filter((s) => /the manifest has changed since/.test(s)).length, 3)
  assert.deepEqual(changed.terms.map((t) => t.purpose), ['dispute_chargeback'])

  // The request itself is edited after it was confirmed.
  const other = world('y')
  const records = [file('a.json', { term_confirmations: confirmed(other) })]
  other.requests[0] = { ...other.requests[0], selector: { tags: ['liability_unauthorised'] } }
  const edited = other.plan(records)
  assert.match(edited.stale.join('\n'), new RegExp(`${other.id(duty).replace(duty.institution, other.institution)}: the request has changed since it was confirmed`))
  assert.deepEqual(edited.terms.map((t) => t.purpose), ['dispute_chargeback'])
})

test('malformed term records stop everything', () => {
  const w = world()
  const [duty] = w.requests
  const bad = (body: Partial<ConfirmationFile>) => w.plan([file('a.json', body)]).errors.join('\n')
  assert.match(bad({ term_confirmations: [w.confirm(duty, 'defines', null, [w.read(0, 'a')])] }), /term is required unless the outcome is not_used/)
  assert.match(bad({ term_confirmations: [w.confirm(duty, 'defines', 'care', [])] }), /names no clause that was read/)
  assert.match(bad({ term_confirmations: [{ ...w.confirm(duty, 'not_used', null, []), outcome: 'maybe' as never }] }), /outcome must be one of/)
  assert.match(bad({ term_confirmations: [w.confirm(duty, 'not_used', null, []), w.confirm(duty, 'uses_undefined', 'care', [w.read(0, 'a')])] }), /confirmed twice/)
  const wallet = { ...duty, purpose: 'wallet_provisioning' as const, selector: { clause_keys: [`${w.key}/a`] } }
  const plan = planConfirmations({
    files: [file('a.json', { term_confirmations: [w.confirm(wallet, 'not_used', null, [w.read(0, 'a')])] })],
    manifests: w.manifests, statements: [], citations: [], termRequests: [wallet],
  })
  assert.match(plan.errors.join('\n'), /wallet_waiting_period_stated and wallet_authentication_required are required/)
})

test('the seed step loads DBS term requests only, and never changes a confirmed one', () => {
  const all = readTermRequests()
  assert.equal(all.filter((r) => r.institution === 'dbs').length, 24)
  const sql = buildSeedSql({ institutions: [], statements: [], citations: [], termRequests: all })
  assert.match(sql, /INSERT INTO public\.institution_term_requests/)
  assert.match(sql, /'dbs', 'account', 'fault_definition'/)
  assert.doesNotMatch(sql, /'ocbc', '|'uob', '/)
  assert.match(sql, /t\.confirmed_at IS NULL/)
})

test('against a database: refused while unreviewed, then confirmed, reviewed and verified, and a second run changes nothing', { skip: !process.env.STANDARDS_TEST_PSQL }, () => {
  const psql = process.env.STANDARDS_TEST_PSQL as string
  const run = (input: string) => spawnSync(psql, { shell: true, input, encoding: 'utf8' })
  const ok = (input: string) => {
    const r = run(input)
    assert.equal(r.status, 0, r.stderr)
    return r
  }
  const one = (query: string) => ok(`\\pset format unaligned\n\\pset tuples_only on\n${query}`).stdout.trim().split('\n').pop() ?? ''
  const w = world(randomBytes(4).toString('hex'))
  const seed = buildSeedSql({
    institutions: [{ code: w.institution, name: `Synthetic ${w.institution}`, type: 'bank', aliases: [] }],
    statements: [], citations: [], termRequests: w.requests, termInstitutions: [w.institution],
  })

  // The real order: seed (the institution), load the document, seed again (its requests wait for the document).
  const requestCount = () => one(`SELECT count(*) FROM public.institution_term_requests WHERE institution = ${sqlLiteral(w.institution)};`)
  ok(seed)
  assert.equal(requestCount(), '0')
  ok(buildLoadSql(w.manifests[0].manifest, w.cut(0), `supabase/standards/manifests/${w.manifests[0].file}`))
  ok(seed)
  assert.equal(requestCount(), '2')
  const verify = `\\set ON_ERROR_STOP on
    UPDATE public.standard_document_versions SET status = 'verified', verified_by = 'x', verified_at = now()
    WHERE document_id = (SELECT id FROM public.standard_documents WHERE document_key = ${sqlLiteral(w.key)});`
  const refused = run(verify)
  assert.notEqual(refused.status, 0)
  assert.match(refused.stderr, /standard_version_dependants_unreviewed/)
  for (const r of w.requests) assert.ok(refused.stderr.includes(w.id(r)), refused.stderr)

  const records = file('a.json', { versions: [w.version(0)], term_confirmations: confirmed(w), term_reviews: w.requests.map((r) => w.review(0, r)) })
  const sql = buildConfirmSql(w.plan([records]))!
  ok(sql)
  const state = () => one(`SELECT string_agg(x, ' | ' ORDER BY x) FROM (
      SELECT 'request ' || t.purpose || ' ' || COALESCE(t.term_outcome, '-') || ' ' || COALESCE(t.term, '-') || ' ' || t.selector::text || ' ' || COALESCE(t.confirmed_by, '-') AS x
      FROM public.institution_term_requests t WHERE t.institution = ${sqlLiteral(w.institution)}
      UNION ALL SELECT 'version ' || v.status FROM public.standard_document_versions v JOIN public.standard_documents d ON d.id = v.document_id WHERE d.document_key = ${sqlLiteral(w.key)}
      UNION ALL SELECT 'reviews ' || count(*) FROM public.standard_dependant_reviews r
      JOIN public.standard_document_versions v ON v.id = r.version_id JOIN public.standard_documents d ON d.id = v.document_id WHERE d.document_key = ${sqlLiteral(w.key)}) t`)
  const after = state()
  assert.equal(after, [
    `request customer_security_duty uses_undefined care {"clause_keys": ["${w.key}/a"]} ${BY}`,
    `request dispute_chargeback not_used - {"tags": ["customer_security_duty"]} ${BY}`,
    'reviews 2',
    'version verified',
  ].join(' | '))
  // Seeding and applying again change nothing: the confirmed request keeps its clauses.
  ok(seed)
  const again = ok(sql)
  assert.doesNotMatch(again.stderr, /NOTICE|ERROR/)
  assert.equal(state(), after)
})
