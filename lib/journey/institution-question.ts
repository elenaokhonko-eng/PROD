// Elena, 1 Dec 2026: GuideBuoy prepares disputes with a bank, card company, e-wallet or insurer. One question asks
// whether one was involved, straight after the story and before sign-up. No AI reads the story for it.

export const INSTITUTION_QUESTION = 'Was a bank, card company, e-wallet or insurer involved in the payment?'
export const STOP_TITLE = "GuideBuoy can't help with this one"
export const STOP_BODY =
  'GuideBuoy prepares disputes with a bank, card company, e-wallet or insurer. If none of them was involved in your payment, there is no dispute for us to prepare.'
export const STOP_BACK = 'I made a mistake, one was involved'
export const INSTITUTION_NAME_REQUIRED = 'Enter the name of the bank, card company, e-wallet or insurer.'

// PROPOSED to Elena, not yet approved. A story naming one of these skips the question. Names only: words such as
// "bank", "card" or "wallet" would skip it for "bank in the money" or "trading cards". Names that are also everyday
// words are listed in full ("Trust Bank", "Income Insurance"), and "FWD", "Wise" and "Grab" are left out.
export const NAMED_INSTITUTIONS = [
  'DBS', 'POSB', 'OCBC', 'UOB', 'Standard Chartered', 'StanChart', 'Citibank', 'HSBC', 'Maybank', 'CIMB',
  'Bank of China', 'ICBC', 'RHB', 'GXS', 'MariBank', 'Trust Bank',
  'American Express', 'Amex',
  'Revolut', 'YouTrip', 'PayLah', 'GrabPay', 'ShopeePay',
  'AIA', 'Great Eastern', 'Prudential', 'Manulife', 'Singlife', 'Income Insurance',
] as const

const NAMED = new RegExp(`\\b(${NAMED_INSTITUTIONS.join('|')})\\b`, 'i')

export const storyNamesAnInstitution = (story: string) => NAMED.test(story)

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
