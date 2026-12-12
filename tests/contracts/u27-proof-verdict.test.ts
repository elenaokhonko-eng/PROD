// U-27.6 (requirements 15.13): the ten-read proof passes only on ten identical readings. No model is called.

import assert from 'node:assert/strict'
import test from 'node:test'
import { readAlertFile } from '../../supabase/functions/_shared/facts/alerts/file.ts'
import type { PageReading } from '../../supabase/functions/_shared/facts/alerts/types.ts'
import { READS, verdict } from '../../scripts/u27/proof-lib'
import { MADE_UP_DBS_FILE, STATEMENT_PAYMENTS } from './u27-fixtures/dbs-alerts'

const one = (pages: PageReading[] = JSON.parse(JSON.stringify(MADE_UP_DBS_FILE))) =>
  ({ pages, reading: readAlertFile({ institution: 'dbs', pages, statementPayments: STATEMENT_PAYMENTS }) })

test('ten identical reads pass', () => {
  assert.deepEqual(verdict(Array.from({ length: READS }, () => one())), { pass: true, reasons: [] })
})

test('nine reads do not pass', () => {
  assert.equal(verdict(Array.from({ length: READS - 1 }, () => one())).pass, false)
})

test('one read with one word different fails, even with the same count and times', () => {
  const changed: PageReading[] = JSON.parse(JSON.stringify(MADE_UP_DBS_FILE))
  changed[4].entries[1].text = changed[4].entries[1].text.replace('immediately', 'now')
  const r = verdict([...Array.from({ length: READS - 1 }, () => one()), one(changed)])
  assert.equal(r.pass, false)
  assert.deepEqual(r.reasons, ['page, order or text differs between reads'])
})

test('reads that differ only in line breaks or spaces pass: line breaks are layout, not words', () => {
  const wrapped: PageReading[] = JSON.parse(JSON.stringify(MADE_UP_DBS_FILE))
  for (const p of wrapped) for (const e of p.entries) e.text = e.text.replace(/ (?=from|to|hotline)/g, '\n')
  assert.deepEqual(verdict([...Array.from({ length: READS - 1 }, () => one()), one(wrapped)]), { pass: true, reasons: [] })
})

test('one read with a page not transcribed fails', () => {
  const failed: PageReading[] = JSON.parse(JSON.stringify(MADE_UP_DBS_FILE))
  failed[2] = { page: 3, ok: false, entries: [] }
  const r = verdict([...Array.from({ length: READS - 1 }, () => one()), one(failed)])
  assert.equal(r.pass, false)
  assert.ok(r.reasons.includes('a read did not use the file'))
})
