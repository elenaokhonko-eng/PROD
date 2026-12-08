import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

// L-27 (walkthrough of b8c632f, Elena 7 Dec 2026): when the AI provider refuses every call because its spending
// limit is reached (6 Dec: HTTP 429 organization_spend_limit_exceeded), the person is told the service is unavailable
// and to try later, not "try again in a moment". The wording never mentions a spending limit (approved 7 Dec).

const read = (path: string) => readFileSync(path, 'utf8')

test('a 429 for a spending limit or quota is told apart from an ordinary rate limit', async () => {
  const { refusedForQuota } = await import('../../lib/server/ai/quota-refusal')
  assert.equal(refusedForQuota({ status: 429, code: 'organization_spend_limit_exceeded', message: '429 limit' }), true)
  assert.equal(refusedForQuota({ status: 429, code: 'insufficient_quota', message: '429 You exceeded your current quota' }), true)
  assert.equal(refusedForQuota({ status: 429, code: null, message: '429 You exceeded your current quota, please check your plan and billing details.' }), true)
  assert.equal(refusedForQuota({ status: 429, code: 'rate_limit_exceeded', message: '429 Rate limit reached for requests' }), false)
  assert.equal(refusedForQuota({ status: 500, code: 'insufficient_quota', message: 'server error' }), false)
  assert.equal(refusedForQuota(new Error('timed out')), false)
  assert.equal(refusedForQuota(null), false)
})

test('the approved wording, word for word', async () => {
  const { APPROVED } = await import('../../supabase/functions/_shared/facts/approved-wording')
  assert.deepEqual(APPROVED.serviceUnavailableFacts, {
    title: 'We can’t check your facts right now.',
    text: 'The service we use to read them is temporarily unavailable. Everything you’ve entered and uploaded is saved. Please try again later.',
  })
  assert.deepEqual(APPROVED.serviceUnavailablePack, {
    title: 'We can’t prepare your pack right now.',
    text: 'The service we use is temporarily unavailable. Your payment is recorded and nothing you’ve entered is lost. Please try again later, or email info@guidebuoyai.sg and we’ll put it right.',
  })
  assert.ok(!JSON.stringify([APPROVED.serviceUnavailableFacts, APPROVED.serviceUnavailablePack]).match(/spend|limit|budget/i))
})

test('the refusal travels from the AI call to a "service_unavailable" answer', () => {
  const generate = read('lib/server/ai/generate-json.ts')
  assert.match(generate, /if \(refusedForQuota\(error\)\) throw new ModelServiceUnavailable\(/)
  const reconcile = read('lib/server/facts/run-reconcile.ts')
  assert.match(reconcile, /export class FactsServiceUnavailableError extends FactsUnavailableError \{\}/)
  // Before the timeout and general branches, which would turn it into "try again in a moment".
  const mapped = reconcile.indexOf('if (error instanceof ModelServiceUnavailable) throw new FactsServiceUnavailableError(')
  assert.ok(mapped > 0 && mapped < reconcile.indexOf('throw new FactsTimedOutError("Fact reading timed out")'))
  for (const route of [
    'app/api/cases/[caseId]/facts/route.ts',
    'app/api/cases/[caseId]/facts/snapshot/route.ts',
    'app/api/edge/tier0/route.ts',
    'app/api/edge/bank-pack/route.ts',
    'app/api/edge/fidrec-pack/route.ts',
  ]) {
    const source = read(route)
    const at = source.indexOf('if (error instanceof FactsServiceUnavailableError)')
    assert.ok(at > 0 && at < source.indexOf('if (error instanceof FactsUnavailableError)'), `${route}: checked before the general fault`)
    assert.match(source.slice(at, at + 300), /reason: ["']service_unavailable["'] \}, \{ status: 503 \}/, route)
  }
})

test('the fact check and the generate step show the approved wording', () => {
  const panel = read('components/state-machine/facts/confirm-facts-panel.tsx')
  assert.match(panel, /reason === 'service_unavailable'/)
  assert.match(panel, /APPROVED\.serviceUnavailableFacts\.title/)
  assert.match(panel, /APPROVED\.serviceUnavailableFacts\.text/)
  const generate = read('components/state-machine/facts/confirm-and-evaluate.tsx')
  assert.match(generate, /stage === 'free' \? APPROVED\.serviceUnavailableFacts : APPROVED\.serviceUnavailablePack/)
})
