// The patch's story dates (Elena, 11 and 12 Dec). Made-up case data only (tests/fixtures/fidrec-update).
// 1. The prompt line: the proof run of 12 Dec showed a story's payments keep their date when the date sits in the
//    payment's own sentence (10 of 10 reads, every prompt) and lose it about half the time when it sits in an earlier
//    sentence (v4 5 of 10, v3.1 4 of 10). Both prompts get a line letting a payment's date come from that sentence.
// 2. P-1, Fix A (approvals file, Part 15): where no disputed payment has a date, the rules are read as they stood on the
//    date the person discovered the scam, and the FIDReC pack says so once, where the rules start.
import assert from 'node:assert/strict'
import test from 'node:test'

import { fidrecPackBody } from '../../lib/server/facts/fidrec-pack-order.ts'
import { buildFactExtractionPrompt as buildV4 } from '../../supabase/functions/_shared/facts/extraction'
import { buildFactExtractionPrompt as buildV3 } from '../../supabase/functions/_shared/facts/extraction-v3'
import { buildFidrecUpdate } from '../../supabase/functions/_shared/facts/update/assemble.ts'
import { createFakeClauseProvider } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { RULES_READ_ON_DISCOVERY_LINE } from '../../supabase/functions/_shared/facts/update/rules-date.ts'
import { sectionInputFromSnapshot } from '../../supabase/functions/_shared/facts/update/section-input.ts'
import type { SnapshotFacts } from '../../supabase/functions/_shared/facts/validate-output.ts'
import { accountSrfCase } from '../fixtures/fidrec-update/index.ts'
import { corpus, evidenceIndex, GENERATED_ON } from './fidrec-pack-update-cases.ts'

// ---------------------------------------------------------------------------------------------------------------
// 1. The prompt line
// ---------------------------------------------------------------------------------------------------------------

const DATE_LINE = "A payment's date: where the payment's own sentence gives no date, use the date an earlier sentence gives for these events."

for (const [name, build] of [['fact-extract-v4', buildV4], ['fact-extract-v3.1', buildV3]] as const) {
  test(`${name}: the story prompt lets a payment's date come from an earlier sentence, once`, () => {
    const prompt = build('story', 'On 2 October 2026 I received an SMS. Minutes later S$100 was transferred out.')
    assert.equal(prompt.split(DATE_LINE).length - 1, 1, prompt)
  })
}

// ---------------------------------------------------------------------------------------------------------------
// 2. Fix A
// ---------------------------------------------------------------------------------------------------------------

const DISCOVERED = '2025-07-05'
const SENTENCE = "The payment dates are not confirmed by a statement. The rules below are read as they stood on 5 July 2025, the date the Complainant discovered the scam."

type Facts = Record<string, { value: unknown; label: string } | undefined>
const base = accountSrfCase.data.facts as unknown as Facts
const transactions = base.transactions!.value as Array<Record<string, unknown>>
/** The case as a story-only case: payments with no date, and the discovery date, or not. */
function storyOnly(opts: { dated?: boolean; discovered?: string | null; label?: string } = {}): SnapshotFacts {
  const facts: Facts = {
    ...base,
    transactions: { ...base.transactions!, value: opts.dated ? transactions : transactions.map((t) => ({ ...t, date: null })) },
  }
  if (opts.discovered !== null) facts.date_discovered = { value: opts.discovered ?? DISCOVERED, label: opts.label ?? 'claimant_only' }
  return facts as unknown as SnapshotFacts
}

const inputOf = (facts: SnapshotFacts) =>
  sectionInputFromSnapshot({ facts, evidenceIndex: [], institutionCode: null, ipLocations: [], provider: createFakeClauseProvider(corpus), generatedOn: GENERATED_ON })

