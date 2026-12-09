// U-13 (requirements section 15.4): fails while any clause or statement a section can cite is missing from the seeded
// verified corpus for a date it can be read for. It is meant to fail until the corpus is complete.

import assert from 'node:assert/strict'
import test from 'node:test'

import { createFakeClauseProvider, type ClauseProvider } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { buildFidrecUpdate } from '../../supabase/functions/_shared/facts/update/assemble.ts'
import { readNotInUse, readStatements } from '../../scripts/standards/seeds.ts'
import { citableClauseKeys, coverageSql, EARLIEST_EVENT_DATE, findGaps, readManifests, requiredTermRequests, requirements, seededCorpus, unconfirmedTermRequests } from '../../scripts/standards/coverage.ts'
import { evidenceIndex, GENERATED_ON, snapshotFacts } from './fidrec-pack-update-cases.ts'
import { FIDREC_UPDATE_CASES } from '../fixtures/fidrec-update/index.ts'

const TODAY = new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 10)

test('the list of what can be cited is complete: no section reads a key that is not on it', async () => {
  const clauses = new Set(citableClauseKeys())
  const statements = new Set(requirements(TODAY).filter((r) => r.kind === 'statement').map((r) => r.key))
  const asked = new Set<string>()
  const real = createFakeClauseProvider(seededCorpus())
  const recording: ClauseProvider = {
    ...real,
    getClauseAsOf: (key, date) => (asked.add(`clause ${key}`), real.getClauseAsOf(key, date)),
    getNearestClause: (key, date) => (asked.add(`clause ${key}`), real.getNearestClause(key, date)),
    getStatementAsOf: (key, date) => (asked.add(`statement ${key}`), real.getStatementAsOf(key, date)),
  }
  for (const c of FIDREC_UPDATE_CASES) {
    await buildFidrecUpdate({
      facts: snapshotFacts(c), evidenceIndex: evidenceIndex(c), institutionCode: null, ipLocations: [], provider: recording,
      generatedOn: GENERATED_ON, firstClauseNumber: 1,
    })
  }
  assert.ok(asked.size > 20, 'the cases exercise the reads')
  const unlisted = [...asked].filter((a) => {
    const [kind, key] = a.split(' ')
    return !(kind === 'clause' ? clauses : statements).has(key)
  })
  assert.deepEqual(unlisted, [])
})

test('the query for an environment’s database only reads, and asks for the same requirements', () => {
  const sql = coverageSql(TODAY)
  assert.doesNotMatch(sql, /\b(insert|update|delete|alter|create|drop|grant|truncate)\b/i)
  for (const r of requirements(TODAY)) assert.ok(sql.includes(`'${r.key}'`), r.key)
})

