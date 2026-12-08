import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { APPROVED } from '../../lib/facts'
import { dutiesSectionLines } from '../../lib/facts/fidrec-pack-sections'

// Elena, 8 Dec 2026 (requirement 4.5 (1), item 16): the FIDReC pack's duties section always says plainly when no duty
// could be set out, note or not, and "Points for the Complainant" has a "none" line like the institution's.
// Seen on production: a pack with the PB-23 note and no duties printed the note and nothing under it.

const NOTE = "This payment is likely not covered by the SRF (see 'How the rules may apply'). The duties below are listed because FIDReC can consider how the institution handled the case."
const DUTY = { text: 'Alerts were sent.', clause_ids: ['R1'], evidence_ids: ['E1'] }

test('a pack with the note and no duties prints the note, then the approved sentence', () => {
  assert.deepEqual(dutiesSectionLines({ duties_note: NOTE, institution_duties: [] }), [NOTE, APPROVED.noDutySetOut])
})

test('a pack with no note and no duties prints the approved sentence', () => {
  assert.deepEqual(dutiesSectionLines({ duties_note: null, institution_duties: [] }), [APPROVED.noDutySetOut])
  assert.deepEqual(dutiesSectionLines({}), [APPROVED.noDutySetOut])
})

test('a pack with duties prints the note when there is one, and no "none" sentence', () => {
  assert.deepEqual(dutiesSectionLines({ duties_note: NOTE, institution_duties: [DUTY] }), [NOTE])
  assert.deepEqual(dutiesSectionLines({ duties_note: null, institution_duties: [DUTY] }), [])
})

test('"Points for the Complainant" has its approved "none" line, as the points for the institution have', () => {
  assert.equal(APPROVED.noClaimantPoint, 'No point for the Complainant could be set out from the documents.')
  assert.match(readFileSync('lib/server/facts/fidrec-pack-pdf.ts', 'utf8'), /\["Points for the Complainant", pack\.arguments_for_claimant, APPROVED\.noClaimantPoint\]/)
  assert.match(readFileSync('components/state-machine/layer3/fidrec-pack-view.tsx', 'utf8'), /<Arguments title="Points for the Complainant" items=\{pack\.arguments_for_claimant\} none=\{APPROVED\.noClaimantPoint\} \/>/)
})

test('the PDF and the pack page both print these lines from the same rule', () => {
  const pdf = readFileSync('lib/server/facts/fidrec-pack-pdf.ts', 'utf8')
  const view = readFileSync('components/state-machine/layer3/fidrec-pack-view.tsx', 'utf8')
  for (const [name, source] of [['PDF', pdf], ['page', view]] as const) {
    assert.match(source, /dutiesSectionLines\(pack\)/, `${name}: duties section`)
    // The old rule, where the note suppressed the sentence, is gone.
    assert.doesNotMatch(source, /!pack\.institution_duties\?\.length && !pack\.duties_note/, `${name}: old rule`)
  }
})
