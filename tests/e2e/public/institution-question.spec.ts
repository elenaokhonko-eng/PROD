import { expect, test, type Page } from '@playwright/test'
import { installMockRecorder } from '../helpers/mock-recorder'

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
  await expect(page.getByRole('textbox', { name: 'Your story' })).toBeHidden()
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

// The buttons are tapped as soon as they show. If the page is still scrolling the card into place, a tap can miss
// (iPhone Safari failed twice in 2 Dec runs). So once the question shows, nothing may move it.
test('the question holds still from the moment it shows', async ({ page }) => {
  await submit(page, STORY)
  const yes = page.getByRole('button', { name: 'Yes', exact: true })
  await yes.waitFor()
  const tops = await page.evaluate(
    () =>
      new Promise<number[]>((resolve) => {
        const button = [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Yes')!
        const seen: number[] = []
        const start = performance.now()
        const tick = () => {
          seen.push(Math.round(button.getBoundingClientRect().top * 10) / 10)
          if (performance.now() - start < 1500) requestAnimationFrame(tick)
          else resolve(seen)
        }
        tick()
      }),
  )
  expect(Math.max(...tops) - Math.min(...tops), `button top over 1.5 s: ${[...new Set(tops)].join(', ')}`).toBeLessThanOrEqual(1)
})

test('a story that names a bank is asked too', async ({ page }) => {
  await submit(page, 'A synthetic story: the money left my DBS account.')
  await expect(page.getByRole('heading', { name: QUESTION })).toBeVisible()
  expect(new URL(page.url()).pathname).toBe('/')
})

// A recording is sent for transcription when the person stops, as before (Elena, 2 Dec 2026). The one question comes
// afterwards, when the story is submitted, before sign-up.
async function record(page: Page) {
  const sent: string[] = []
  await installMockRecorder(page)
  await page.route('**/api/transcribe', (route) => {
    sent.push(route.request().url())
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ transcription: STORY }) })
  })
  const ready = page.waitForRequest('**/api/funnel')
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await ready
  await page.getByRole('button', { name: 'Record my story' }).click()
  await page.getByRole('button', { name: /Start recording/ }).click()
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByRole('textbox', { name: 'Your story' })).toHaveValue(STORY)
  expect(sent).toHaveLength(1)
  await expect(page.getByRole('heading', { name: QUESTION })).toHaveCount(0)
}

test('a recording is sent when the person stops; the question comes after, then sign-up', async ({ page }) => {
  await record(page)
  await page.getByRole('button', { name: 'Get my free evaluation' }).click()
  await expect(page.getByRole('heading', { name: QUESTION })).toBeVisible()
  await page.getByRole('button', { name: 'Yes', exact: true }).click()
  await page.waitForURL(/\/sign-up/)
})

test('after "No" on a recorded story: the stop screen, no account', async ({ page }) => {
  await record(page)
  await page.getByRole('button', { name: 'Get my free evaluation' }).click()
  await page.getByRole('button', { name: 'No', exact: true }).click()
  await expect(page.getByRole('heading', { name: "GuideBuoy can't help with this one" })).toBeVisible()
  expect(new URL(page.url()).pathname).toBe('/')
  await page.getByRole('button', { name: 'I made a mistake, one was involved' }).click()
  await page.waitForURL(/\/sign-up/)
})
