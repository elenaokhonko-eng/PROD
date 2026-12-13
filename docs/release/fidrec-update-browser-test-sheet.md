# FIDReC update: browser test sheet

Written 30 Nov 2026. **Not yet run.** For the agent to run on staging, and for Elena to read.

**Do not start until** #121 is on production, Elena has given a staging go for the update, and everything in `fidrec-update-staging-needs.md` has been done. Made-up files only. New cases only. Nothing is deleted without her go.

Expected results come from the code and the made-up files' known contents. None has been seen in a browser. Where a result depends on the AI's reading, record what it did. Build 2 (`ec84f58`) is merged into the update; its own checks are on the #121 walkthrough sheet.

Wording and decisions are in one place: `docs/release/fidrec-update-approvals-2026-11-30.md` on branch `docs/part-b-walkthrough-defects`.

## 0. Files and facts

All under `C:\guidebuoy-backups\page-limit-test\`.

| Short name | File | Holds |
|---|---|---|
| ST-A, ST-C | `real-shape-v2\06-...pdf`, `real-shape-v2\05-...pdf` | Account statement (140 money out, S$26,586.09) and card statement (6 charges, S$9,669.49). Both protected |
| LOG | `real-shape-v2\02-device-and-login-log.pdf` | 17 sign-in lines |
| POL | `real-shape-v2\04-police-report.pdf` | Report `TEST-0000-2026`, dated 15 Aug 2026 |
| FIN | `fidrec-extra\12-bank-final-reply.pdf` | Final reply, 20 Sep 2026 |
| REC | `fidrec-update\13-login-and-alert-record.pdf` | Token activated on "Phone model HB-2" (`hb-dev-0002`, 203.0.113.41) on 14 Aug; earlier login on "Phone model HB-1" (`hb-dev-0001`) on 12 Aug |
| CARD | `fidrec-update\14-card-authentication-record.pdf` | 5 Visa payments, S$9,607.74, 3-D Secure with the digital token on HB-2 |
| REPLY | `fidrec-update\15-police-reply.pdf` | Dated 3 Oct 2026: "Investigations into your report are ongoing and the matter remains under investigation." |
| CB | `fidrec-update\16-credit-bureau-report.pdf` | Overdue S$9,669.49; reported 1 Nov 2026 |

The `fidrec-update` files were made for this sheet. Every name and number in them is invented.

**Story for every case:** On 14 Aug 2026 I got an email that looked like Harbourline Bank. I entered my login details and a one-time code on the website. Transfers left my savings account and charges were made on my credit card. I told the bank by phone on 14 Aug 2026, made a police report on 15 Aug 2026 and sent a written complaint on 1 Sep 2026. The bank sent its final reply on 20 Sep 2026.

**Answers:** all 146 payments ticked ("Tick all" on both statements); amount lost S$36,255.58; tick "These dates are correct" where asked.

| Case | Files | For |
|---|---|---|
| U1 | ST-A, ST-C, POL, FIN, REC, CARD | Everything with records; no police reply |
| U2 | ST-A, ST-C, POL, FIN, REC, CARD, REPLY, CB | Police reply quoted; credit bureau report |
| U3 | ST-A, ST-C, POL, FIN | No technical records |
| U4 | ST-A, ST-C, POL, FIN, LOG | A long device list |
| U0 | as U1 | Switch off (section 7) |

## 1. Upload and confirm screen

| No. | Step | Expected |
|---|---|---|
| 1.1 | U1: upload | Every file reads as ready. REC is typed as the bank's login record, CARD as a card authentication record |
| 1.2 | U2: upload REPLY and CB | Typed as the police's reply and a credit bureau report. REPLY is not typed as a police report |
| 1.3 | U1: free evaluation | No device question. No device reference or IP address anywhere in the evaluation or its PDF |
| 1.4 | U1: confirm screen for a paid pack | Card "Is this one of your devices?" with the intro starting "Your bank's records show these devices on your account." Two devices, HB-1 (first seen 12 Aug) before HB-2 (14 Aug), each once |
| 1.5 | Press "Save my answers" with one unanswered | "Please answer for each device." |
| 1.6 | HB-1 "Yes, it's mine", HB-2 "No, it's not mine", save | "Your answers are saved." Continue is possible. "Change my answers" reopens them |
| 1.7 | Before answering, try to continue | Blocked |
| 1.8 | Same question on the dashboard's paid confirm step | Same two devices, same saved answers |
| 1.9 | U1 payments | Still 146 and S$36,255.58. Payments come from statements only, so the card record's 5 payments are not listed. Record any difference |
| 1.10 | U3: confirm screen | No device question |
| 1.11 | U4: confirm screen | Each device in the log once. Record how many, and whether the list is usable on a phone |

## 2. FIDReC pack, U1 (PDF)

| No. | Look at | Expected |
|---|---|---|
| 2.1 | Generate | Pack delivered. Record the time. It must not fail as "documents too long" |
| 2.2 | "Filing with FIDReC" | "The institution's letter dated 20 Sep 2026 says it is its final reply (E#). Counted from that date, FIDReC must receive the complaint by 20 Mar 2027 (six months after the final reply)." |
| 2.3 | Payments table | 146 rows, total S$36,255.58 |
| 2.4 | Order of the pack (requirement U-10) | Executive summary; The Complainant's position; The institution's position; Filing with FIDReC; Chronology; Disputed transactions; The institution's record of logins, devices and alerts; The institution's record of how the card payments were approved; Where the IP addresses in the records are registered; The institution's duties and what the records show; Charges and credit records while a transaction is disputed; MAS notices; Industry codes, announced measures and MAS's stated positions; Card scheme rules on disputing the card payments; What each framework says about customer fault; The conduct the records show, and what each document refers to; Police investigation; Evidence index (A and B). A section the case does not support is absent: record each. **No evidence checklist.** No "Remedy sought" yet |
| 2.5 | Records table | The lines of REC and CARD as written, with their times, device references and IP address |
| 2.6 | IP section | A line starting "IP address 203.0.113.41 — according to DB-IP Lite, [edition]:", the note that an IP location is an estimate, and "IP Geolocation by DB-IP (https://db-ip.com), licensed under CC BY 4.0". These are made-up addresses, so "no location or network owner held" is acceptable |
| 2.7 | Chronology | One dated list holding the events and the records' sequence, including "The Complainant states that this device is not theirs." directly under the token activation. Lines with no date follow the list. No finding that anyone breached a duty or was negligent |
| 2.8 | Summary, positions, points, duties (AI-written) | No device reference, IP address or `hb-dev`. No verdict words outside quotation marks |
| 2.9 | Whole PDF | "the Complainant" with a capital C everywhere, headings included |

## 3. Police investigation section

| No. | Case | Expected |
|---|---|---|
| 3.1 | U1 (no reply) | Heading "Police investigation". One paragraph: FIDReC's Terms of Reference, Rule 5(iv), say FIDReC cannot take "cases under investigation by any law enforcement agency, including cases where allegations of fraud or criminal activity have been made, and where the matter has been referred to the police for investigation". Then "A police report was made on 15 Aug 2026 (E#)." Then "The Complainant did not provide a reply from the police on the outcome of the investigation." |
| 3.2 | U1 evidence checklist | The pack prints none. The screen's checklist is unchanged |
| 3.3 | U2 (reply) | Same first two sentences, then: The police's reply dated 3 Oct 2026 states: "Investigations into your report are ongoing and the matter remains under investigation." (E#). No "did not provide" sentence |
| 3.4 | U2 | The police reply appears in the "Police investigation" section only; the pack prints no checklist |
| 3.5 | Both | The section never says in its own words whether the investigation is open or closed |
| 3.6 | Generate with no reply | Not blocked: the reply is optional |

## 4. Verified sources and the "Sources" line

These expect the five rule reviews to be done and loaded (staging needs, section 6). If they are not, expect "is not held in a verified version" lines, and say so in the report.

| No. | Look at | Expected |
|---|---|---|
| 4.1 | "Evidence index", part "B. Documents cited in the sections above" | Each entry: "R#: title, paragraph, version, link". R numbers do not repeat and follow on from the duties section's |
| 4.2 | Every (R#) in the new sections and in the points | Has an entry in that list or in the duty section's list |
| 4.3 | Three entries picked at random | The link opens, and the quoted or described words are in that paragraph of that version |
| 4.4 | "Police investigation" | FIDReC Terms of Reference, Rule 5, is in the list |
| 4.5 | The rules assessment, now inside "The institution's duties and what the records show" | Has a line starting "Sources: MAS/IMDA Guidelines on Shared Responsibility Framework (effective 16 Dec 2024); MAS E-Payments User Protection Guidelines". Every document named in that text is on the line |
| 4.6 | Dates | A paragraph is quoted in the version in force on the date of the event. A later MAS reply is marked as after the events |
| 4.7 | Comparisons | Each reads "Factual Record:", "Applicable Standard:", "Side by side:". Where the SRF and the E-Payments Guidelines both cover a point there are two comparisons, each with its own ending. No line says "is not available in this pack" or "A summary of this point is not yet available" (if one does, the corpus check was not clean) |

## 4A. Alert screenshots (U-12)

Add `real-shape-v2\01-payment-alerts-screenshots.pdf` to a copy of U3. **Run only after the ten-run reading proof has passed.**

| No. | Expected |
|---|---|
| 4A.1 | The file is typed as payment alert screenshots, and does not count toward the payment limit |
| 4A.2 | No payment is added from it: still 146 and S$36,255.58 |
| 4A.3 | Its entries are in "The institution's record of logins, devices and alerts": 143 payment alerts |
| 4A.4 | No comparison says the record shows no alert for a payment, or no token activation, on the strength of this file |
| 4A.5 | The bank pack still asks the bank for its record of logins |
| 4A.6 | Every line of the logins record ends with a "Source" entry: "Institution's record" or "Complainant's screenshot" |
| 4A.7 | Where the record names a device, its name prints under "Device". Where it gives only a reference: "Device n, type not stated in the record", the same number for that reference in the logins table, the card tables and the 12-hour lines. A reference never gives a type |
| 4A.8 | Where only some account payments have a time, the E-Payments Guidelines fraud surveillance line states no first and last time |

## 5. Credit bureau report, U2

| No. | Expected |
|---|---|
| 5.1 | "Charges and credit records while a transaction is disputed" shows the report of 1 Nov 2026 and the account's status, citing only the credit bureau report's E number |
| 5.2 | Evidence index lists it as "the credit bureau report (uploaded)" |
| 5.3 | Known gap: the line suggesting a credit bureau report ("If your bank reported the disputed amount to a credit bureau...") appears nowhere. Nothing in the code shows it |

## 6. Bank dispute pack, screen and export

| No. | Step | Expected |
|---|---|---|
| 6.1 | U3 bank pack | Heading "Records I ask you to provide"; an opening line starting "Please give me your records for my account and card from [date] to [date]", from the day before the first disputed payment to the day access was blocked or, if not known, the day of the report; then requests numbered 1 to 11 |
| 6.2 | U1 bank pack | The same eleven requests: they print whether or not the case already holds a record |
| 6.3 | U1 and U3 bank packs | "What the E-Payments User Protection Guidelines say while a transaction is disputed", with paragraph references and a link. Absent if the E-Payments statements are not approved |
| 6.4 | Both | The letter is in "I" and calls the institution "you"; the rules section and checklist say "the Complainant" and "the institution". No line says "the bank" or "your bank" outside quotation marks, apart from "bank statement" and "bank account" |
| 6.5 | On screen against the PDF | **Known gap:** the on-screen pack does not show the update's sections, source list or bank pack lines. They are in the PDF only. Record it; Elena to decide |
| 6.6 | Bank pack evidence checklist, U1 | Record every line that says "you" or "your" (open wording point). The FIDReC pack has no checklist |
| 6.7 | Settings, download my data | Includes the uploaded documents (file name, type, upload date) and the record facts. No file contents, text or storage links. Another account's data never appears |
| 6.8 | Free evaluation, U1 | No new section |

## 7. Switch off and switching

Run **first**, before the switch is turned on, then again at the end if the switch goes back off.

| No. | Step | Expected |
|---|---|---|
| 7.1 | U0: upload REC, CARD, REPLY | None is typed as one of the three new document types |
| 7.2 | U0: paid confirm step | No device question |
| 7.3 | U0: both packs | As #121 makes them: none of the headings in 2.4 or 6, no "Documents cited" list, no police line in the checklist |
| 7.4 | U0 statements | 146 payments, S$36,255.58, nothing pre-ticked; the method question only where a method is unclear. This proves the switch-off reader carries Build 1's fixes |
| 7.5 | Turn the switch on, reopen U0 | The case is read again once. Record the time, whether confirmed facts reopen, and that no second pack is charged |

## 8. Report

IDs (first eight characters), pass or fail by number, counts and timings. No file text, no secrets.

**Not covered by this sheet:** bank-specific terms (needs a case with DBS, OCBC or UOB, and made-up documents should not carry a real bank's name); a record long enough to be read in several parts; "Standards" retrieval (prints nothing).
