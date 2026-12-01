import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { realCases } from '../../lib/journey/pack-case'
import { completedCheckoutInput, confirmPendingCheckouts, type ConfirmDeps, type RetrievedSession } from '../../lib/payments/confirm-pending-checkouts'
import { fulfilCheckoutSessionCompleted, type FulfilmentDeps } from '../../lib/payments/fulfil-checkout-session'
import { buildCheckoutSessionMetadata, PRODUCT_CATALOGUE } from '../../lib/payments/product-catalogue'

// Elena, 1 Dec 2026 (staging, case ed68cc5f): a checkout Stripe has taken but not yet confirmed to us looked like one
// that was left, so the paid case was hidden. We ask Stripe; if it says paid the payment is recorded as the webhook
// records it, and if it cannot be asked the case is shown. Synthetic ids.

const CASE = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
const OWNER = '11111111-1111-1111-1111-111111111111'
const PURCHASE = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
const PAYMENT_ROW = 'cccccccc-cccc-cccc-cccc-cccccccccccc'
const SESSION = 'cs_test_synthetic'

const session = (over: Partial<RetrievedSession> = {}): RetrievedSession => ({
  id: SESSION,
  mode: 'payment',
  status: 'complete',
  payment_status: 'paid',
  amount_total: 1800,
  currency: 'sgd',
  payment_intent: 'pi_synthetic',
  client_reference_id: PURCHASE,
  metadata: buildCheckoutSessionMetadata({ caseId: CASE, product: PRODUCT_CATALOGUE.self_serve_report, casePurchaseId: PURCHASE, legacyPaymentId: PAYMENT_ROW, caseOwnerUserId: OWNER }),
  ...over,
})

function store() {
  const state = { status: 'pending', entitled: false, grants: 0, legacyCompleted: false, ledger: new Map<string, string>() }
  const purchase = () => ({ id: PURCHASE, user_id: OWNER, case_id: CASE, product_code: 'self_serve_report', payment_status: state.status, amount: 18, currency: 'SGD', provider_checkout_session_id: SESSION })
  const fulfilment: FulfilmentDeps = {
    recordWebhookEvent: async (args) => {
      if (!state.ledger.has(args.providerEventId)) state.ledger.set(args.providerEventId, 'received')
      return { id: args.providerEventId, processing_status: state.ledger.get(args.providerEventId)! }
    },
    markLedger: async (id, patch) => void state.ledger.set(id, patch.processing_status),
    completeLegacyPayment: async () => void (state.legacyCompleted = true),
    loadCase: async () => ({ id: CASE, user_id: OWNER }),
    loadPurchase: async () => purchase(),
    upsertPaidPurchase: async () => {
      state.status = 'paid'
      return purchase()
    },
    grantReportEntitlement: async () => {
      state.entitled = true
      state.grants++
    },
    upsertEscalationPackEntitlement: async () => assert.fail('not the FIDReC pack'),
    nowIso: () => '2026-12-01T00:00:00Z',
  }
  return { state, fulfilment }
}

function deps(retrieve: () => Promise<RetrievedSession>, fulfilment: FulfilmentDeps) {
  const seen = { afterPaid: [] as string[], reports: 0 }
  const value: ConfirmDeps = {
    retrieveSession: async () => retrieve(),
    fulfilment: () => fulfilment,
    afterPaid: async (intent) => void seen.afterPaid.push(intent),
    report: () => void seen.reports++,
  }
  return { value, seen }
}

const pending = [{ case_id: CASE, provider_checkout_session_id: SESSION }]

test('paid at Stripe, confirmation never received: the payment is recorded and the pack unlocked', async () => {
  const { state, fulfilment } = store()
  const { value, seen } = deps(async () => session(), fulfilment)
  const shown = await confirmPendingCheckouts(value, pending)
  assert.deepEqual([...shown], [CASE])
  assert.equal(state.status, 'paid')
  assert.equal(state.entitled, true)
  assert.equal(state.legacyCompleted, true)
  // A refund or dispute that arrived first is applied, as after a webhook.
  assert.deepEqual(seen.afterPaid, ['pi_synthetic'])
})

