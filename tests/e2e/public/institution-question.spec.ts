import { expect, test, type Page } from '@playwright/test'

// Elena, 1 Dec 2026: one question straight after the story, before sign-up. "No" stops: no account, no upload, no AI.

const QUESTION = 'Was a bank, card company, e-wallet or insurer involved in the payment?'
const STORY = 'A synthetic story: I paid a seller on a chat app for collectible cards and then he vanished.'

test.beforeEach(async ({ page }) => {
  await page.route('**/api/analytics/track**', (route) => route.fulfill({ status: 202, contentType: 'application/json', body: '{}' }))
  await page.route('**/api/funnel', (route) => route.fulfill({ status: 204 }))
})

async function submit(page: Page, story: string) {
  // The home page counts its visit once it is interactive; text typed before that is not kept.
  const ready = page.waitForRequest('**/api/funnel')
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await ready
  await page.getByRole('textbox', { name: 'Your story' }).fill(story)
  await page.getByRole('button', { name: 'Get my free evaluation' }).click()
}

test('"No" stops before sign-up, with no model call, and a mistake can be undone', async ({ page }) => {
  const calls: string[] = []
  page.on('request', (request) => {
    if (/\/api\/(router|triage|transcribe|cases|edge)\b/.test(request.url())) calls.push(request.url())
  })
  await submit(page, STORY)
  await expect(page.getByRole('heading', { name: QUESTION })).toBeVisible()
  await page.getByRole('button', { name: 'No', exact: true }).click()

  await expect(page.getByRole('heading', { name: "GuideBuoy can't help with this one" })).toBeVisible()
  await expect(page.getByRole('link', { name: 'ScamShield website' })).toHaveAttribute('href', 'https://www.scamshield.gov.sg/')
  await expect(page.getByRole('textbox', { name: 'Your story' })).toHaveCount(0)
  expect(new URL(page.url()).pathname).toBe('/')
  expect(calls).toEqual([])

  await page.getByRole('button', { name: 'I made a mistake, one was involved' }).click()
  await page.waitForURL(/\/sign-up/)
})

test('"Yes" carries on to sign-up', async ({ page }) => {
  await submit(page, STORY)
  await page.getByRole('button', { name: 'Yes', exact: true }).click()
  await page.waitForURL(/\/sign-up/)
})

test('a story that names a bank goes straight to sign-up', async ({ page }) => {
  await submit(page, 'A synthetic story: the money left my DBS account.')
  await page.waitForURL(/\/sign-up/)
})
