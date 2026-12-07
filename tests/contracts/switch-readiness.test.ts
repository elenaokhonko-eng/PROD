import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { type CurrentFinding, type FactCandidate, reconcile } from '../../lib/facts'
import { stageSnapshot } from '../../lib/server/facts/facts-service'
import { withTickedPayments } from '../../lib/server/facts/statement-payments'

// Before the switch decision (Elena, 8 Dec 2026): what turning FIDREC_UPDATE_SECTIONS_ENABLED on does to ticks, to the
// confirmed facts and to packs already made. These tests record how the merged code behaves; they change nothing.
// Synthetic data only.

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')

// --- (a) Ticks ---------------------------------------------------------------------------------------------------------

const SOURCE = 'document:content:content-1'
const payment = (payee: string) => ({ date: '2026-10-03', amount: { amount: 2400, currency: 'SGD' }, payee, instrument: 'account_transfer' })
const statementRest = (sourceKey: string, payee: string) =>
  ({
    factKey: 'transactions',
    value: [payment(payee)],
    sourceType: 'document',
    sourceRef: { sourceKey, documentType: 'bank_statement', context: true },
  }) as unknown as FactCandidate
// The id a tick stores: the document's source key and the payment's date, amount, currency and payee (statement-payments.ts).
const tickId = (sourceKey: string, payee: string) => `${sourceKey}|2026-10-03|2400|SGD|${payee}|0`
const movedToDisputed = (candidates: FactCandidate[]) =>
  candidates.some((c) => c.factKey === 'transactions' && (c.sourceRef as { context?: boolean }).context !== true)

test('(a) the document key is the stored text reading, which the switch does not change', () => {
  const reconcileSource = read('lib/server/facts/run-reconcile.ts')
  assert.match(reconcileSource, /const sourceKey = `\$\{parsed \? `document:content:\$\{contentId\}`/)
  const evidence = read('supabase/functions/evidence_processed_v2/index.ts')
  // The text reading's versions are constants, not chosen by UPDATE_SECTIONS.
  assert.match(evidence, /const prompt_version = "parts_v4_text_only";/)
  assert.match(evidence, /const pipeline_version = "parts_v4";/)
  assert.doesNotMatch(evidence, /UPDATE_SECTIONS\s*\?[^;]*(prompt_version|pipeline_version|parts_v)/)
})

test('(a) a tick survives a new fact check when the statement row reads the same', () => {
  const after = withTickedPayments([statementRest(SOURCE, 'PAYEE ONE')], [tickId(SOURCE, 'PAYEE ONE')])
  assert.equal(movedToDisputed(after), true)
})

test('(a) a tick is lost when the payment is read with other words, or the document has a new key', () => {
  // A statement whose rows the model reads (no rows read by code) can name the payee differently under v4.
  assert.equal(movedToDisputed(withTickedPayments([statementRest(SOURCE, 'Payee One')], [tickId(SOURCE, 'PAYEE ONE')])), false)
  // The same file uploaded again (L-31), or read again by a new text pipeline.
  assert.equal(movedToDisputed(withTickedPayments([statementRest('document:content:content-2', 'PAYEE ONE')], [tickId(SOURCE, 'PAYEE ONE')])), false)
})

// --- (a) The confirmed facts -------------------------------------------------------------------------------------------

const asFindings = (findings: Awaited<ReturnType<typeof reconcile>>) =>
  findings.map((f, i) => ({ id: `f${i}`, factKey: f.factKey, findingType: f.findingType, values: f.values, valuesHash: f.valuesHash, status: 'open', resolution: null }) as unknown as CurrentFinding)

test('(a) the switch alone adds nothing to a stage snapshot when no record fact is read', async () => {
  const findings = asFindings(await reconcile([statementRest(SOURCE, 'PAYEE ONE')]))
  for (const stage of ['free', 'bank', 'fidrec'] as const) {
    assert.deepEqual(stageSnapshot(findings, stage, { updateFacts: true }).facts, stageSnapshot(findings, stage, { updateFacts: false }).facts, stage)
  }
})

test('(a) a record fact read by v4 changes the bank and FIDReC snapshots, so their confirm steps reopen; the free one does not', async () => {
  const record = {
    factKey: 'credit_account_status',
    value: [{ asOf: '2026-10-15', statusText: '30 days overdue', facility: null, bureau: 'Example Bureau', source: 'credit_bureau_report', evidenceId: null, quote: 'Status at 15 Oct 2026: 30 days overdue' }],
    sourceType: 'document',
    sourceRef: { sourceKey: 'document:content:cb-1', documentType: 'credit_bureau_report', confidence: 0.9, context: false },
  } as unknown as FactCandidate
  const findings = asFindings(await reconcile([statementRest(SOURCE, 'PAYEE ONE'), record]))
  assert.deepEqual(stageSnapshot(findings, 'free', { updateFacts: true }).facts, stageSnapshot(findings, 'free', { updateFacts: false }).facts)
  for (const stage of ['bank', 'fidrec'] as const) {
    assert.notDeepEqual(stageSnapshot(findings, stage, { updateFacts: true }).facts, stageSnapshot(findings, stage, { updateFacts: false }).facts, stage)
  }
})

// --- (b) A pack already made -------------------------------------------------------------------------------------------

test('(b) both pack functions return a stored pack before they look at the confirmed facts', () => {
  for (const fn of ['run_fidrec_pack_v1', 'run_bank_pack_v1']) {
    const source = read(`supabase/functions/${fn}/index.ts`)
    const reused = source.indexOf('reused: true')
    const snapshotCheck = source.indexOf('facts_unconfirmed')
    assert.ok(reused > 0 && snapshotCheck > 0 && reused < snapshotCheck, fn)
  }
})

test('(b) the PDF and Word downloads read the stored pack only, never the confirmed facts', () => {
  for (const pack of ['fidrec-pack', 'bank-pack']) {
    for (const kind of ['pdf', 'docx']) {
      const source = read(`app/api/cases/[caseId]/${pack}/${kind}/route.ts`)
      assert.match(source, /from\("reports"\)/, `${pack}/${kind}`)
      assert.doesNotMatch(source, /case_fact_snapshots|latestSnapshot|unchanged/, `${pack}/${kind}`)
    }
  }
})

test('(b) the case page shows a finished FIDReC pack by its status alone, with no out-of-date mark', () => {
  const page = read('app/(case)/app/case/[id]/dashboard/_components/dashboard-client.tsx')
  assert.match(page, /const fidrecReport = fidrecReportQuery\.data\?\.status === 'COMPLETED' \? fidrecReportQuery\.data : null/)
  // The out-of-date mark exists for the free evaluation only.
  assert.match(page, /const evaluationOutOfDateHref =/)
  assert.doesNotMatch(page, /(pack|report)OutOfDate/i)
})
