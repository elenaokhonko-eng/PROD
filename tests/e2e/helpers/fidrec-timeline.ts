import type { Locator, Page } from '@playwright/test'
import { expect } from '../fixtures/harbor-test'

import { timelineDates, type TimelineAnswer } from './synthetic-dates'

export { daysAgo, FINAL_REPLY_TEN_DAYS_AGO, type TimelineAnswer } from './synthetic-dates'

// CR-2: the timeline questionnaire after buying the FIDReC pack.
export async function answerTimeline(page: Page, answer: TimelineAnswer): Promise<void> {
  const form: Locator = page.locator('[data-fidrec-timeline]')
  await expect(form).toBeVisible({ timeout: 120_000 })
  const choose = (question: string, value: 'yes' | 'no' | 'answer' | 'looking') => form.locator(`input[name="${question}"][value="${value}"]`).check()
  const { complaint, reply } = timelineDates(answer)
  await choose('complained', complaint === null ? 'no' : 'yes')
  if (complaint !== null) {
    await form.locator('input[name="complaint-date"]').fill(complaint)
    await choose('answered', answer.reply === 'looking' ? 'looking' : answer.reply ? 'answer' : 'no')
    if (answer.reply && answer.reply !== 'looking') {
      await choose('final', answer.reply.final ? 'yes' : 'no')
      await form.locator('input[name="reply-date"]').fill(reply!)
    }
  }
  await form.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(form).toHaveCount(0, { timeout: 60_000 })
}
