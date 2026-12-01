import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { PUT } from '../../app/api/cases/[caseId]/responses/route'
import { GET } from '../../app/api/story-question/route'
import * as question from '../../lib/journey/institution-question'
import { paidCaseAwaitsStory } from '../../lib/server/story-question'

const { INSTITUTION_NAME_REQUIRED, INSTITUTION_QUESTION, STOP_BACK, STOP_BODY, STOP_TITLE, isInstitutionName } = question

// Elena, 1 Dec 2026: one question straight after the story and before sign-up. No AI reads the story for it.

test('the question and the stop screen use her words', () => {
  assert.equal(INSTITUTION_QUESTION, 'Was a bank, card company, e-wallet or insurer involved in the payment?')
  assert.equal(STOP_TITLE, "GuideBuoy can't help with this one")
  assert.equal(
    STOP_BODY,
    'GuideBuoy prepares disputes with a bank, card company, e-wallet or insurer. If none of them was involved in your payment, there is no dispute for us to prepare.',
  )
  assert.equal(STOP_BACK, 'I made a mistake, one was involved')
})

test('there is no list of names that skips the question', () => {
  assert.deepEqual(Object.keys(question).filter((name) => /NAMED|storyNames/i.test(name)), [])
  assert.doesNotMatch(readFileSync('components/landing/narrative-capture.tsx', 'utf8'), /storyNamesAnInstitution/)
})

test('the question is left out only when the server says so', async () => {
  const answers = (body: unknown, ok = true) => (async () => ({ ok, json: async () => body })) as unknown as typeof fetch
  assert.equal(await question.mustAskInstitutionQuestion(answers({ ask: false })), false)
  assert.equal(await question.mustAskInstitutionQuestion(answers({ ask: true })), true)
  assert.equal(await question.mustAskInstitutionQuestion(answers({})), true)
  assert.equal(await question.mustAskInstitutionQuestion(answers({ ask: false }, false)), true)
  assert.equal(await question.mustAskInstitutionQuestion((async () => { throw new Error('offline') }) as unknown as typeof fetch), true)
})

// Only a person who paid before telling their story is not asked (1 Dec 2026). A checkout left unpaid also leaves a
// case waiting for its story, so the payment itself is looked for.
function database(waiting: string[], purchases: { case_id: string; payment_status: string }[]) {
  return {
    from(table: string) {
      const filters: [string, unknown][] = []
      const query = {
        select: () => query,
        not: () => query,
        is: () => query,
        eq: (column: string, value: unknown) => (filters.push([column, value]), query),
        in: (column: string, values: unknown[]) => (filters.push([column, values]), query),
        then: (resolve: (result: unknown) => unknown) => {
          if (table === 'cases') return resolve({ data: waiting.map((id) => ({ id })), error: null })
          const rows = purchases.filter((row) =>
            filters.every(([column, value]) => {
              const held = row[column as keyof typeof row]
              return Array.isArray(value) ? value.includes(held) : held === value
            }),
          )
          return resolve({ data: rows, error: null })
        },
      }
      return query
    },
  }
}

test('a paid case waiting for its story is the only reason not to ask', async () => {
  const paid = (db: unknown) => paidCaseAwaitsStory(db as Parameters<typeof paidCaseAwaitsStory>[0], 'person')
  assert.equal(await paid(database([], [])), false)
  assert.equal(await paid(database(['a'], [])), false)
  assert.equal(await paid(database(['a'], [{ case_id: 'a', payment_status: 'pending' }])), false)
  assert.equal(await paid(database(['a'], [{ case_id: 'a', payment_status: 'refunded' }])), false)
  assert.equal(await paid(database(['a'], [{ case_id: 'a', payment_status: 'paid' }])), true)
  assert.equal(await paid(database(['a'], [{ case_id: 'another', payment_status: 'paid' }])), false)
})

test('someone not signed in is asked', async () => {
  const response = await GET()
  assert.deepEqual(await response.json(), { ask: true })
})

test('a placeholder is not an institution name', () => {
  for (const value of ['', '   ', 'None', 'none.', 'NONE', 'N/A', 'n.a.', 'NA', 'nil', 'Not applicable', '-', '??', '123'])
    assert.equal(isInstitutionName(value), false, JSON.stringify(value))
  for (const value of ['DBS', 'Synthetic Bank', 'Nanyang Credit', 'AIA'])
    assert.equal(isInstitutionName(value), true, value)
})

const claims = Buffer.from(JSON.stringify({ supabase_uuid: '00000000-0000-4000-8000-000000000001' })).toString('base64url')

const save = (value: string) =>
  PUT(
    new Request('http://localhost/api/cases/c/responses', {
      method: 'PUT',
      headers: { authorization: `Bearer x.${claims}.y`, 'content-type': 'application/json' },
      body: JSON.stringify({
        responses: [
          { question_key: 'account_details', response_value: 'x' },
          { question_key: 'institution_name', response_value: value },
        ],
      }),
    }),
    { params: Promise.resolve({ caseId: '00000000-0000-4000-8000-000000000002' }) },
  )

test('the server refuses a placeholder before it saves anything', async () => {
  delete process.env.NEXT_PUBLIC_SUPABASE_URL
  for (const value of ['None', 'N/A', '  ']) {
    const response = await save(value)
    assert.equal(response.status, 400, value)
    assert.deepEqual(await response.json(), { error: INSTITUTION_NAME_REQUIRED })
  }
  // A name gets past the check, as far as the database, which this test has not configured.
  assert.equal((await save('DBS')).status, 500)
})
