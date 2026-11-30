// Approvals sheet W-2, W-3, W-4 and requirement U-11 (Elena, 30 Nov 2026), word for word. Synthetic text only.

import assert from 'node:assert/strict'
import test from 'node:test'

import { CLAUSE_NOT_HELD_LINE, printedText, renderUpdateSections, STATEMENT_UNDER_REVIEW_LINE } from '../../supabase/functions/_shared/facts/update/render.ts'
import type { ClauseCitation, ComparisonLine, ComparisonOutcome, SectionLine } from '../../supabase/functions/_shared/facts/update/contract.ts'

const SRF = 'mas.srf/4.2.1'
const EUPG = 'mas.eupg/4.7'
const cite = (clauseKey: string, title: string): ClauseCitation => ({
  clauseKey, onDate: '2025-07-03', clauseId: `c-${clauseKey}`, textSha256: 'a'.repeat(64),
  documentKey: clauseKey.split('/')[0], documentTitle: title, versionLabel: 'v1', sourceUrl: null,
} as unknown as ClauseCitation)
const citations = [cite(SRF, 'Synthetic SRF Guidelines'), cite(EUPG, 'Synthetic EUPG')]

const comparison = (clauseKey: string, outcome: ComparisonOutcome, record: string, expected: string | null = 'Synthetic wording.'): SectionLine =>
  ({ kind: 'comparison', comparison: { clauseKey, onDate: '2025-07-03', record, outcome, expected, evidenceIds: ['E4'], group: 'account' } as unknown as ComparisonLine })

const render = (...lines: SectionLine[]) =>
  printedText(renderUpdateSections([{ sectionId: 'duty_time_checks', lines, citations, flags: [] }])).slice(2)

const SRF_REF = 'paragraph 4.2.1 of the Synthetic SRF Guidelines'
const RECORD = 'The record shows a payee added.'

test('W-2: the labels are Factual Record, Applicable Standard and Side by side', () => {
  const [record, standard, side] = render(comparison(SRF, 'differs', RECORD))
  assert.equal(record, 'Factual Record: The record shows a payee added. (E4)')
  assert.equal(standard, 'Applicable Standard: Paragraph 4.2.1 of the Synthetic SRF Guidelines, version v1: "Synthetic wording." (R1)')
  assert.match(side, /^Side by side: /)
})

test('W-3: the four endings', () => {
  const side = (outcome: ComparisonOutcome) => render(comparison(SRF, outcome, RECORD))[2]
  assert.equal(side('differs'), `Side by side: The record differs from what ${SRF_REF} (R1) sets out. ${RECORD}`)
  assert.equal(side('matches'), 'Side by side: The record shows a payee added, as the standard sets out.')
  assert.equal(side('not_shown'), `Side by side: The records provided do not show whether what ${SRF_REF} (R1) sets out took place.`)
  assert.equal(side('not_applicable'), `Side by side: The standard's condition for this duty is in ${SRF_REF} (R1). ${RECORD}`)
})

test('W-4: the two lines for a gap in the corpus', () => {
  assert.equal(CLAUSE_NOT_HELD_LINE('paragraph 4.2.1', '2025-07-03'), 'The text of paragraph 4.2.1 in force on 3 July 2025 is not available in this pack.')
  assert.equal(STATEMENT_UNDER_REVIEW_LINE, 'A summary of this point is not yet available.')
})

test('U-11: the same fact set against both standards is two comparisons, each with its own ending', () => {
  const lines = render(comparison(SRF, 'differs', RECORD), comparison(EUPG, 'differs', RECORD))
  assert.equal(lines.filter((l) => l.startsWith('Factual Record: ')).length, 2)
  assert.equal(lines.filter((l) => l.startsWith('Applicable Standard: ')).length, 2)
  const sides = lines.filter((l) => l.startsWith('Side by side: '))
  assert.equal(sides.length, 2)
  assert.match(sides[0], /paragraph 4\.2\.1 of the Synthetic SRF Guidelines \(R1\) sets out/)
  assert.match(sides[1], /paragraph 4\.7 of the Synthetic EUPG \(R2\) sets out/)
  assert.ok(!sides.some((l) => /4\.2\.1.*4\.7/.test(l)), 'no ending names both')
})
