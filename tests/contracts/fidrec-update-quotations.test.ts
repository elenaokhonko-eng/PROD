// Elena, 30 Nov 2026: a pack writes "the Complainant" with a capital C in GuideBuoy's own words. A quotation stays as
// the source wrote it, and so do reviewed statements, cited clauses and the values copied from the bank's records.
// Synthetic text only.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { printedText, renderUpdateSections } from '../../supabase/functions/_shared/facts/update/render.ts'
import type { SectionResult } from '../../supabase/functions/_shared/facts/update/contract.ts'

const text = (value: string, clauseKeys: string[] = []) =>
  ({ kind: 'text' as const, text: value, step: null, evidenceIds: [], clauseKeys })
const render = (lines: SectionResult['lines']) =>
  // The first printed line is the section's heading.
  printedText(renderUpdateSections([{ sectionId: 'police_investigation', lines, citations: [], flags: [] }])).slice(1)

test('GuideBuoy’s own words take the capital C', () => {
  assert.deepEqual(render([text("The complainant states that the bank's letter describes the complainant's conduct.")]), [
    "The Complainant states that the bank's letter describes the Complainant's conduct.",
  ])
})

test('words inside quotation marks stay as the source wrote them', () => {
  assert.deepEqual(render([
    text(`The rule says "a complainant may refer a dispute". The complainant did not reply.`),
    text("The institution's letter describes the complainant's conduct as 'careless complainant'."),
    text('“Every complainant’s account” is the heading the complainant saw.'),
  ]), [
    `The rule says "a complainant may refer a dispute". The Complainant did not reply.`,
    "The institution's letter describes the Complainant's conduct as 'careless complainant'.",
    '“Every complainant’s account” is the heading the Complainant saw.',
  ])
})

test('a whole quoted clause stays as written, with quotation marks of its own inside it', () => {
  const clause = '"An "eligible complainant" is a complainant who is an individual."'
  assert.deepEqual(render([text(clause)]), [clause])
})

test('a reviewed statement stays as approved', () => {
  const statement = {
    statementKey: 'synthetic.statement', onDate: '2025-07-03', statementId: 's1', revision: 1,
    text: 'The complainant may ask for the records.', clauseKeys: [], evidenceIds: [],
  }
  assert.deepEqual(render([{ kind: 'statement', statement }]), ['The complainant may ask for the records.'])
})

test('a value copied from the bank’s record stays as the record has it', () => {
  const [line] = render([{ kind: 'record', fields: { channel: 'complainant portal' }, evidenceIds: [] }])
  assert.match(line, /: complainant portal/)
})

test('the pack builders do not run their own capital pass over the update’s lines', () => {
  const fidrec = readFileSync('supabase/functions/_shared/facts/fidrec-pack.ts', 'utf8')
  const bank = readFileSync('supabase/functions/_shared/facts/bank-pack.ts', 'utf8')
  // Everything the update prints is added after withCapitalComplainant, never inside it.
  assert.doesNotMatch(fidrec, /\.\.\.printed,\s*\}\);/)
  assert.doesNotMatch(bank, /\.\.\.printed,\s*\}\);/)
})
