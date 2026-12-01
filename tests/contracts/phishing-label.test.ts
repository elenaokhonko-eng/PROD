import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

// Elena, 1 Dec 2026: every case is stored as phishing_scam by default, so that stored value is not a classification.
// It is not shown, not emailed and not given to a model. No migration.

const read = (path: string) => readFileSync(path, 'utf8')

test('the invitation email names the case without the stored type', () => {
  const route = read('app/api/invitations/send/route.ts')
  assert.doesNotMatch(route, /claim_type/)
  assert.match(route, /caseTitle: "Financial Dispute Case"/)
})

test('the older submission summary does not take "phishing" from the stored type', () => {
  assert.doesNotMatch(read('lib/server/fidrec/build-executive-summary-narrative.ts'), /\)\.claim_type/)
})

test('the stored type is not given to the older extraction model', () => {
  assert.doesNotMatch(read('supabase/functions/run_case_extract_v4/index.ts'), /claim_type: caseData\.claim_type/)
})

test('the older report does not call an unlabelled transfer phishing', () => {
  assert.doesNotMatch(read('supabase/functions/run_report_selfserve_v1/index.ts'), /due to phishing scam/)
})
