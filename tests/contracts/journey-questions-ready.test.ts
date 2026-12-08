import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

// Staging, 30 Nov 2026 (gate run 46373630433, then by hand): after a FIDReC pack the six-question screen showed for
// about a second, with two questions the timeline had already asked, before it became the short one. "Continue" pressed
// in that moment was refused. The questions are drawn once the pack and its timeline are known.

const dashboard = readFileSync('app/(case)/app/case/[id]/dashboard/_components/dashboard-client.tsx', 'utf8')

test('the bank questions are not drawn before the pack and its timeline are known', () => {
  assert.match(dashboard, /\(node === 'S1-Journey' && \(paymentStatusQuery\.isPending \|\| fidrecTimelineQuery\.isPending\)\) \? \(\s*<StateMachineLoading/)
  assert.ok(dashboard.indexOf("node === 'S1-Journey' && (paymentStatusQuery.isPending") < dashboard.indexOf('<JourneyQuestions'))
})
