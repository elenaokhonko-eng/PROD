import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { standardFamily } from '../../supabase/functions/_shared/facts/rules/instrument-scope.ts'

// Migration 20261201120000, part 6, corrects four legacy regulatory_documents rows that the FIDReC pack prints. These
// tests record that the code reads the names from the database when the pack is made, so the code works before and
// after the migration, and that the corrections do not move any clause to another family of rules.

const ROOT = fileURLToPath(new URL('../../', import.meta.url))
const codeFiles = (dir: string): string[] =>
  readdirSync(join(ROOT, dir)).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(join(ROOT, path)).isDirectory()) return codeFiles(path)
    return /\.(ts|tsx)$/.test(name) && !/\.test\./.test(name) ? [path] : []
  })

const OLD = ['MAS Notice FMS-N08 (2024)', 'ABS MEDIA RELEASE ENHANCED SAFEGUARDS (2025))']
const NEW = ['MAS Notice FSM-N08 (2024)', 'ABS MEDIA RELEASE ENHANCED SAFEGUARDS (2025)', 'NOTICE ON CYBER HYGIENE', 'NOTICE ON TECHNOLOGY RISK MANAGEMENT']

test('no app, lib or function code holds either spelling of the four names', () => {
  for (const file of ['app', 'lib', 'components', 'supabase/functions'].flatMap(codeFiles)) {
    const text = readFileSync(join(ROOT, file), 'utf8')
    for (const name of [...OLD, ...NEW]) assert.ok(!text.includes(name), `${file} holds "${name}"`)
  }
})

test('the FIDReC pack prints the document key, or else the title, as read from the database', () => {
  const source = readFileSync(join(ROOT, 'supabase/functions/run_fidrec_pack_v1/index.ts'), 'utf8')
  assert.match(source, /from\("regulatory_documents"\)\.select\("id, document_title, document_key, issue_date, effective_date"\)/)
  assert.match(source, /\(d\.document_key as string \| null\) \?\? \(d\.document_title as string\)/)
})

test('the corrected names fall in the same family of rules as the old ones', () => {
  for (const [before, after] of [[OLD[0], NEW[0]], [OLD[1], NEW[1]], ['NOTICE ON TECHNOLOGY RISK MANAGEMENT', NEW[2]], ['NOTICE ON CYBER HYGIENE', NEW[3]]]) {
    assert.equal(standardFamily({ document_key: after }), standardFamily({ document_key: before }), after)
  }
})
