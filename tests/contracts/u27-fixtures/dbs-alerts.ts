// U-27 (requirements 15.13): a made-up file of DBS alert screenshots, as the transcription step would copy it.
// Every value is invented: accounts, cards, payees, references, amounts and times. No real file is used.
// It holds what U-27.6 and U-27.7 ask the made-up file to hold: identical alerts in the same minute; messages cut off at
// the top and the bottom of a screenshot; limit changes by SMS and by email; pages out of time order; a phone date
// line; messages with no year; messages with no time; two screenshots showing the same run of messages; a one-time
// code; a token set-up, its cooling notice and a second set-up on another day; a card alert in a foreign currency; a
// card added to a wallet; a card-blocked notice; all three date forms; the four sender prefixes.

import type { PageReading } from '../../../supabase/functions/_shared/facts/alerts/types.ts'

const sms = (page: number, order: number, text: string, extra: Partial<PageReading['entries'][number]> = {}) => ({
  page, order, source_kind: 'sms_screenshot' as const, complete: true, sender: 'DBS', subject: '', sent_line: '',
  phone_time_line: '', text, redacted: false, ...extra,
})

export const PAYNOW_2400 =
  'Fr DBS: Successful PayNow: S$2,400.00 from A/C ending 4821 to KALLANG TRADING (UEN ending 901A), 02 Oct 10:02 SGT. If unauthorised, call DBS hotline.'
export const PAYNOW_1600 =
  'Fr DBS: Successful PayNow: S$1,600.00 from A/C ending 4821 to KALLANG TRADING (UEN ending 901A), 02 Oct 10:05 SGT. If unauthorised, call DBS hotline.'

/**
 * Five screenshots, in the order the person put them in the file (not time order). Pages 1, 2, 3 and 5 are screenshots
 * of one SMS thread; page 4 is an email, so it is never stitched to them.
 */
export const MADE_UP_DBS_FILE: PageReading[] = [
  {
    page: 1, ok: true, entries: [
      // Cut off at the top of the screenshot.
      sms(1, 1, 'to KALLANG TRADING (UEN ending 901A), 02 Oct 09:58 SGT. If unauthorised, call DBS hotline.', { complete: false }),
      sms(1, 2, "Fr DBS: You've increased your DBS/POSB transfer limit to S$5,000.00 on 02 Oct 09:40. If unauthorised, call DBS hotline.", { phone_time_line: 'Thu, 2 Oct' }),
      sms(1, 3, "Fr DBS: You've increased your other bank's daily limit to S$5,000.00 on 02 Oct 09:41. If unauthorised, call DBS hotline."),
      // Two real alerts with the same words in the same minute.
      sms(1, 4, PAYNOW_2400),
      sms(1, 5, PAYNOW_2400),
      // Cut off at the bottom.
      sms(1, 6, 'Fr DBS: Successful PayNow: S$1,600.00 from A/C ending 4821 to', { complete: false }),
    ],
  },
  {
    // The next screenshot starts with the same run as the end of page 1.
    page: 2, ok: true, entries: [
      sms(2, 1, PAYNOW_2400),
      sms(2, 2, PAYNOW_2400),
      sms(2, 3, PAYNOW_1600),
      sms(2, 4, 'DBS: A card txn of USD250.00 from DBS/POSB card was completed. If unauthorised, call DBS hotline.'),
      sms(2, 5, '<DBS> Your DBS/POSB Card ending 7730 was used for multiple transactions today. If it is unauthorised, please call DBS hotline.'),
      sms(2, 6, 'DBS: Enjoy weekend cashback on dining with your card. T&Cs apply.'),
    ],
  },
  {
    // Earlier than pages 1 and 2: the token set-ups.
    page: 3, ok: true, entries: [
      sms(3, 1, "You've set up your digital token on 28/09 21:10. As a safety precaution, high risk transactions can only be done in 12 hours. If unauthorised, call DBS hotline."),
      sms(3, 2, "ALERT: DO NOT share this OTP with anyone. You're setting up your DBS digital token which can be used to approve online transactions such as payments and transfers, adding a new payee and updating your contact details. If unauthorised, call DBS hotline. To proceed, enter [code]. 02/10 09:30", { redacted: true }),
      sms(3, 3, "You've set up your digital token on 02/10 09:33. As a safety precaution, high risk transactions can only be done in 12 hours. If unauthorised, call DBS hotline."),
      sms(3, 4, 'As a safety precaution, your digital token set up at 02/10 09:33 can only be used for high risk transactions in 12 hours. If unauthorised, call DBS hotline.'),
    ],
  },
  {
    page: 4, ok: true, entries: [{
      page: 4, order: 1, source_kind: 'email_screenshot', complete: true, sender: 'ibanking.alert@dbs.example',
      subject: 'digibank Alert - Successful limit update', sent_line: 'Thu, 02 Oct 2026 09:42', phone_time_line: '',
      text: "Transaction Ref: 7700012345\nYou've successfully updated your limit for Interbank payments.\nDate and Time: 02 Oct 09:42 (SGT)\nPrevious Limit: S$1,000.00\nNew Limit: S$5,000.00",
      redacted: false,
    }],
  },
  {
    page: 5, ok: true, entries: [
      sms(5, 1, "You've successfully added your DBS/POSB card ending 7730 to HarbourPay to pay using the mobile wallet. If unauthorised, call DBS hotline."),
      sms(5, 2, 'Dear Customer, for security reasons, your card number ending 7730 has been blocked from use. Please call DBS hotline immediately.'),
      // Matches no pattern, holds a date and a time: kept as "alert sent".
      sms(5, 3, 'DBS: A new payee KALLANG TRADING was added to your account on 02 Oct 10:30 SGT.'),
    ],
  },
]

/** The made-up statement's payments for the same case: the three PayNow transfers on 2 Oct 2026. */
export const STATEMENT_PAYMENTS = [
  { date: '2026-10-02' },
  { date: '2026-10-02' },
  { date: '2026-10-02' },
]
