import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

// L-23 (walkthrough of b8c632f, Elena 7 Dec 2026): "Payment cancelled" always offers the way back to My cases, after
// either pack. Before, a cancelled Bank dispute pack offered only "Back to free draft" and a cancelled FIDReC pack had
// no way back at all.

const CARD = 'components/state-machine/transition/payment-cancelled.tsx'
const DASHBOARD = 'app/(case)/app/case/[id]/dashboard/_components/dashboard-client.tsx'

test('the cancelled-payment card offers "Back to My cases", not "Back to free draft"', () => {
  const card = readFileSync(CARD, 'utf8')
  assert.match(card, /onBackToMyCases\?: \(\) => void/)
  assert.match(card, /onClick=\{onBackToMyCases\}[^>]*>\s*Back to My cases\s*</)
  assert.ok(!card.includes('Back to free draft'))
})

test('the case page offers the way back to My cases after either pack', () => {
  const dashboard = readFileSync(DASHBOARD, 'utf8')
  const card = dashboard.slice(dashboard.indexOf('<PaymentCancelled'), dashboard.indexOf('/>', dashboard.indexOf('<PaymentCancelled')))
  assert.match(card, /onBackToMyCases=\{\(\) => router\.replace\('\/app'\)\}/)
  assert.ok(!card.includes("'self_serve_report'"), 'not only after the bank pack')
  assert.ok(!dashboard.includes('onBackToDraft'))
})
