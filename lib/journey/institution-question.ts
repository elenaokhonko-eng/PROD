// Elena, 1 Dec 2026: GuideBuoy prepares disputes with a bank, card company, e-wallet or insurer. One question asks
// whether one was involved, straight after the story and before sign-up. No AI reads the story for it.

export const INSTITUTION_QUESTION = 'Was a bank, card company, e-wallet or insurer involved in the payment?'
export const STOP_TITLE = "GuideBuoy can't help with this one"
export const STOP_BODY =
  'GuideBuoy prepares disputes with a bank, card company, e-wallet or insurer. If none of them was involved in your payment, there is no dispute for us to prepare.'
export const STOP_BACK = 'I made a mistake, one was involved'
export const INSTITUTION_NAME_REQUIRED = 'Enter the name of the bank, card company, e-wallet or insurer.'

// Everyone is asked, except a person who paid before telling their story: the server says who (/api/story-question).
// Any failure to find out means the question is asked.
export async function mustAskInstitutionQuestion(fetcher: typeof fetch = fetch): Promise<boolean> {
  try {
    const response = await fetcher('/api/story-question', { cache: 'no-store' })
    if (!response.ok) return true
    return ((await response.json()) as { ask?: unknown }).ask !== false
  } catch {
    return true
  }
}

const PLACEHOLDERS = new Set(['none', 'na', 'nil', 'notapplicable'])

/** False for a blank, a placeholder such as "None" or "N/A", or an answer with no letters. */
export function isInstitutionName(value: string | null | undefined): boolean {
  const letters = (value ?? '').toLowerCase().replace(/[^\p{L}]/gu, '')
  return letters.length > 0 && !PLACEHOLDERS.has(letters)
}

// A story answered "No" is kept in the tab, but is not turned into a case if the person signs up anyway.
const STOPPED_KEY = 'gb_stopped_story'

export function rememberStoppedStory(story: string | null) {
  try {
    if (story === null) sessionStorage.removeItem(STOPPED_KEY)
    else sessionStorage.setItem(STOPPED_KEY, story.trim())
  } catch {
    // Without browser storage there is no saved draft to import either.
  }
}

export function isStoppedStory(story: string) {
  try {
    return sessionStorage.getItem(STOPPED_KEY) === story.trim()
  } catch {
    return false
  }
}