test('P-1: the rules are read on the discovery date only where no disputed payment has a date', () => {
  assert.equal(inputOf(storyOnly()).rulesReadOn, DISCOVERED)
  assert.equal(inputOf(storyOnly({ label: 'confirmed' })).rulesReadOn, DISCOVERED)
  assert.equal(inputOf(storyOnly({ dated: true })).rulesReadOn, undefined, 'a dated payment: the payment dates rule')
  assert.equal(inputOf(storyOnly({ discovered: null })).rulesReadOn, undefined, 'no discovery date: nothing to read on')
  assert.equal(inputOf(storyOnly({ label: 'contradicted' })).rulesReadOn, undefined, 'a discovery date not usable')
  assert.equal(inputOf(storyOnly({ discovered: '2025-07-05T09:30:00+08:00' })).rulesReadOn, DISCOVERED, 'the day only')
})

const updateOf = (facts: SnapshotFacts) =>
  buildFidrecUpdate({
    facts,
    evidenceIndex: evidenceIndex(accountSrfCase),
    institutionCode: accountSrfCase.data.institution?.code ?? null,
    ipLocations: accountSrfCase.data.ipLocations,
    provider: createFakeClauseProvider(corpus),
    generatedOn: GENERATED_ON,
    firstClauseNumber: 1,
  })

test('P-1: the FIDReC line is the approved sentence, with the discovery date', () => {
  assert.equal(RULES_READ_ON_DISCOVERY_LINE('5 July 2025'), SENTENCE)
})

test('P-1: a story-only case gets the line once; a dated case or one with no discovery date gets none', async () => {
  assert.equal((await updateOf(storyOnly())).rendered.rulesDateLine, SENTENCE)
  assert.equal((await updateOf(storyOnly({ dated: true }))).rendered.rulesDateLine, null)
  assert.equal((await updateOf(storyOnly({ discovered: null }))).rendered.rulesDateLine, null)
})

test('P-1: with the discovery date, the rules are quoted where without it they were not held', async () => {
  // "Not held" flags only: with the rules read, more sections print, and the test corpus has statements under review.
  const notHeldOf = async (facts: SnapshotFacts) => (await updateOf(facts)).rendered.flags.filter((f) => f.code === 'clause_not_held').length
  const citationsOf = async (facts: SnapshotFacts) => (await updateOf(facts)).rendered.citations.length
  const without = storyOnly({ discovered: null })
  const fixA = storyOnly()
  assert.ok((await citationsOf(fixA)) > (await citationsOf(without)), 'more rules quoted')
  assert.ok((await notHeldOf(fixA)) < (await notHeldOf(without)), 'fewer rules not held')
  const said = (await updateOf(fixA)).rendered.citations.flatMap((c) => c.onDates)
  // A rule tied to an event of the institution's record (an activation, an alert) is read on that event's day, and a
  // rule read whatever the date on the day the pack is made; every other rule on the discovery date.
  const recordDays = ((base.access_events?.value ?? []) as Array<{ timestamp: string | null }>).map((e) => e.timestamp?.slice(0, 10))
  assert.ok(said.includes(DISCOVERED), said.join(', '))
  assert.ok(said.every((d) => d === DISCOVERED || d === GENERATED_ON || recordDays.includes(d)), said.join(', '))
})

test("P-1: the customer-fault section prints for a story-only case with the discovery date", async () => {
  const section = (u: Awaited<ReturnType<typeof updateOf>>) => u.rendered.sections.find((s) => s.id === 'customer_fault_definitions')
  assert.ok(section(await updateOf(storyOnly()))?.lines.length)
})

test('P-1: the pack prints the line once, first under the duties heading', async () => {
  const said: string[] = []
  const builder = new Proxy({}, {
    get: (_t, name) => async (...args: unknown[]) => {
      if (name === 'addBullet' || name === 'addParagraph') said.push(String(args[0]))
      if (name === 'addSubHeading') said.push(`## ${args[0]}`)
    },
  })
  await fidrecPackBody(builder as never, { update_sections: [], rules_date_line: SENTENCE } as never, 'Documents')
  const at = said.indexOf('## The institution’s duties and what the records show')
  assert.equal(said[at + 1], SENTENCE)
  assert.equal(said.filter((l) => l === SENTENCE).length, 1)

  said.length = 0
  await fidrecPackBody(builder as never, { update_sections: [] } as never, 'Documents')
  assert.ok(!said.includes(SENTENCE))
})
