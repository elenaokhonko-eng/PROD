import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { packNeedsAnotherTry } from '../../hooks/state-machine/facts/use-generate-free-evaluation'
import { fidrecPackSystem, fidrecRouteText, plainWords } from '../../lib/facts'

// Elena's decisions of 30 Nov 2026. Synthetic values only.
const noRoute = { available: false } as Parameters<typeof fidrecRouteText>[0]

test('the final reply the Complainant states is said in the approved sentence, before and after the deadline', () => {
  const reply = { date: '2026-10-20', letterEvidenceId: null }
  assert.ok(fidrecRouteText(noRoute, reply, '2026-11-30').startsWith('The Complainant states the final reply is dated 20 Oct 2026. Counted from that date,'))
  const late = fidrecRouteText(noRoute, reply, '2027-06-01')
  assert.ok(late.startsWith('The Complainant states the final reply is dated 20 Oct 2026. Six months from that date ended on'))
  assert.doesNotMatch(late, /[Yy]ou told/)
})

test('internal words are replaced in the FIDReC text', () => {
  for (const [from, to] of [
    ['The payment amount and date are claimant-only information; the document is blank.', 'The payment amount and date are stated by the complainant, with no document; the document is blank.'],
    ['The loss is claimant-only.', 'The loss is stated by the complainant.'],
    ['Details are claimant-reported rather than supported by a record.', 'Details are stated by the complainant rather than supported by a record.'],
    ['E1 is listed, but its excerpt contains no payment.', 'E1 is listed, but its text contains no payment.'],
    ['The payment document list identifies E1 as proof.', 'The evidence index identifies E1 as proof.'],
    ['The payment summary records 146 payments.', 'The confirmed account shows 146 payments.'],
    ['One payment appears; the case summary records one.', 'One payment appears; the confirmed account shows one.'],
    ['FIDReC has not been approached, according to the confirmed case information.', 'FIDReC has not been approached, according to the confirmed account.'],
    ['Confirmed information records no recovery.', 'Confirmed account records no recovery.'],
  ]) assert.equal(plainWords(from), to)
  assert.equal(plainWords('The bank statement records numerous transfers.'), 'The bank statement records numerous transfers.')
  assert.match(fidrecPackSystem(null), /Never write "claimant-only", "claimant-reported", "excerpt"/)
  assert.match(readFileSync('supabase/functions/run_fidrec_pack_v1/index.ts', 'utf8'), /plainWords\(/)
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