test('the real confirmation arriving afterwards changes nothing that matters', async () => {
  const { state, fulfilment } = store()
  await confirmPendingCheckouts(deps(async () => session(), fulfilment).value, pending)
  const late = await fulfilCheckoutSessionCompleted(fulfilment, completedCheckoutInput(session(), 'evt_synthetic_late'))
  assert.equal(late.status, 'processed')
  assert.equal(state.status, 'paid')
  assert.equal(state.entitled, true)
})

test('a checkout that was left stays hidden and nothing is recorded', async () => {
  for (const over of [{ status: 'open', payment_status: 'unpaid', payment_intent: null }, { status: 'expired', payment_status: 'unpaid' }, { status: 'complete', payment_status: 'unpaid' }]) {
    const { state, fulfilment } = store()
    const shown = await confirmPendingCheckouts(deps(async () => session(over), fulfilment).value, pending)
    assert.equal(shown.size, 0, over.status)
    assert.equal(state.status, 'pending')
    assert.equal(state.entitled, false)
    assert.equal(state.ledger.size, 0)
  }
})

test('Stripe cannot be asked: the case is shown and nothing is recorded', async () => {
  const { state, fulfilment } = store()
  const { value, seen } = deps(async () => Promise.reject(new Error('synthetic timeout')), fulfilment)
  assert.deepEqual([...(await confirmPendingCheckouts(value, pending))], [CASE])
  assert.equal(state.status, 'pending')
  assert.equal(state.entitled, false)
  assert.equal(seen.reports, 1)
})

test('recording fails: the paid case is still shown and the failure is reported', async () => {
  const { state, fulfilment } = store()
  fulfilment.upsertPaidPurchase = async () => Promise.reject(new Error('synthetic database failure'))
  const { value, seen } = deps(async () => session(), fulfilment)
  assert.deepEqual([...(await confirmPendingCheckouts(value, pending))], [CASE])
  assert.equal(state.entitled, false)
  assert.equal(seen.reports, 1)
})

test('a paid checkout whose amount does not match is shown but not unlocked', async () => {
  const { state, fulfilment } = store()
  const { value, seen } = deps(async () => session({ amount_total: 100 }), fulfilment)
  assert.deepEqual([...(await confirmPendingCheckouts(value, pending))], [CASE])
  assert.equal(state.entitled, false)
  assert.equal(seen.reports, 1)
})

test('a reservation with no checkout page was never offered to the person, so Stripe is not asked', async () => {
  const { fulfilment } = store()
  const shown = await confirmPendingCheckouts(deps(async () => assert.fail('asked'), fulfilment).value, [{ case_id: CASE, provider_checkout_session_id: null }])
  assert.equal(shown.size, 0)
})

test('a case Stripe reports paid or cannot vouch for is a case', () => {
  const empty = { id: CASE, primary_narrative: null, pack_first_at: '2026-12-01T00:00:00Z' }
  assert.equal(realCases([empty], []).length, 0)
  assert.equal(realCases([empty], [], new Set([CASE])).length, 1)
})

test('My cases, the pack step and the story page ask Stripe before they read the purchases', () => {
  for (const [path, before] of [
    ['app/(case)/app/page.tsx', 'const notice'],
    ['app/(case)/app/pack/[pack]/page.tsx', 'if (chosenCase && chosenCase'],
    ['app/(case)/app/case/new/page.tsx', 'const confirming'],
  ] as const) {
    const page = readFileSync(path, 'utf8')
    const asked = page.indexOf('await confirmWaitingCheckouts(')
    assert.ok(asked > -1 && asked < page.indexOf(before), path)
  }
  assert.match(readFileSync('app/(case)/app/page.tsx', 'utf8'), /realCases\(cases \?\? \[\], purchases\.data \?\? \[\], stripeShown\)/)
  assert.match(readFileSync('app/(case)/app/pack/[pack]/page.tsx', 'utf8'), /realCases\(cases \?\? \[\], purchases\.data \?\? \[\], stripeShown\)/)
  // A question to Stripe must not hang the page.
  assert.match(readFileSync('lib/server/confirm-checkouts.ts', 'utf8'), /timeout: \d{4}, maxNetworkRetries: 0/)
})
