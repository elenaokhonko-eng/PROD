import assert from 'node:assert/strict'
import test from 'node:test'
import { buildAccountAccessSequence } from '../../supabase/functions/_shared/facts/rules/account-access-sequence.ts'
import { createFakeClauseProvider, type SectionInput, type SectionLine } from '../../supabase/functions/_shared/facts/update/contract.ts'
import { fidrecPackBody } from '../../lib/server/facts/fidrec-pack-order.ts'
import { cardOnlyCase, syntheticCorpus } from '../fixtures/fidrec-update/index.ts'

// G-4 (Elena, 2 Dec 2026): one chronology line in place of the two for the report to the institution, with
// "the disputed payments were reported" (not "the scam was reported"). Made-up case only.

const fake = createFakeClauseProvider(syntheticCorpus)
const step9 = async (patch: Partial<SectionInput> = {}) => {
  const r = await buildAccountAccessSequence({ ...cardOnlyCase.data, provider: fake, ...patch })
  return r.lines.find((l): l is Extract<SectionLine, { kind: 'text' }> => l.kind === 'text' && l.step === 9)!
}
const BLOCK = 'The record shows the card blocked at 08:45 on 13 September 2025.'

test('G-4b: only the Complainant states the report, so one line says so, then the block', async () => {
  const line = await step9()
  assert.equal(line.text, `The complainant states that the disputed payments were reported to the institution. ${BLOCK}`)
  assert.deepEqual(line.evidenceIds, ['E4'])
  assert.equal(line.at, '2025-09-13')
})

test('G-4a: a document also shows the report, so the line names it, and the end names only the block record', async () => {
  const line = await step9({ evidenceIds: { ...cardOnlyCase.data.evidenceIds, reported_to_bank: ['E3'] } })
  assert.equal(line.text, `The complainant states, and E3 shows, that the disputed payments were reported to the institution. ${BLOCK}`)
  assert.deepEqual(line.evidenceIds, ['E4'])
})

test('G-4a with two documents names both', async () => {
  const line = await step9({ evidenceIds: { ...cardOnlyCase.data.evidenceIds, reported_to_bank: ['E3', 'E5'] } })
  assert.match(line.text, /^The complainant states, and E3 and E5 show, that the disputed payments were reported to the institution\. /)
})

test('no record of a block: the line says so and ends with no record number', async () => {
  const facts = structuredClone(cardOnlyCase.data.facts)
  facts.access_events = { ...facts.access_events!, value: facts.access_events!.value.filter((e) => e.kind !== 'account_blocked') } as never
  const line = await step9({ facts, evidenceIds: { ...cardOnlyCase.data.evidenceIds, access_events: [] } })
  assert.match(line.text, /^The complainant states that the disputed payments were reported to the institution\. The records provided do not show the card blocked\.$/)
  assert.deepEqual(line.evidenceIds, [])
})

test('no date for the report: the line is as before', async () => {
  const facts = structuredClone(cardOnlyCase.data.facts)
  facts.reported_to_bank = { ...facts.reported_to_bank!, value: { ...facts.reported_to_bank!.value, date: null } } as never
  const line = await step9({ facts })
  assert.match(line.text, /^The records provided do not show when the complainant reported to the institution\./)
})

const REPORT_ENTRY = `The Complainant states that the disputed payments were reported to the institution. ${BLOCK} (E4)`
async function chronologyOf(timeline: Array<{ date?: string; event: string }>, entryAt: string) {
  const said: string[] = []
  const builder = new Proxy({}, {
    get: (_t, name) => async (...args: unknown[]) => {
      if (name === 'addBullet' || name === 'addParagraph') said.push(String(args[0]))
      if (name === 'addSubHeading') said.push(`## ${args[0]}`)
    },
  })
  const pack = {
    timeline,
    update_sections: [{
      id: 'account_access_sequence', heading: 'The sequence the records show',
      lines: [{ kind: 'bullet', text: `9. ${REPORT_ENTRY}`, entry: REPORT_ENTRY, at: entryAt }],
    }],
  }
  await fidrecPackBody(builder as never, pack as never, 'Documents')
  return said.slice(said.indexOf('## Chronology') + 1).filter((l) => !l.startsWith('## ')).slice(0, 3)
}

test('the chronology says the report once where both lines are from the same day', async () => {
  const lines = await chronologyOf([{ date: '2025-09-13', event: 'The Complainant reported the scam to the institution' }], '2025-09-13')
  const reports = lines.filter((l) => /reported/.test(l))
  assert.deepEqual(reports, [`13 Sep 2025: ${REPORT_ENTRY}`])
})

test('both lines stay where the two days differ', async () => {
  const lines = await chronologyOf([{ date: '2025-09-12', event: 'The Complainant reported the scam to the institution' }], '2025-09-13')
  assert.equal(lines.filter((l) => /reported/.test(l)).length, 2, lines.join('\n'))
})

test('other chronology entries are not touched', async () => {
  const lines = await chronologyOf([
    { date: '2025-09-13', event: 'The Complainant reported the scam to the institution' },
    { date: '2025-09-13', event: 'The Complainant reported the scam to the police' },
  ], '2025-09-13')
  assert.ok(lines.some((l) => /police/.test(l)), lines.join('\n'))
})
