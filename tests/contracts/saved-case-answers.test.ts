import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { JOURNEY_KEYS } from '../../lib/facts'

// Gate run 46373630433 (30 Nov 2026): since 28 Nov the app treats the police answer as "the bank questions are
// answered", and a pack bought without a free evaluation asks the intake questions too. The browser tests' saved cases
// had neither, so they showed the questions instead of the screen under test. These pins hold the data to the app.

const seed = readFileSync('scripts/seed-harbor-staging-fixtures.ts', 'utf8')
const disposable = readFileSync('tests/e2e/helpers/disposable-records.ts', 'utf8')

test('a saved or disposable case past the bank questions has the answer the app looks for', () => {
  assert.match(readFileSync('hooks/state-machine/facts/use-journey-answered.ts', 'utf8'), /JOURNEY_KEYS\.policeReport/)
  for (const source of [seed, disposable]) assert.ok(source.includes(`'${JOURNEY_KEYS.policeReport}'`))
})

test('a saved paid case without a free evaluation has its intake answers, so it shows the facts step', () => {
  for (const family of ['layer2ConfirmBankFacts', 'layer3Tier2']) {
    const start = seed.indexOf(`add('${family}'`)
    const block = seed.slice(start, seed.indexOf("add('", start + 5))
    assert.match(block, /await seeder\.intakeResponses\(id\)/, family)
  }
})
