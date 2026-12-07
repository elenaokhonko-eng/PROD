import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

// L-19 (walkthrough of b8c632f, Elena 7 Dec 2026): the buy button says what the home page offers, "Prepare my Bank
// Complaint". Only the button changes; the card title above it names the product and stays.

const CTA = 'components/state-machine/transition/buy-report-cta.tsx'

test('the bank buy button reads "Prepare my Bank Complaint" and the card title is kept', () => {
  const source = readFileSync(CTA, 'utf8')
  assert.match(source, />\s*Prepare my Bank Complaint\s*<ArrowRight/)
  assert.ok(!source.includes('Get Bank dispute pack'), 'the old button label is gone')
  assert.ok(source.includes('<CardTitle>Get your Bank dispute pack</CardTitle>'), 'the card title stays')
})

test('no browser test looks for the bank buy button by its old name', () => {
  const files = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]))
  const stale = files('tests/e2e').filter((f) => f.endsWith('.ts') && readFileSync(f, 'utf8').includes('Get Bank dispute pack'))
  assert.deepEqual(stale, [])
})
