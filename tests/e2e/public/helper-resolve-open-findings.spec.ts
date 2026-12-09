import { expect, test } from '@playwright/test'
import { resolveOpenFindings } from '../helpers/fresh-account'

// L-51 (gate run 48076455242, 8 Dec 2026): resolveOpenFindings read the next card 0.1 s after the facts reload, before
// the confirm screen had redrawn. It saw the card it had just answered (still drawn as "To check", its box ticked), so
// it ticked nothing; the page then redrew, the first open card had nothing ticked and "Save answer" stayed disabled.
// This stand-in confirm screen keeps that order: save, reload the facts, redraw a little later. No app, no staging.

const ORIGIN = 'https://confirm-screen.invalid'
const CASE_ID = 'case-l51'

const PAGE = `<!doctype html><html><body>
<p id="status"></p>
<div id="cards"></div>
<script>
const findings = [
  { id: 'told-bank', label: 'Did you tell your bank?', boxes: ['No', 'Not yet'], multi: false, status: 'open' },
  { id: 'payments', label: 'The payments you dispute', boxes: ['Payment of S$1,200 on 3 Oct', 'Payment of S$1,200 on 4 Oct'], multi: true, status: 'open' },
]
const picked = {}
function draw() {
  const open = findings.filter((f) => f.status === 'open').length
  document.getElementById('status').textContent = open ? open + ' left to check' : 'Everything is confirmed.'
  document.getElementById('cards').innerHTML = findings.map((f) => f.status === 'answered'
    ? '<div data-finding="' + f.id + '"><span>' + f.label + ':</span> <span>Answered</span></div>'
    : '<div data-finding="' + f.id + '"><fieldset><legend>' + f.label + ' <span>To check</span></legend>' +
      f.boxes.map((b, i) => '<label><input class="sr-only" type="' + (f.multi ? 'checkbox' : 'radio') + '" name="' + f.id + '" data-i="' + i + '">' + b + '</label>').join('') +
      '<button type="button" disabled>Save answer</button></fieldset></div>').join('')
  for (const card of document.querySelectorAll('[data-finding]')) {
    const button = card.querySelector('button')
    if (!button) continue
    const inputs = [...card.querySelectorAll('input')]
    inputs.forEach((input) => input.addEventListener('change', () => { button.disabled = !inputs.some((x) => x.checked) }))
    button.addEventListener('click', async () => {
      button.disabled = true
      button.textContent = 'Saving…'
      await fetch('/api/cases/${CASE_ID}/facts', { method: 'POST' })
      await fetch('/api/cases/${CASE_ID}/facts?stage=bank')
      // The facts reload has answered; the screen redraws a moment later.
      setTimeout(() => { findings.find((f) => f.id === card.dataset.finding).status = 'answered'; draw() }, 400)
    })
  }
}
draw()
</script></body></html>`

test('resolveOpenFindings waits for the answered card to redraw before reading the next one (L-51)', async ({ page }) => {
  test.setTimeout(60_000)
  await page.route(`${ORIGIN}/**`, (route) => {
    const url = new URL(route.request().url())
    if (url.pathname === '/confirm') return route.fulfill({ contentType: 'text/html', body: PAGE })
    if (url.pathname === `/api/cases/${CASE_ID}/facts`) return route.fulfill({ contentType: 'application/json', body: '{}' })
    return route.fulfill({ status: 404, body: '' })
  })
  await page.goto(`${ORIGIN}/confirm`)

  await resolveOpenFindings(page, CASE_ID, { stage: 'bank' })

  await expect(page.locator('[data-finding]').filter({ hasText: 'Answered' })).toHaveCount(2)
})
