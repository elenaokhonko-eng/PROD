# Staging walkthrough: U-27 with W-2 to W-4, switch on (about 45 minutes)

For Elena, 14 Dec 2026, prepared by agent 2. Release `release/u27-w24-2026-12-14` (`a8579559`, or the commit that
replaces it if the type-check errors are fixed first): `feat/u27-alert-transcription` with W-2 to W-4 (`3af4ce2b`).
**W-1 is not in this release**, so nothing here checks the back button.

**Start only when agent 1 says:** the release is deployed on staging, the coverage check (U-13) has returned no rows on
staging, the switch is on in all three places, the three gate runs have passed, and no fixture refresh is running.

- Staging: https://guidebuoy-staging-web.onrender.com. Packs are bought in Stripe test mode, with card
  `4242 4242 4242 4242`, any future expiry date, and any CVC.
- Accounts: cases A and C on CI test account **userA**, cases B and D on **userB**. Never deletionUser (the gate
  deletes its data), never the gb.demo accounts. ⚑ You sign in to userA and userB yourself, from wherever you keep the 2 Nov CI accounts' sign-ins. If you have
  none, you decide how (for example, a password reset to your own inbox). Agents never see or pass on sign-ins.
- Made-up files: `C:\guidebuoy-backups\u27\made-up\made-up-dbs-alerts-u27.pdf` (the alert screenshots) and
  `C:\guidebuoy-backups\fidrec-update-staging\synthetic-DBS\02-bank-statement-oct-2026.pdf` (a made-up statement for the
  same account). The statement is needed: the alert messages carry no year, and the year comes from a statement in
  the case.
- Mark each step **P** (pass), **F** (fail) or **B** (blocked). For a fail, note the time and the case ID only.

## Part 1. Case A, the full FIDReC pack with alerts (userA, 20 minutes)

Story: *"On 2 October 2026 a caller said my DBS account was being used by scammers. He talked me through setting up a
digital token on a new phone. That morning money went out of my DBS account ending 4821 by PayNow, and my card ending
7730 was used too. I found out the same day and called DBS."*

| # | Do | Look for | P/F/B |
|---|---|---|---|
| 1 | Start the case with the story. Upload the statement, then the alerts file. | Both files are read. The alerts file is taken as screenshots of payment alerts. | |
| 2 | Open the facts and confirm them. | The payments carry dates in October 2026. None says "no date". | |
| 3 | Buy the **bank pack**. | "Records I ask you to provide" is shown, then "What the E-Payments User Protection Guidelines say while a transaction is disputed". No line starts "The payment dates are not confirmed". | |
| 4 | Look at the bank pack page (**W-2**). | "Check or change your facts" is shown, with "Your pack was made from the facts you confirmed on [date]. Changing your facts now does not change this pack." The date is today's. The button opens the facts. | |
| 5 | Buy the **FIDReC pack**. | Between the positions and the points for each side are the update's sections, with headings such as "The institution's record of logins, devices and alerts", "The sequence the records show", "Time-stamped points in the SRF Guidelines and the E-Payments User Protection Guidelines" and "MAS notices". After them comes "Documents cited in the sections above". | |
| 6 | In the FIDReC pack, find the alert lines. | **Count:** "The screenshots of payment alerts hold 4 payment alert(s). 3 of them carry a time: the first at … 2 October 2026 … 10:02 and the last at … 10:05." **Cut-off:** "2 message(s) are cut off at the edge of a screenshot and are not counted." | |
| 7 | Read the whole pack for codes. | No one-time code appears anywhere. The screenshots show one; the pack must not. | |
| 8 | Look for Fix A's line. | It is **not** there: the statement dates the payments. | |
| 9 | Look at the FIDReC pack page (**W-4**). | "Your Bank dispute pack" with "Download PDF" and "Download Word". Both work, and there is no "Generated" line. No second bank pack is made. | |
| 10 | Same page (**W-2**). | The same button and line as in step 4. | |
| 11 | Download the FIDReC pack as PDF and as Word. | Both hold the same sections as the screen. | |

The numbers and times in step 6 are what the release's alert reader gives for this file's correct transcription:
4 payment alerts, 3 of them timed, and 2 cut-off messages. The model's copying of the screenshots can still differ.
Their format on the page may differ too, for example "2 October 2026, 10:02". A different count is a fail; a
different format is not.

## Part 2. Story dates (10 minutes)

**Case B, Fix A (userB).** Story, with no payment date: *"A caller from 'the bank' kept me on the phone and I made two
PayNow transfers, S$1,200 and S$900, to a payee he gave me. I discovered it was a scam on 5 October 2026."* Upload
nothing.

| # | Do | Look for | P/F/B |
|---|---|---|---|
| 12 | Confirm the facts. | Two payments, S$1,200 and S$900, with no date. | |
| 13 | Buy the FIDReC pack. | The line "The payment dates are not confirmed by a statement. The rules below are read as they stood on 5 October 2026, the date the Complainant discovered the scam." appears **once**, where the rules start. | |

**Case C, a date in an earlier sentence (userA).** Story: *"On 3 October 2026 I got a call from someone saying he was
from the police. Later that afternoon he told me to make two transfers, S$700 and S$1,100, which I did."*

| # | Do | Look for | P/F/B |
|---|---|---|---|
| 14 | Confirm the facts (no pack). | Both payments show 3 October 2026, and both amounts are kept. | |

## Part 3. W-3, the free evaluation (case C, 5 minutes)

| # | Do | Look for | P/F/B |
|---|---|---|---|
| 15 | Open the free evaluation. | The buttons read "Download PDF" and "Download Word". | |
| 16 | Download both. | The Word file opens and holds the same sections as the PDF. | |

## Part 4. One case with the switch off (case D, userB, 5 minutes; optional, last)

Only on your go: agent 1 turns the switch off on staging (three places, two Render redeploys). If you skip this part,
the gate's switch-off runs and the 13 Dec production checks stand in for it.

Story: *"On 7 October 2026 a caller said he was from my bank and I moved S$800 by PayNow to a new payee. I found out
the same evening."*

| # | Do | Look for | P/F/B |
|---|---|---|---|
| 17 | Confirm the facts and buy the FIDReC pack. | The pack prints as before: none of the update's sections, no "Documents cited in the sections above", and no line starting "The payment dates are not confirmed". | |

Afterwards, you decide with agent 1 whether staging stays off or goes back on.

## After the walkthrough

Send agent 1 your marks. Every fail goes into the requirements as a W- or U- item, by case ID only. Production is not
touched until you sign the walkthrough off.
