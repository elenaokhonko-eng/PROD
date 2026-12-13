// How a clause is named inside a sentence ("paragraph 4.7 of …"). A reference that already names its kind prints as it
// is: "Paragraph paragraph 4, sentence 2" was printed for the ABS card provisioning measures (Elena, 9 Dec 2026).

import assert from 'node:assert/strict'
import test from 'node:test'

import { clauseWords } from '../../supabase/functions/_shared/facts/update/render.ts'

test('"paragraph" goes only before a bare number; a reference that names its kind prints as it is', () => {
  assert.equal(clauseWords('mas.eupg/4.7'), 'paragraph 4.7')
  assert.equal(clauseWords('mas.eupg/4.7', '4.7(a)'), 'paragraph 4.7(a)')
  assert.equal(clauseWords('mas.eupg/fn20'), 'footnote 20')
  assert.equal(clauseWords('visa.core_rules/11.8.5', '11.8.5'), 'section 11.8.5')
  assert.equal(clauseWords('abs.media_2025_02_card_provisioning/4.2', 'paragraph 4, sentence 2'), 'paragraph 4, sentence 2')
  assert.equal(clauseWords('abs.media_2025_02_card_provisioning/4.2', 'Paragraph 4, sentence 2'), 'Paragraph 4, sentence 2')
  assert.equal(clauseWords('example.terms/b.15', 'Section B, clause 15'), 'Section B, clause 15')
  assert.equal(clauseWords('example.terms/5', 'clause 5'), 'clause 5')
  assert.equal(clauseWords('example.terms/fn3', 'footnote 3'), 'footnote 3')
})
