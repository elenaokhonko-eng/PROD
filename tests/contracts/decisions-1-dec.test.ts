// Elena's decisions of 1 Dec 2026: an attempted payment is never treated as verified or as approved; "MAS notices" is
// left out where nothing is set beside the records; the FIDReC checklist on screen speaks to "you". Synthetic values only.

import assert from 'node:assert/strict'
import test from 'node:test'

import { assembleFidrecPack, fidrecPackFallback, fidrecRouteFromFacts } from '../../supabase/functions/_shared/facts/fidrec-pack.ts'
import { CREDIT_BUREAU_REPORT_SUGGESTION, CREDIT_BUREAU_REPORT_SUGGESTION_PACK, POLICE_REPLY_SUGGESTION } from '../../supabase/functions/_shared/facts/free-sections.ts'
import { buildCardDisputeComparison, CARD_DISPUTE_CLAUSE_KEYS } from '../../supabase/functions/_shared/facts/rules/card-dispute-checks.ts'
import { createCustomerConductBuilder } from '../../supabase/functions/_shared/facts/rules/customer-conduct.ts'
import { buildMasNoticeChecks } from '../../supabase/functions/_shared/facts/rules/mas-notice-checks.ts'
import { type CardAuthEvent, createFakeClauseProvider, type SectionResult } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { printedText, renderUpdateSections } from '../../supabase/functions/_shared/facts/update/render.ts'
import type { SnapshotFacts } from '../../supabase/functions/_shared/facts/validate-output.ts'
import { accountSrfCase, cardOnlyCase, type CaseSectionData, noTechnicalRecordsCase, syntheticCorpus } from '../fixtures/fidrec-update/index.ts'
import { lane4Corpus } from './sequence-fault-corpus.ts'

const provider = createFakeClauseProvider(syntheticCorpus)
const held = createFakeClauseProvider(lane4Corpus())
const MARKS = 'authentication as attempted (the authentication was requested and not completed)'

// ---------------------------------------------------------------------------------------------------------------
// Mastercard: an attempted PIN payment is never treated as PIN-verified
// ---------------------------------------------------------------------------------------------------------------

const mcClause = (key: string, ref: string) => ({ clause_id: `cl-${ref}`, clause_key: key, clause_ref: ref, text_content: `Placeholder ${ref}.`, text_sha256: 'a'.repeat(64) })
const mcClauses = [mcClause(CARD_DISPUTE_CLAUSE_KEYS.mastercard.chargeback, '4837-cb'), mcClause(CARD_DISPUTE_CLAUSE_KEYS.mastercard.ineligible, '4837-in')]
const mcProvider = createFakeClauseProvider({
  versions: [{
    version_id: 'ver-mc', document_key: 'mastercard.chargeback_guide', title: 'Synthetic guide', publisher: 'Synthetic scheme', binding_level: 'scheme_rule',
    institution: null, card_scheme: 'mastercard', document_instrument_scope: ['sg_card'], version_label: '1', effective_from: '2024-06-01', effective_to: null,
    status: 'verified', source_url: 'https://example.com/mc.pdf', coverage: 'selected_sections', clauses: mcClauses,
  }],
  statements: ['mc.authenticated', 'mc.pin'].map((key) => ({
    statement_id: `st-${key}`, statement_key: key as 'mc.pin', revision: 1, framework: 'scheme' as const, applies_to_instrument: ['sg_card' as const],
    text: `Placeholder statement ${key}.`, clause_keys: [CARD_DISPUTE_CLAUSE_KEYS.mastercard.ineligible], status: 'approved' as const, clauses_as_of: '2025-01-01',
    approved_by: 'synthetic-reviewer', approved_at: '2025-01-02T00:00:00Z', checked_wording: [{ clause_key: CARD_DISPUTE_CLAUSE_KEYS.mastercard.ineligible, text_sha256: 'a'.repeat(64) }],
  })),
})

const withEvents = (data: CaseSectionData, patch: Partial<CardAuthEvent>): CaseSectionData => {
  const copy = structuredClone(data)
  for (const e of copy.facts.card_auth_events!.value as CardAuthEvent[]) if (e.transactionIndex !== null) Object.assign(e, patch)
  return copy
}
const mastercard = async (entryMode: CardAuthEvent['entryMode'], authenticationResult: CardAuthEvent['authenticationResult']) => {
  const data = withEvents(cardOnlyCase.data, { cardScheme: 'mastercard', entryMode, authentication: 'pin', authenticationResult })
  const r = await buildCardDisputeComparison({ ...data, provider: mcProvider })
  const ineligible = r.lines.flatMap((l) => (l.kind === 'comparison' && l.comparison.clauseKey === CARD_DISPUTE_CLAUSE_KEYS.mastercard.ineligible ? [l.comparison] : []))
  return { r, first: ineligible[0], statements: r.lines.flatMap((l) => (l.kind === 'statement' ? [l.statement.statementKey] : [])) }
}

test('Mastercard: a verified PIN payment is as before', async () => {
  for (const entryMode of ['chip', 'ecommerce'] as const) {
    const { first, statements } = await mastercard(entryMode, 'authenticated')
    assert.equal(first.outcome, 'differs', entryMode)
    assert.ok(statements.includes('mc.pin'), entryMode)
  }
})

test('Mastercard: an attempted PIN payment read at a terminal is "not shown", with no PIN summary', async () => {
  for (const entryMode of ['chip', 'contactless'] as const) {
    const { first, statements } = await mastercard(entryMode, 'attempted')
    assert.equal(first.outcome, 'not_shown', entryMode)
    assert.ok(!statements.includes('mc.pin'), entryMode)
    assert.ok(first.record.includes(`It marks the PIN ${MARKS}.`), first.record)
    assert.ok(first.record.endsWith('The records do not show whether the terminal was attended.'), first.record)
  }
})

