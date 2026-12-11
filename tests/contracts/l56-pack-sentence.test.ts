// L-56 (Elena, 11 Dec, option (a), sentence approved): where the institution's record was not read in full, its
// entries are left out and the record table says so. Made-up case data only (tests/fixtures/fidrec-update).
import assert from 'node:assert/strict'
import test from 'node:test'

import { createFakeClauseProvider, type SectionInput } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { buildAccessRecords } from '../../supabase/functions/_shared/facts/update/registry.ts'
import { printedText, renderUpdateSections } from '../../supabase/functions/_shared/facts/update/render.ts'
import { sectionInputFromSnapshot } from '../../supabase/functions/_shared/facts/update/section-input.ts'
import type { SnapshotFacts } from '../../supabase/functions/_shared/facts/validate-output.ts'
import { accountSrfCase, syntheticCorpus } from '../fixtures/fidrec-update/index.ts'

const SENTENCE = "The events listed in the institution's report are not shown: the report could not be read in full."
const provider = createFakeClauseProvider(syntheticCorpus)
// The record's entries were dropped when it was read, so the case has no access_events.
const { access_events: _dropped, ...withoutRecord } = accountSrfCase.data.facts
const input = (extra: Partial<SectionInput>) => ({ ...accountSrfCase.data, facts: withoutRecord, ...extra, provider }) as SectionInput
const said = async (i: SectionInput) => printedText(renderUpdateSections([await buildAccessRecords(i)])).join('\n')

test('L-56: a record not read in full says so under the record table', async () => {
  const text = await said(input({ institutionRecordUnread: true }))
  assert.ok(text.includes(SENTENCE), text)
})

test('L-56: nothing is said where the record was read in full or there was none', async () => {
  assert.ok(!(await said(input({}))).includes(SENTENCE))
  assert.ok(!(await said({ ...accountSrfCase.data, provider } as SectionInput)).includes(SENTENCE))
})

test('L-56: the snapshot carries the flag only when the reading marked a record unread', () => {
  const facts = accountSrfCase.data.facts as unknown as SnapshotFacts
  const from = (institutionRecordUnread: boolean) =>
    sectionInputFromSnapshot({ facts, evidenceIndex: [], institutionCode: null, ipLocations: [], provider, generatedOn: '2026-12-01', institutionRecordUnread })
  assert.equal(from(true).institutionRecordUnread, true)
  assert.equal(from(false).institutionRecordUnread, undefined)
})

test('L-56: the pack counts a marker only on a ready document of the case', async () => {
  const { institutionRecordUnreadFrom } = await import('../../supabase/functions/_shared/facts/update/record-unread.ts')
  const rows = [{ source_ref: { documentId: 'd1', documentType: 'bank_access_record' } }]
  assert.equal(institutionRecordUnreadFrom(rows, ['d1', 'd2']), true)
  assert.equal(institutionRecordUnreadFrom(rows, ['d2']), false, 'a document no longer ready')
  assert.equal(institutionRecordUnreadFrom([], ['d1']), false)
})