test('a database that holds none of the bank term requests does not pass them', () => {
  const sql = coverageSql(TODAY)
  const requests = requiredTermRequests()
  assert.ok(requests.length > 0)
  // Every request the repository holds is asked for by name: an empty table is a gap, not a pass.
  for (const r of requests) assert.ok(sql.includes(`('${r.institution}', '${r.product}', '${r.purpose}')`), `${r.institution}/${r.product}/${r.purpose}`)
  assert.match(sql, /NOT EXISTS \(SELECT 1 FROM public\.institution_term_requests/)
})

// A request is confirmed by a person's record (supabase/standards/confirmations); the seed files never carry it.
test('a bank term request confirmed in a recorded confirmation is not counted as unconfirmed', () => {
  const [first] = unconfirmedTermRequests(undefined, { terms: [] })
  assert.ok(first)
  const name = (r: { institution: string; product: string; purpose: string }) => `${r.institution}/${r.product}/${r.purpose}`
  const after = unconfirmedTermRequests(undefined, { terms: [{ institution: first.institution, product: first.product, purpose: first.purpose }] })
  assert.ok(!after.some((r) => name(r) === name(first)), name(first))
  assert.equal(after.length, unconfirmedTermRequests(undefined, { terms: [] }).length - 1)
})

// The pack reads a bank's own clauses only from a verified version in force on the date (institution-terms.ts), so a
// confirmed request whose clauses are not held on a date prints "not held" there.
test('the clauses a required bank term request reads are required on every date', () => {
  const clauses = (plan?: Parameters<typeof requirements>[2]) =>
    new Set(requirements(TODAY, undefined, plan).filter((r) => r.kind === 'clause').map((r) => r.key))
  // Named in the request itself.
  for (const key of ['dbs.wallet_provisioning/important', 'dbs.wallet_provisioning/enable-control']) assert.ok(clauses({ terms: [] }).has(key), key)
  // Named by the person who confirmed it; a request read by tags names none until then.
  assert.ok(!clauses({ terms: [] }).has('dbs.accounts/b.15'))
  assert.ok(clauses({ terms: [{ institution: 'dbs', product: 'account', purpose: 'fault_definition', clauseKeys: ['dbs.accounts/b.15'] }] }).has('dbs.accounts/b.15'))
  // Not for a bank set aside for the first release.
  assert.ok(![...clauses({ terms: [] })].some((k) => k.startsWith('ocbc.') || k.startsWith('uob.')))
})

// Elena, 9 Dec 2026: DBS is checked from its first version held, as the card schemes are. The debit card terms are in
// force from 31 October 2020, the date she set (approvals Part 13, S-5), before the earliest event date checked.
test('DBS terms are checked from the first version held, never before the earliest event date', () => {
  const keys = ['dbs.accounts/b.15', 'dbs.credit_card_agreement/3', 'dbs.electronic_services/5', 'dbs.debit_card_agreement/3']
  const plan = { terms: [{ institution: 'dbs', product: 'account', purpose: 'fault_definition', clauseKeys: keys }] }
  const from = new Map(requirements(TODAY, undefined, plan).map((r) => [r.key, r.from]))
  assert.equal(from.get('dbs.accounts/b.15'), '2025-07-28')
  assert.equal(from.get('dbs.credit_card_agreement/3'), '2025-05-01')
  assert.equal(from.get('dbs.electronic_services/5'), '2024-12-17')
  assert.equal(from.get('dbs.wallet_provisioning/important'), '2025-06-13')
  assert.equal(from.get('dbs.debit_card_agreement/3'), EARLIEST_EVENT_DATE)
})

test('U-13: nothing any section can cite is missing from the seeded verified corpus, on any date it can be read for', async () => {
  const gaps = await findGaps(createFakeClauseProvider(seededCorpus()), TODAY)
  const terms = unconfirmedTermRequests()
  assert.deepEqual(
    gaps.map((g) => `${g.kind} ${g.key}`),
    [],
    `${gaps.length} clauses or statements have dates with nothing to read; run scripts/standards/check-coverage.ts for the dates`,
  )
  assert.equal(terms.length, 0, `${terms.length} bank term requests are not confirmed`)
})

// Set aside by the platform (supabase/standards/not-in-use.json): no section reads these statements, so they are not
// a gap. visa.parties and visa.resolve, 1 Dec 2026.
test('a statement set aside as not in use is not required', () => {
  const required = new Set(requirements(TODAY).filter((r) => r.kind === 'statement').map((r) => r.key))
  const setAside = readNotInUse().statements ?? []
  assert.ok(setAside.length > 0)
  for (const s of setAside) assert.ok(!required.has(s.statement_key), s.statement_key)
})

// Requirements 15.11, accepted defects 1 and 2 (Elena, 8 Dec 2026, 23:42).
test('the card schemes are checked from their first editions held: Mastercard 13 May 2025, Visa 7 June 2025', () => {
  const firstHeld = (doc: string) => readManifests().filter((m) => m.manifest.document.document_key === doc).map((m) => m.manifest.version.effective_from!).sort()[0]
  assert.equal(firstHeld('mastercard.chargeback_guide'), '2025-05-13')
  assert.equal(firstHeld('visa.core_rules'), '2025-06-07')
  const statements = new Map(readStatements().map((s) => [s.statement_key, s.clause_keys]))
  const docs = (r: { kind: string; key: string }) => r.kind === 'clause' ? [r.key.split('/')[0]] : (statements.get(r.key) ?? []).map((k) => k.split('/')[0])
  const scheme = requirements(TODAY).filter((r) => docs(r).some((d) => d === 'visa.core_rules' || d === 'mastercard.chargeback_guide'))
  assert.ok(scheme.length > 20)
  for (const r of scheme) assert.equal(r.from, docs(r).includes('visa.core_rules') ? '2025-06-07' : '2025-05-13', `${r.kind} ${r.key}`)
})

test('FSM-N13 is set aside: not required, though the payment institution route still reads it', () => {
  assert.ok(citableClauseKeys().includes('mas.fsm-n13'))
  assert.ok(!requirements(TODAY).some((r) => r.key === 'mas.fsm-n13' || r.key.startsWith('mas.fsm-n13/') || r.key.startsWith('mas.fsm-n14')))
})

// Set aside by the platform on 1 Dec 2026 (supabase/standards/not-in-use.json): no section reads these requests.
test('a bank term request set aside as not in use is not required', () => {
  const setAside = readNotInUse().term_requests ?? []
  assert.ok(setAside.length > 0)
  const required = new Set(requiredTermRequests().map((r) => `${r.institution}/${r.product}/${r.purpose}`))
  for (const r of setAside) assert.ok(!required.has(`${r.institution}/${r.product}/${r.purpose}`), `${r.institution}/${r.product}/${r.purpose}`)
})

// Requirements 15.11, accepted defect 3 (Elena, 9 Dec 2026, 00:15): OCBC's and UOB's own terms are set aside for the
// first release. DBS is not: Elena reviews its rows.
test('OCBC and UOB term requests are set aside for the first release; DBS stays required', () => {
  const required = requiredTermRequests().map((r) => r.institution)
  assert.ok(!required.includes('ocbc') && !required.includes('uob'))
  assert.ok(required.includes('dbs'))
  assert.match(coverageSql(TODAY), /\('dbs', /)
  assert.doesNotMatch(coverageSql(TODAY), /\('(ocbc|uob)', /)
})
