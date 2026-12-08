import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { packNeedsAnotherTry } from '../../hooks/state-machine/facts/use-generate-free-evaluation'
import {
  assembleBankPack,
  assembleFidrecPack,
  bankPackFallback,
  bankPackSystem,
  buildEvidenceIndex,
  describeReferenceSource,
  type FidrecPackProse,
  fidrecPackFallback,
  fidrecPackSystem,
  fidrecRouteText,
  plainWords,
  type SnapshotFacts,
  tidyPackTitle,
} from '../../lib/facts'

// Elena's decisions of 30 Nov 2026. Synthetic values only.
const noRoute = { available: false } as Parameters<typeof fidrecRouteText>[0]

test('the final reply the Complainant states is said in the approved sentence, before and after the deadline', () => {
  const reply = { date: '2026-10-20', letterEvidenceId: null }
  assert.ok(fidrecRouteText(noRoute, reply, '2026-11-30').startsWith('The Complainant states the final reply is dated 20 Oct 2026. Counted from that date,'))
  const late = fidrecRouteText(noRoute, reply, '2027-06-01')
  assert.ok(late.startsWith('The Complainant states the final reply is dated 20 Oct 2026. Six months from that date ended on'))
  assert.doesNotMatch(late, /[Yy]ou told/)
})

// Elena, 30 Nov (second message): "the confirmed facts", "the Complainant" with a capital C, the bank pack too.
test('internal words are replaced, with "the confirmed facts" and a capital C', () => {
  for (const [from, to] of [
    ['The payment amount and date are claimant-only information; the document is blank.', 'The payment amount and date are stated by the Complainant, with no document; the document is blank.'],
    ['The loss is claimant-only.', 'The loss is stated by the Complainant.'],
    ['Details are claimant-reported rather than supported by a record.', 'Details are stated by the Complainant rather than supported by a record.'],
    ['E1 is listed, but its excerpt contains no payment.', 'E1 is listed, but its text contains no payment.'],
    ['The payment document list identifies E1 as proof.', 'The evidence index identifies E1 as proof.'],
    ['The payment summary records 146 payments.', 'The confirmed facts record 146 payments.'],
    ['One payment appears; the case summary records one.', 'One payment appears; the confirmed facts record one.'],
    ['The confirmed account shows 146 payments.', 'The confirmed facts show 146 payments.'],
    ['FIDReC has not been approached, according to the confirmed case information.', 'FIDReC has not been approached, according to the confirmed facts.'],
    ['Confirmed information records no recovery.', 'The confirmed facts record no recovery.'],
    ['The total in the payment summary is S$5.', 'The total in the confirmed facts is S$5.'],
  ]) assert.equal(plainWords(from), to)
  for (const kept of ['The bank statement records numerous transfers.', "The bank's case summary is attached.", 'The confirmed accounts and cards are listed.']) {
    assert.equal(plainWords(kept), kept)
  }
  const system = fidrecPackSystem(null)
  assert.match(system, /say "stated by the Complainant, with no document", "text" or "the confirmed facts"/)
  assert.doesNotMatch(system, /\bcomplainant\b|confirmed account/)
  assert.match(readFileSync('supabase/functions/run_fidrec_pack_v1/index.ts', 'utf8'), /plainWords\(/)
})

test('the bank letter gets the same instruction, said as the person', () => {
  assert.equal(plainWords('The loss is claimant-only.', 'me'), 'The loss is stated by me.')
  assert.equal(plainWords('The amount is claimant-only information.', 'me'), 'The amount is stated by me, with no document.')
  assert.equal(plainWords('The payment summary records 146 payments.', 'me'), 'The confirmed facts record 146 payments.')
  assert.match(bankPackSystem(null), /Never write "claimant-only", "claimant-reported", "excerpt", "payment summary", "case summary" or "confirmed case information": say "stated by me, with no document", "text" or "the confirmed facts"\./)
  assert.match(readFileSync('supabase/functions/run_bank_pack_v1/index.ts', 'utf8'), /plainWords\([\s\S]{0,80}"me"\)/)
})

const facts: SnapshotFacts = { reported_to_police: { value: { value: 'yes', date: '2026-10-02', reference: null, channel: null }, label: 'claimant_only' } }
const marked = [{
  fact_key: 'reported_to_police', finding_type: 'agreed', resolution: { kind: 'agreed' },
  values: [{ value: facts.reported_to_police!.value, sources: [{ sourceType: 'document', sourceRef: { documentId: 'd1', documentType: 'other', complainantItem: 'police_report', typeFromMark: true, confidence: 0.9 } }] }],
}]
const LOWER = /\bcomplainant\b/

test('both packs write "the Complainant", headings included', () => {
  const said = 'The complainant reported it. Points for the complainant follow; see the complainant’s account.'
  const evidenceIndex = buildEvidenceIndex(marked, [{ id: 'd1', evidenceType: null, complainantItem: 'police_report', text: 'Report SYN/1' }])
  const prose: FidrecPackProse = {
    ...fidrecPackFallback(facts), executive_summary: said, claimant_position: said,
    arguments_for_claimant: [{ text: said, evidence_ids: ['E1'] }],
  }
  const fidrec = assembleFidrecPack({ prose, source: 'model', facts, findings: [], evidenceIndex, route: noRoute, finalReplyUsed: false })
  assert.doesNotMatch(JSON.stringify(fidrec), LOWER)
  assert.match(fidrec.executive_summary, /^The Complainant reported it\./)
  assert.deepEqual(fidrec.arguments_for_claimant[0].evidence_ids, ['E1'])
  const bank = assembleBankPack({ prose: { ...bankPackFallback(facts), executive_summary: said }, source: 'model', facts, findings: [] })
  assert.doesNotMatch(JSON.stringify(bank), LOWER)
  for (const file of ['components/state-machine/layer3/fidrec-pack-view.tsx', 'lib/server/facts/fidrec-pack-pdf.ts']) {
    const source = readFileSync(file, 'utf8')
    assert.match(source, /The Complainant’s position/)
    assert.match(source, /Points for the Complainant/)
  }
})

test('with the capital C, a document counted on the person’s word is still described as that', () => {
  const label = 'a document identified by the Complainant as a police report'
  const described = describeReferenceSource('SYN/2026/0001', {
    documents: [{ id: 'E1', label, type: 'police_report', text: 'Report SYN/2026/0001' }], story: '', voice: 'complainant',
  })
  assert.equal(described, 'the reference shown in the document identified by the Complainant as a police report (E1)')
  assert.equal(tidyPackTitle('The Complainant states that disputed payment after phishing'), 'Complaint about disputed payments')
})

test('a pack that fails its check is tried once more, and only a pack', () => {
  const failed = { reason: 'output_validation_failed' }
  assert.equal(packNeedsAnotherTry('fidrec', false, failed), true)
  assert.equal(packNeedsAnotherTry('bank', false, failed), true)
  assert.equal(packNeedsAnotherTry('free', false, failed), false)
  assert.equal(packNeedsAnotherTry('fidrec', true, failed), false)
  assert.equal(packNeedsAnotherTry('fidrec', false, { reason: 'output_validation_failed', fault: 'documents_too_long' }), false)
  assert.equal(packNeedsAnotherTry('fidrec', false, { reason: 'usage_limit' }), false)
  assert.match(readFileSync('hooks/state-machine/facts/use-generate-free-evaluation.ts', 'utf8'), /if \(!response\.ok && packNeedsAnotherTry\(stage, false, json\)\)/)
})
