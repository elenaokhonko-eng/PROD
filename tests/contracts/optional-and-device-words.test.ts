// A-19 and A-20 (Elena, 1 Dec 2026, 00:35): an optional item that is not provided is labelled "Optional:", not
// "Missing:"; a pack says whose device it is as "the Complainant's", "not the Complainant's" or "the Complainant is not
// sure". On screen the choices stay "mine", "not mine" and "I'm not sure". Synthetic values only.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { assembleBankPack, bankPackFallback } from '../../supabase/functions/_shared/facts/bank-pack.ts'
import { assembleFidrecPack, fidrecPackFallback, fidrecRouteFromFacts } from '../../supabase/functions/_shared/facts/fidrec-pack.ts'
import { evidenceLists } from '../../supabase/functions/_shared/facts/free-sections.ts'
import type { SnapshotFacts } from '../../supabase/functions/_shared/facts/validate-output.ts'
import { checklistStatus } from '../../lib/types/report.ts'
import { accountSrfCase } from '../fixtures/fidrec-update/index.ts'

test('A-19: what each checklist line is labelled', () => {
  assert.equal(checklistStatus({ present: false, optional: true }), 'Optional')
  assert.equal(checklistStatus({ present: false }), 'Missing')
  assert.equal(checklistStatus({ present: true }), 'Shown')
  assert.equal(checklistStatus({ present: true, differs: true }), 'Differs')
})

test('A-19: the optional suggestions are marked optional, in the printed list and on screen', () => {
  const facts = { ...(accountSrfCase.data.facts as object), account_types: { value: ['credit_card'], label: 'confirmed' } } as unknown as SnapshotFacts
  const update = { sections: [], citations: [], statements: [], flags: [], generatedOn: '2026-12-01' }
  const pack = assembleFidrecPack({ prose: fidrecPackFallback(facts), source: 'fallback', facts, findings: [], evidenceIndex: [], route: fidrecRouteFromFacts(facts, '2026-12-01'), finalReplyUsed: false, update })
  const optional = (list: Array<{ label: string; optional?: boolean }>) => list.filter((i) => i.optional).map((i) => i.label)
  assert.equal(optional(pack.evidence_checklist).length, 1, 'the police reply')
  assert.equal(optional(pack.screen_checklist).length, 2, 'the police reply and the credit bureau report')
  const bank = assembleBankPack({ prose: bankPackFallback(facts), source: 'fallback', facts, findings: [], update: { requests: [], requestsOpening: null, creditBureauSuggestion: 'Synthetic suggestion. This is optional.', remedy: [], section8: [], citations: [], statements: [], flags: [], generatedOn: '2026-12-01' } as never })
  assert.deepEqual(optional(bank.evidence_checklist), ['Synthetic suggestion. This is optional.'])
})

test('A-19: both pack files and the FIDReC screen use the one label rule', () => {
  for (const path of ['lib/server/facts/bank-pack-pdf.ts', 'lib/server/facts/fidrec-pack-pdf.ts', 'components/state-machine/layer3/fidrec-pack-view.tsx']) {
    assert.match(readFileSync(path, 'utf8'), /checklistStatus\(item\)/, path)
  }
})

const device = (answer: 'mine' | 'not_mine' | 'not_sure') => ({
  device_recognition: { value: [{ deviceRef: 'dev-ex', deviceLabel: 'Phone model EX-1', firstSeenAt: null, answer }], label: 'confirmed' },
}) as never
const line = (answer: 'mine' | 'not_mine' | 'not_sure', voice: 'you' | 'complainant') => {
  const lists = evidenceLists(device(answer), [], { voice })
  return [...lists.shown, ...lists.missing].join('\n')
}

test('A-20: whose device, as a pack prints it; the screen keeps its choices', () => {
  assert.ok(line('mine', 'complainant').includes("Phone model EX-1: the Complainant's."), line('mine', 'complainant'))
  assert.ok(line('not_mine', 'complainant').includes("Phone model EX-1: not the Complainant's."), line('not_mine', 'complainant'))
  assert.ok(line('not_sure', 'complainant').includes('Phone model EX-1: the Complainant is not sure.'), line('not_sure', 'complainant'))
  assert.ok(line('mine', 'you').includes('Phone model EX-1: mine.'), line('mine', 'you'))
  assert.ok(line('not_mine', 'you').includes('Phone model EX-1: not mine.'), line('not_mine', 'you'))
})
