# Staging walkthrough: U-27 with W-2 to W-4, switch on (about 45 minutes)

For Elena, 14 Dec 2026, prepared by agent 2. Release: `release/u27-w24-2026-12-14` at `a8579559`, cut by agent 1:
`feat/u27-alert-transcription` (`2f203ab1`) with W-2 to W-4 (`3af4ce2b`). **W-1 is not in this release** (Elena, 14 Dec), so the
back-button checks of the 13 Dec sheet (`u27-w14-release-checks-2026-12-13.md`, checks 1 to 5) are not run.

**Before you start:** agent 1 has deployed the release to staging, the switch is on there, and the three gate runs have
passed; no fixture refresh is running. Cases A and C go on CI test account userA, cases B and D on userB; never
deletionUser (the gate deletes its data) and never the gb.demo accounts. Every story, file and value below is made up. Buy packs the
way the 13 Dec walkthrough did. For each check, note pass, fail or blocked, with the case ID only.

## Part 1. The full FIDReC pack (20 minutes)

**Case A.** Story: *"On 2 October 2026 a caller said my DBS account was being used by scammers. He talked me through
setting up a digital token on a new phone at about 9:30. Between 9:45 and 10:30 that morning six PayNow transfers
went from my account ending 4821 to KALLANG TRADING, and my card ending 7730 was used too. I found out at 11:00 and
called DBS at 11:15."* Upload `C:\guidebuoy-backups\u27\made-up\made-up-dbs-alerts-u27.pdf` as screenshots of
payment alerts. Confirm the facts.

- [ ] A1. The facts screen lists the payments, each with 2 October 2026.
- [ ] A2. **Bank pack first:** buy it. It has "Records I ask you to provide" and, because the scam was reported
      after 16 June 2025, "What the E-Payments User Protection Guidelines say while a transaction is
      disputed". It has **no** line starting "The payment dates are not confirmed" (the bank pack never has one).
- [ ] A3. **W-2 on the bank pack page:** "Check or change your facts" is shown, with "Your pack was made from the facts
      you confirmed on [date]. Changing your facts now does not change this pack." The date is the day you
      confirmed. The button opens the facts.
- [ ] A4. **The FIDReC pack:** buy it. Between the positions and the points for each side, it shows the update's
      sections that have something to print. These can include "The institution's record of logins, devices and
      alerts", "The sequence the records show", "Time-stamped points in the SRF Guidelines and the E-Payments User
      Protection Guidelines", "MAS notices", "Card scheme rules on disputing the card payments", "What each
      framework says about customer fault", and "Police investigation". After them comes "Documents cited in the
      sections above".
- [ ] A5. **Alerts from the screenshots:** a line "The screenshots of payment alerts hold …", giving a count and the
      first and last times (or saying which alerts carry no time). The chronology has "The first payment alert in
      the screenshots was at …" and "The last was at …". No one-time code appears anywhere: the file shows one, and
      the pack must not.
- [ ] A6. **No Fix A line,** because the story dates its payments.
- [ ] A7. **W-4:** the FIDReC pack page shows "Your Bank dispute pack" with "Download PDF" and "Download Word", both
      working, and no "Generated" line. Nothing new is made: My cases still shows one bank pack for the case.
- [ ] A8. **W-2 on the FIDReC pack page:** the same button and line as in A3.
- [ ] A9. The FIDReC pack's PDF and Word file hold the same sections as the screen.

## Part 2. Story dates (10 minutes)

**Case B, Fix A.** Story with no payment date: *"A caller from 'the bank' kept me on the phone and I made two PayNow
transfers, S$1,200 and S$900, to a payee he gave me. I discovered it was a scam on 5 October 2026."* Confirm, buy the
FIDReC pack.

- [ ] B1. The pack prints, once, where the rules start: "The payment dates are not confirmed by a statement. The
      rules below are read as they stood on 5 October 2026, the date the Complainant discovered the scam."

**Case C, the date in an earlier sentence (fix (a)).** Story: *"On 3 October 2026 I got a call from someone saying
he was from the police. Later that afternoon he told me to make two transfers, S$700 and S$1,100, which I did."*
Confirm the facts only (no pack).

- [ ] C1. Both payments show 3 October 2026 on the facts screen. Neither shows "no date", and both amounts are kept.

## Part 3. W-3, the free evaluation (5 minutes)

On case C:

- [ ] W3a. The buttons read "Download PDF" and "Download Word".
- [ ] W3b. The Word file opens and has the same sections as the PDF.

## Part 4. Switch off (5 minutes, optional, last)

Only if you want it: agent 1 turns the switch off on staging (three places, two Render redeploys) on your go,
after Parts 1 to 3. Without it, the gate's switch-off runs and the 13 Dec production checks stand for this.

**Case D.** Story: *"On 7 October 2026 a caller said he was from my bank and I moved S$800 by PayNow to a new payee.
I found out the same evening."* Confirm the facts, buy the FIDReC pack.

- [ ] D1. The FIDReC pack prints as before: none of the sections listed under A4, no "Documents cited in the
      sections above", no line starting "The payment dates are not confirmed".

Then you decide with agent 1 whether staging stays off or goes back on.

## Afterwards

Send agent 1 your notes. Production is not touched. Anything that fails goes into the requirements as a W- or U- item, by case ID only.
