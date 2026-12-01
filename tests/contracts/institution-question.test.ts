import assert from 'node:assert/strict'
import test from 'node:test'
import { PUT } from '../../app/api/cases/[caseId]/responses/route'
import {
  INSTITUTION_NAME_REQUIRED,
  INSTITUTION_QUESTION,
  STOP_BACK,
  STOP_BODY,
  STOP_TITLE,
  isInstitutionName,
  storyNamesAnInstitution,
} from '../../lib/journey/institution-question'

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

test('a story that names an institution skips the question', () => {
  for (const story of [
    'The money left my DBS account.',
    'i used paylah to send it',
    'My OCBC, then my UOB card.',
    'Standard Chartered called me.',
    'It was charged to my Amex.',
    'The Great Eastern agent sold me this policy.',
    'DBS’s hotline never answered.',
  ]) assert.equal(storyNamesAnInstitution(story), true, story)
})

test('everything else is asked, including words that only sound financial', () => {
  for (const story of [
    'I paid a seller on a chat app for some collectible cards and then he vanished.',
    'He asked me to bank in the money.',
    'I transferred my savings to him.',
    'The seller said trust me, my income depends on it, wise up and grab the deal.',
    'He sent the fwd message about a card game.',
    '',
  ]) assert.equal(storyNamesAnInstitution(story), false, story)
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