test('Mastercard: an attempted PIN payment not read at a terminal is not on the ineligible list', async () => {
  for (const entryMode of ['ecommerce', 'key_entered'] as const) {
    const { first, statements } = await mastercard(entryMode, 'attempted')
    assert.equal(first.outcome, 'matches', entryMode)
    assert.ok(!statements.includes('mc.pin'), entryMode)
  }
})

// ---------------------------------------------------------------------------------------------------------------
// Customer fault: attempted payments are outside "authenticating a card payment"
// ---------------------------------------------------------------------------------------------------------------

const conduct = async (results: CardAuthEvent['authenticationResult'][]) => {
  const data = structuredClone(cardOnlyCase.data)
  const paid = (data.facts.card_auth_events!.value as CardAuthEvent[]).filter((e) => e.transactionIndex !== null)
  paid.forEach((e, i) => Object.assign(e, { authenticationResult: results[i] }))
  const r = await createCustomerConductBuilder({})({ ...data, provider: held })
  return { r, lines: printedText(renderUpdateSections([r])) }
}
const cardDocumentLines = (r: SectionResult) =>
  r.lines.flatMap((l) => (l.kind === 'conduct' && l.conduct.marker === 'card_payment_approved' ? [l.conduct] : []))

test('attempted only: the sentence and the device statement stay, with no topic and no document beside them', async () => {
  const { r, lines } = await conduct(['attempted', 'attempted', 'attempted'])
  const said = lines.filter((l) => l.includes(MARKS))
  assert.equal(said.length, 1, lines.join('\n'))
  assert.match(said[0], /The Complainant states that the device labelled 'Phone model EX-300' is not theirs\./)
  assert.equal(cardDocumentLines(r).length, 0)
  assert.ok(!lines.some((l) => /authenticating a card payment|who approved these payments|how the card payments were authenticated/.test(l)), lines.join('\n'))
})

test('mixed: the attempted payment comes first, then the topic, which is about the authenticated ones only', async () => {
  const { lines } = await conduct(['authenticated', 'authenticated', 'attempted'])
  const attempted = lines.findIndex((l) => l.includes(MARKS))
  const authenticated = lines.findIndex((l) => l.startsWith('The record shows 2 card payments approved with the digital token'))
  assert.ok(attempted >= 0 && authenticated > attempted, lines.join('\n'))
  assert.doesNotMatch(lines[authenticated], /attempted/)
})

// ---------------------------------------------------------------------------------------------------------------
// "MAS notices": left out where nothing is set beside the records
// ---------------------------------------------------------------------------------------------------------------

test('a payment institution with no notice to set beside the records gets no "MAS notices" section', async () => {
  for (const c of [accountSrfCase, noTechnicalRecordsCase, cardOnlyCase]) {
    for (const paymentInstitutionKind of [null, 'dpt_service_provider'] as const) {
      const data = structuredClone(c.data)
      Object.assign(data, { institution: { name: 'Example Pay', type: 'payment_service_provider', code: null, paymentInstitutionKind } })
      const r = await buildMasNoticeChecks({ ...data, provider })
      assert.deepEqual(r.lines, [])
      assert.deepEqual(printedText(renderUpdateSections([r])), [])
    }
  }
})

// ---------------------------------------------------------------------------------------------------------------
// The FIDReC checklist on screen speaks to "you"
// ---------------------------------------------------------------------------------------------------------------

const fidrec = (switchOn: boolean, documentTypes: string[] = []) => {
  const facts = { ...(accountSrfCase.data.facts as object), account_types: { value: ['credit_card'], label: 'confirmed' } } as unknown as SnapshotFacts
  const update = switchOn ? { sections: [], citations: [], statements: [], flags: [], generatedOn: '2026-12-01' } : null
  return assembleFidrecPack({
    prose: fidrecPackFallback(facts), source: 'fallback', facts, findings: [], evidenceIndex: [],
    route: fidrecRouteFromFacts(facts, '2026-12-01'), finalReplyUsed: false, update, documentTypes,
  })
}
const labels = (list: Array<{ label: string }>) => list.map((i) => i.label).join('\n')

test('on screen "you"; in the printed pack "the Complainant"', () => {
  for (const switchOn of [true, false]) {
    const pack = fidrec(switchOn)
    assert.match(labels(pack.evidence_checklist), /the Complainant/i)
    assert.ok(pack.screen_checklist.length > 0)
    assert.doesNotMatch(labels(pack.screen_checklist), /\bThe Complainant\b|the Complainant's|Complainant(?! as)/)
    assert.match(labels(pack.screen_checklist), /\byour?\b/i)
  }
  assert.ok(fidrec(true).screen_checklist.some((i) => i.label === POLICE_REPLY_SUGGESTION))
})

test('A-18 on screen in the "you" wording, not in the printed list; switch off, neither', () => {
  const on = fidrec(true)
  assert.ok(on.screen_checklist.some((i) => i.label === CREDIT_BUREAU_REPORT_SUGGESTION && !i.present))
  assert.ok(!on.evidence_checklist.some((i) => i.label === CREDIT_BUREAU_REPORT_SUGGESTION_PACK || i.label === CREDIT_BUREAU_REPORT_SUGGESTION))
  for (const pack of [fidrec(true, ['CREDIT_BUREAU_REPORT']), fidrec(false)]) {
    assert.ok(!pack.screen_checklist.some((i) => i.label === CREDIT_BUREAU_REPORT_SUGGESTION))
  }
})
