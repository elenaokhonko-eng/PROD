import assert from 'node:assert/strict'
import test from 'node:test'
import { buildFactExtractionPrompt as buildV4 } from '../../supabase/functions/_shared/facts/extraction'
import { buildFactExtractionPrompt as buildV3 } from '../../supabase/functions/_shared/facts/extraction-v3'

// Elena, 11 Dec (route R2, the patch): a card statement has a transaction date and a posting date, and the payment's
// date is the day the card was charged. The same line goes into both prompts, switch on (v4) and off (v3).
// Synthetic content only.
const CARD_LINE = 'use the date the card was charged, not the posting date'
const statement = 'Trans date  Post date  Description  Amount\n02 Oct  03 Oct  SYNTHETIC MERCHANT  S$350.00'

for (const [name, build] of [['fact-extract-v4', buildV4], ['fact-extract-v3.1', buildV3]] as const) {
  test(`${name}: every source gets the card-charged date line`, () => {
    for (const sourceType of ['story', 'answer', 'document'] as const) {
      const prompt = build(sourceType, statement)
      assert.ok(prompt.includes(CARD_LINE), `${sourceType} prompt has no card line`)
      assert.equal(prompt.split(CARD_LINE).length - 1, 1, `${sourceType} prompt has the card line more than once`)
    }
  })
}
