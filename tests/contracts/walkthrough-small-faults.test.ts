import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { factsStillChecking } from '../../hooks/state-machine/facts/use-case-facts'
import { tidyPackTitle } from '../../lib/facts'
import { PdfBuilder } from '../../lib/server/fidrec/build-case-pack-pdf'
import { readStatementRows, type Piece } from '../../supabase/functions/_shared/statement-rows'

// Faults from the staging run of 29 and 30 Nov 2026 (requirements 12.40). Synthetic values only.

// F1: the spinner stayed over the over-limit message until the page was reloaded.
test('after a failed request the screen shows the failure, not the earlier "still checking"', () => {
  assert.equal(factsStillChecking({ isPending: true, isError: false, data: undefined }), true)
  assert.equal(factsStillChecking({ isPending: false, isError: false, data: { inProgress: true } }), true)
  assert.equal(factsStillChecking({ isPending: false, isError: true, data: { inProgress: true } }), false)
  assert.equal(factsStillChecking({ isPending: false, isError: false, data: {} }), false)
  assert.match(readFileSync('components/state-machine/facts/confirm-facts-panel.tsx', 'utf8'), /if \(factsStillChecking\(facts\)\)/)
})

test("the bank pack on screen uses the one payments table, in the approved order", () => {
  const view = readFileSync('components/state-machine/layer2/report-view.tsx', 'utf8')
  assert.match(view, /<PaymentsTable rows=\{json\.disputed_transactions/)
  assert.doesNotMatch(view, /Object\.keys\(json\.disputed_transactions/)
})

// The statement's page footer was joined to the last payee on each page.
const piece = (str: string, x: number, y: number): Piece => ({ str, x, y, width: str.length * 5 })
test('words far below a row are not part of its description', () => {
  const page = [
    piece('Date', 40, 800), piece('Description', 110, 800), piece('Withdrawal (-)', 330, 800), piece('Balance (SGD)', 500, 800),
    piece('02/10/2026', 40, 780), piece('Funds Transfer', 110, 780), piece('20.00', 360, 780), piece('980.00', 520, 780),
    piece('TO: SAMPLE PAYEE', 110, 769), piece('REF SYN-0001', 110, 758),
    piece('SYNTHETIC FOOTER of this made-up page', 40, 60),
  ]
  const read = readStatementRows([page])
  assert.ok('payments' in read)
  assert.equal(read.payments[0].description, 'Funds Transfer TO: SAMPLE PAYEE REF SYN-0001')
})

test('a heading in a PDF keeps clear of the line above it', async () => {
  const builder = new PdfBuilder()
  await builder.init()
  const drawn: number[] = []
  const inner = builder as unknown as { fonts: { draw: (page: unknown, text: string, at: { y: number }) => Promise<void> } }
  const draw = inner.fonts.draw.bind(inner.fonts)
  inner.fonts.draw = async (page, text, at) => { drawn.push(at.y); await draw(page, text, at) }
  await builder.addBullet('My bank replied on 15 Aug 2026.')
  await builder.addSubHeading('Disputed transactions')
  assert.ok(drawn[0] - drawn[1] >= 20, `gap ${drawn[0] - drawn[1]}`)
})

// "The complainant states that disputed S$1,200 payment after phishing" as a title.
test('a pack title is never turned into a sentence', () => {
  assert.equal(tidyPackTitle('The complainant states that disputed S$1,200 payment after phishing'), 'Complaint about disputed payments')
  assert.equal(tidyPackTitle('It is not confirmed that payments followed a scam'), 'Complaint about disputed payments')
  assert.equal(tidyPackTitle('Disputed payment following phishing scam'), 'Disputed payment following phishing scam')
  assert.match(readFileSync('supabase/functions/run_fidrec_pack_v1/index.ts', 'utf8'), /tidyPackTitle\(/)
})
