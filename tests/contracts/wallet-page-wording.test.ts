// The two wallet page lines (wording approved by Elena, 1 Dec 2026), and the clause references the drafting model is
// given, which never put "paragraph" or "section" before a reference that already says what it is. Synthetic bank,
// page and wording only.

import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdirSync } from 'node:fs'
import test from 'node:test'
import { createIndustryPracticeChecks, type WalletProvisioningRequestRow } from '../../supabase/functions/_shared/facts/rules/industry-practice-checks.ts'
import { createStaticTermRequestSource } from '../../supabase/functions/_shared/facts/rules/institution-terms.ts'
import { promptClauseReference } from '../../supabase/functions/_shared/facts/update/assemble.ts'
import { createFakeClauseProvider, type FakeCorpus } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { renderUpdateSections } from '../../supabase/functions/_shared/facts/update/render.ts'
import { readManifest } from '../../scripts/standards/manifest.ts'
import { cardOnlyCase, syntheticCorpus } from '../fixtures/fidrec-update/index.ts'

const PAGE_KEY = 'testbank.wallet_provisioning/important'
const PAGE_TEXT = 'Placeholder text of the synthetic page.'

async function printedWalletLines(hours: string): Promise<string[]> {
  const corpus: FakeCorpus = structuredClone(syntheticCorpus)
  corpus.versions.push({
    version_id: 't-page', document_key: 'testbank.wallet_provisioning', title: 'Add Card to Mobile Wallet', publisher: 'Synthetic bank',
    binding_level: 'published_page', institution: 'testbank', card_scheme: null, document_instrument_scope: ['sg_card'],
    version_label: 'as captured on 1 June 2025', effective_from: '2025-06-01', effective_to: null, status: 'verified',
    source_url: 'https://example.test/page', coverage: 'full',
    clauses: [{ clause_id: 't-c', clause_key: PAGE_KEY, clause_ref: 'Important information', text_content: PAGE_TEXT, text_sha256: createHash('sha256').update(PAGE_TEXT).digest('hex') }],
  })
  const row: WalletProvisioningRequestRow = {
    institution: 'testbank', product: 'credit_card', purpose: 'wallet_provisioning', document_key: 'testbank.wallet_provisioning',
    selector: { clause_keys: [PAGE_KEY] }, quote_mode: 'quote', term_outcome: null, term: null,
    confirmed_by: 'synthetic-reviewer', confirmed_at: '2026-11-24T00:00:00Z',
    wallet_waiting_period_stated: true, wallet_waiting_period_hours: hours, wallet_authentication_required: 'none_stated', wallet_applies_from: null,
  }
  const data = structuredClone(cardOnlyCase.data)
  data.institution = { ...data.institution!, code: 'testbank', name: 'Testbank' }
  const build = createIndustryPracticeChecks({ termRequests: createStaticTermRequestSource([row]) })
  const result = await build({ ...data, provider: createFakeClauseProvider(corpus), generatedOn: '2026-11-24' })
  return renderUpdateSections([result]).sections.flatMap((s) => s.lines).flatMap((l) => ('text' in l ? [l.text] : []))
}

test('the page is named as the bank’s page with its capture date, and a difference is said of what the page says', async () => {
  const lines = await printedWalletLines('12')
  const standard = lines.find((l) => l.startsWith('Applicable Standard: ') && l.includes(PAGE_TEXT))
  assert.match(standard ?? '', /^Applicable Standard: Testbank's page 'Add Card to Mobile Wallet', as captured on 1 June 2025: "Placeholder text of the synthetic page\." \(R\d+\)$/)
  const ending = lines.find((l) => l.startsWith('Side by side: The record differs'))
  assert.match(ending ?? '', /^Side by side: The record differs from what Testbank's page 'Add Card to Mobile Wallet' \(R\d+\) says\. The record shows a digital token activated at /)
  assert.ok(!lines.some((l) => /paragraph Important information/i.test(l)))
})

test('a reference that already says what it is, or is a heading, is given to the model as written', () => {
  const ref = (clauseKey: string, clauseRef: string | null) => promptClauseReference({ clauseKey, clauseRef, documentTitle: 'Testbank Agreement', versionLabel: 'v1' })
  assert.equal(ref('testbank.card/3', 'clause 3'), 'clause 3, Testbank Agreement, version v1')
  assert.equal(ref('testbank.accounts/b.15', 'Section B, clause 15'), 'Section B, clause 15, Testbank Agreement, version v1')
  assert.equal(ref('testbank.card/d', 'Declaration'), 'Declaration, Testbank Agreement, version v1')
  assert.equal(ref('mas.eupg/4.7', '4.7'), 'paragraph 4.7, Testbank Agreement, version v1')
  assert.equal(ref('mas.eupg/fn3', 'fn3'), 'footnote 3, Testbank Agreement, version v1')
  assert.equal(ref('visa.core_rules/11.2.2', '11.2.2'), 'section 11.2.2, Testbank Agreement, version v1')
  assert.equal(ref('mas.eupg/4.7', null), 'paragraph 4.7, Testbank Agreement, version v1')
})

test('no held clause is given to the model with a doubled word', () => {
  const dir = 'supabase/standards/manifests'
  let checked = 0
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    const m = readManifest(`${dir}/${file}`)
    for (const c of m.clauses) {
      const reference = promptClauseReference({ clauseKey: c.clause_key, clauseRef: c.clause_ref, documentTitle: null, versionLabel: null })
      assert.doesNotMatch(reference, /^(paragraph|section) (clause|section|paragraph|footnote|rule|part|annex|chapter|question)\b/i, `${c.clause_key}: ${reference}`)
      checked++
    }
  }
  assert.ok(checked > 100)
})

// P-1 and P-2 (approved by Elena, 1 Dec 2026): the other two endings a page can print.
function printedEnding(outcome: 'not_shown' | 'not_applicable'): string[] {
  const rendered = renderUpdateSections([{
    sectionId: 'industry_practice_comparison', flags: [],
    citations: [{ clauseKey: PAGE_KEY, clauseId: 't-c', textSha256: '0'.repeat(64), versionId: 't-page', versionLabel: 'as captured on 1 June 2025', onDate: '2025-06-02', clauseRef: 'Important information', documentKey: 'testbank.wallet_provisioning', documentTitle: 'Add Card to Mobile Wallet', effectiveFrom: '2025-06-01', sourceUrl: null }],
    lines: [{ kind: 'comparison', comparison: { clauseKey: PAGE_KEY, record: 'A synthetic record line.', expected: PAGE_TEXT, outcome, evidenceIds: [], publishedPage: { institutionName: 'Testbank' } } }],
  }])
  return rendered.sections.flatMap((s) => s.lines).flatMap((l) => ('text' in l ? [l.text] : []))
}

test('where the record does not show enough, the ending says what the bank’s page says', () => {
  const lines = printedEnding('not_shown')
  assert.ok(lines.some((l) => /^Side by side: The records provided do not show whether what Testbank's page 'Add Card to Mobile Wallet' \(R\d+\) says took place\.$/.test(l)), lines.join('\n'))
  assert.ok(!lines.some((l) => /paragraph Important information/i.test(l)))
})

test('before the page applies, the ending says when the page says it applies from', () => {
  const lines = printedEnding('not_applicable')
  assert.ok(lines.some((l) => /^Side by side: Testbank's page 'Add Card to Mobile Wallet' \(R\d+\) says when it applies from\. A synthetic record line\.$/.test(l)), lines.join('\n'))
  assert.ok(!lines.some((l) => /paragraph Important information|The standard's condition/i.test(l)))
})
