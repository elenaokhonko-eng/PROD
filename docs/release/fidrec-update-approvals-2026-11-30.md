# FIDReC update: what Elena approves before it goes live

**This is the one approvals document for the update.** It replaces `docs/release/fidrec-update-for-approval.md` on the agent's branch, whose items are in Parts 4 to 6 below with the reviewer's view on each. Decisions already given are marked.

Prepared 30 Nov 2026 by the reviewer, from `feat/fidrec-update` at `f87abd8`. Every sentence below is in the code marked "wording awaiting Elena's approval". Answer each item with **Approve** or your change. Nothing here is real case data.

## Part 1. Wording (14 items)

**W-1. Headings of the new pack sections** (`update/render.ts`) **(settled by the pack order Elena approved on 30 Nov, 11:42: requirements 15.2 gives the headings that print; this list is kept for reference only)**
1. The institution's record of logins, devices and alerts
2. The institution's record of how the card payments were approved
3. Where the IP addresses in the records are registered
4. The sequence the records show
5. Time-stamped points in the SRF Guidelines and the E-Payments User Protection Guidelines
6. Charges and credit records while a transaction is disputed
7. MAS notices
8. Industry codes, announced measures and MAS's stated positions
9. Card scheme rules on disputing the card payments
10. What each framework says about customer fault
11. The conduct the records show, and what each document refers to
12. Police investigation
13. Other standards

**W-2. Labels of each comparison (approved 30 Nov):** "Factual Record", "Applicable Standard", "Side by side".

**W-3. The four endings of a comparison (approved 30 Nov, 11:53).** The paragraph's own wording is printed under "Applicable Standard".
- Differs: "The record differs from what [paragraph] sets out. [What the record shows.]"
- Matches: "[The record shows …], as the standard sets out."
- Not shown: "The records provided do not show whether what [paragraph] sets out took place."
- Condition not reached: "The standard's condition for this duty is in [paragraph]. [What the record shows.]"

Where the SRF Guidelines and the EUPG both cover a point, the same fact is set against each, one comparison per standard, each with its own ending. `duty-time-checks.ts` already does this for fraud surveillance (SRF 4.2.5 and EUPG 4.21); the agent confirms it holds for every point both documents cover.

**W-4. When a clause or summary is not available (approved 30 Nov, 12:08)**
- "The text of [paragraph] in force on [date] is not available in this pack."
- "A summary of this point is not yet available."

These are a safety net. Requirement U-13 adds a check so that neither prints for a customer.

**W-5. The 12 hours after a digital token was activated (approved 30 Nov, 12:25)**
- "The record shows [activity] at [time] on a device labelled '[label]'."
- "The records provided show none."
- "The record shows a card added to a mobile wallet. See 'Card added to a mobile wallet'."

**W-6. A quotation with no approved introduction (approved 30 Nov):** "[Title], dated [date]:"

**W-7. Labels of the record lines (approved 30 Nov, 14:11, with one change: "Result" becomes "Authentication result"):** Date; Card ending; Payment; Card scheme; Entry mode; Authentication result; Device; Time; Entry; Device reference; IP address; Channel; Authorised by; Sent to; Token reference; Merchant; Amount in the record; Authentication; Added to a mobile wallet; Wallet device; Wallet authentication; Removed from the wallet; Source (see E-7).

Where they print: "The institution's record of logins, devices and alerts" (Time, Entry, Device, Device reference, IP address, Channel, Authorised by, Sent to, Token reference, Source); "The institution's record of how the card payments were approved" (Payment, Merchant, Amount in the record, Card scheme, Entry mode, Authentication, Authentication result, and the four wallet labels); "Card scheme rules" (Date, Card ending, Payment, Card scheme, Entry mode, Authentication result, Device). Each line prints "Label: value" for the labels the record gives. The payments table keeps its own columns.

**W-7a. "Device" where the record gives a device reference and no device type (Elena, 30 Nov, 14:11).** The line still prints "Device". Each distinct device reference is numbered in the order it first appears, and the line says the type is not stated: "Device 1, type not stated in the record", "Device 2, type not stated in the record". The same number is used for that reference everywhere in the pack. Nothing about the type is inferred (U-18). Changed by Elena at 14:14 from "not disclosed" to the neutral "not stated in the record". Where an uploaded document from the institution shows that it declined to give the device type, the line reads "Device 1, type not disclosed by the institution" instead, and cites that document.

**W-8. Names of documents in a line (approved 30 Nov, 14:11):** MAS Notice FSM-N05, FSM-N06, FSM-N07, FSM-N08; The ABS media statement of 17 February 2025; The MAS–ABS media release of 19 January 2022; MAS's written reply of 13 January 2026; The Visa Core Rules; The Mastercard Chargeback Guide.

**W-9 (approved 30 Nov, 15:32). What each line of the institution's access record is called** (the "Entry" value in the record of logins, devices and alerts; the fixed list of kinds a line is sorted into, `ACCESS_EVENT_KINDS` in `update/contract.ts`)**:** Login; Login recorded as from a new device; Digital token activated; Device registered; Payee added; Transaction limit changed; Transaction notifications disabled; Contact details changed; One-time code sent; Alert sent; Payment authenticated; Access blocked; Other entry.

**W-10. Card record words (approved 30 Nov, 14:39):** chip; contactless; card details keyed in; online; mobile wallet. Result: authenticated; attempted; failed. Wallet approval: SMS one-time code; in-app approval; digital token.

**W-10a. "attempted" printed with its meaning (approved 30 Nov, 14:43).** Wherever a record's authentication result is "attempted", the pack prints: "attempted (the authentication was requested and not completed)". This holds for card payments and for payments or transfers from a bank account, but only where the institution's own record marks the payment as attempted. The pack never gives a payment this result itself. It describes the term and concludes nothing about the case.

**W-10b. Sentences that still say "authenticated by" for an attempted payment (proposed by the agent, 30 Nov; approved by Elena, 30 Nov, 15:37, together with the single form below).** With W-10a built, three sentences read "authenticated by [method]" and then say the authentication was "not completed". The reader may take the two as contradicting each other. Proposed for an attempted payment only; other payments keep today's sentence.

| Where | Today | Proposed |
|---|---|---|
| The sequence the records show | "The record shows [n card payments] [when], authenticated by [method] (the record shows authentication attempted (the authentication was requested and not completed))." | "The record shows [n card payments] [when], with [method]: authentication attempted (the authentication was requested and not completed)." |
| The conduct the records show | "The record shows [n card payments] authenticated by [method] (authentication attempted (the authentication was requested and not completed))[device][sent to]." | "The record shows [n card payments] with [method], authentication attempted (the authentication was requested and not completed)[device][sent to]." |
| Card scheme rules | "The record shows the payment authenticated by [method], result 'attempted (the authentication was requested and not completed)'." | "The record shows the payment with [method], result 'attempted (the authentication was requested and not completed)'." |

**W-10b, the single form (approved by Elena, 30 Nov, 15:37). This is the one to build.** Elena approved both the three sentences above and this form. Since they are alternatives for the same places, the single form is built in all three, as it was proposed in place of the three; the three stay approved should she prefer them. For an attempted payment only:

> "The record shows [n card payments] [when]. It marks the [method] authentication as attempted (the authentication was requested and not completed)."

Example with invented values: "The record shows 3 card payments on 3 March 2026 between 14:10 and 14:22. It marks the 3-D Secure authentication as attempted (the authentication was requested and not completed)." It says what the record marks, in the record's own term, with the meaning approved in W-10a. Where the sentence carries a device or where a code was sent, those follow as they do today.

**W-10c, a payment whose authentication failed (approved by Elena, 1 Dec, 01:14).** A failed payment is never described as authenticated. Same pattern as W-10b: "The record shows [n card payments] [when]. It marks the [method] authentication as failed."

**W-11. The police's reply (CR-1) (approved 30 Nov, 14:43)**
- Fact name: "The police's reply on the outcome of the investigation"
- Document name: "the police's reply on the investigation (uploaded)"
- Suggestion when none is uploaded: "The police's reply on the outcome of the investigation: if the police have replied to you by email or letter about the investigation, you can add a copy. This is optional."
- In the pack: "Dated [date]" followed by the reply's own words in quotation marks; "[Fact]: shown by the police's reply on the investigation (uploaded)."

**W-12. Account status and credit records (approved 30 Nov, 14:51; the packs say "the institution's letter", see the rule under W-13b):** the status in the letter's own words in quotation marks, "as at [date]"; "the bank's letter"; "Date not given".

**W-13. Bank dispute pack: two new headings and two requests** (the first heading and both requests are replaced by W-13b; the last heading here was approved 30 Nov, 15:32)
- Heading: "Records I ask the bank to provide"
- "Please give me the bank's record of the logins to my account, the devices used or registered, any digital token activation, the IP addresses recorded, and the alerts and one-time codes sent, around the time of the disputed payments."
- "Please give me the bank's record of how each disputed card payment was approved: the authentication used (for example 3-D Secure with a one-time code or a digital token), where any code was sent, the device or token that approved it, and any card added to a mobile wallet."
- Heading: "What the E-Payments User Protection Guidelines say while a transaction is disputed"

**W-13b. The eleven records requests of the bank letter (approved by Elena, 30 Nov, 15:25; requirement U-22).** These are the heading, the opening line and requests 1 to 11 listed below. How they were arrived at: Each line of the FIDReC pack that can end in "the record does not show" was set against the two requests above. The two requests leave these out: the time of each payment from the account and how it was approved (the second request covers card payments only); changes to the account (payee, limit, notifications, contact details); where each alert or code was sent; how a login was authenticated and how a token activation was verified; the type of each device; any payment held or declined and when access was blocked; when the institution recorded the report; the balance before the first disputed payment; and what the record's codes mean.

Approved in place of the two requests of W-13, and of D-5 to D-7 in Part 7. The letter speaks to the institution as "you".

- Heading: "Records I ask you to provide"
- Opening: "Please give me your records for my account and card from [date] to [date], covering each point below. Where you hold no record for a point, or will not provide it, please say so for that point."
1. "Logins: for each login, the date and time, the device ID, the IP address, whether it was through your app or a browser, and how it was authenticated (digital token, one-time password or another way)."
2. "Devices: for each device ID, the type of device, whether it is an installation of your app or a browser, and when it was first registered on my account."
3. "Digital token: each activation or registration, with the date and time, the device ID, how it was verified, whether Singpass Face Verification was carried out, and where any activation code was sent."
4. "Changes to my account: each payee added, transaction limit changed, notification setting changed and contact detail changed, with the date and time, the device ID and how it was authorised."
5. "Alerts and codes: each alert, one-time code and approval request you sent, with the date and time, what it was about, how it was sent, and the phone number, email address or device it went to. Also the amount above which you sent me payment alerts at the time."
6. "Payments from my account: for each disputed payment, the date and time, the device ID, the IP address, whether it was through your app or a browser, how it was authenticated and the result."
7. "Card payments: for each disputed card payment, the date and time, the merchant, how the card details were entered, the authentication used (for example 3-D Secure with a one-time code or a digital token), the result, where any code was sent, and the device or token that approved it. For any card added to a mobile wallet: when, on which device, how it was verified and when it was removed."
8. "Holds and blocks: whether any of the disputed payments was held, declined or flagged for review, and the date and time access to my account or card was blocked."
9. "My report: the date and time you recorded my report of the disputed payments, and how I made it."
10. "The balance of my account immediately before the first disputed payment."
11. "The meaning of each column and code in the records you provide, and whether the records are complete for the dates above."

Dates (decided by Elena, 30 Nov, 15:19): from 24 hours before the first disputed payment to the day access was blocked or, where that is not known, the day of the report. In her real cases the token is activated within 24 hours of the loss.

**Rule, Elena, 30 Nov, 14:51: the packs say "the institution", not "the bank", throughout.** On screen "your bank" stays. The Bank dispute pack's letter speaks to the institution as "you". This changes the proposed wording in Part 4 (A-1 to A-17) and Part 5 (B-9 to B-12) from "the bank" to "the institution" where it prints in a pack.

**W-14. Other (first two lines approved 30 Nov, 15:25; the refunds line is removed, Elena, 15:28: no screen offers a refund, no exceptions).** The third line below must come off the pricing page. In its place, approved 30 Nov, 15:32: "Paid packs are made for your case on demand. If a pack fails or has an error caused by our systems, or you were charged twice, email info@guidebuoyai.sg within 14 days and we’ll put it right."
- Heading of the list of clauses cited: "Documents cited in the sections above"
- Pricing page: "Prices in Singapore dollars. No GST is added."
- Pricing page: "Paid packs are made for your case on demand, so they aren’t normally refundable once made. If a pack fails, has an error caused by our systems, or you were charged twice, email info@guidebuoyai.sg within 14 days and we’ll put it right or refund you."

**Part 1 is complete (30 Nov, 15:37).** Every item from W-1 to W-14 is approved, replaced or settled, as marked on each. The reviewer's four earlier notes are closed:
- The long heading in W-1: settled by the pack order approved at 11:42 (requirements 15.2), which gives the headings that print.
- "the Complainant" with a capital C: a standing rule (requirement U-8), no longer a note here.
- The refunds line in W-14: removed, no exceptions; its replacement is approved.
- W-10 and token approval: approved, with W-10a and W-10b.

## Part 2. Decisions that are yours

| No. | Decision | What it does | Elena, 30 Nov, 23:23 |
|---|---|---|---|
| D-1 | Load the standards corpus into the **staging** database | The verified clauses and approved statements become available to the pack on staging. It is on no hosted database today | **OK given in principle; held until #121 is released.** The agent reported at 23:41 that the load needs seven migrations on staging, and the first edits rows that #121's FIDReC pack reads. The migrations are a separate go from Elena, after #121 is live |
| D-2 | Switch the update's sections on, on **staging** (`FIDREC_UPDATE_SECTIONS_ENABLED`) | The new sections print in packs on staging | **Not now.** Only after #121 is live on production and signed off by Elena |
| D-3 | The same two for **production** | The corpus and the sections on production | **Only when the FIDReC update itself goes to production**, after its gate and Elena's walkthrough |

## Part 3. What the reviewer does, and when (the reviewer's own list; nothing here is for Elena to approve)

These are the steps that record Elena's verifications of 25 Nov in the repo, so the corpus treats those documents as verified.

| Step | Status, 30 Nov |
|---|---|
| Record the rule rows held back (6, 8, 11, 18 to 21); the SRF, EUPG, Response to Consultation, ABS card code and FIDReC Terms of Reference versions then become ready | **Done.** PR #128, merged 30 Nov. Applied to a throwaway local database by the agent: 20 verified regulator versions, 33 approved statements, 67 reviews |
| Record the 8 card scheme versions and 41 bank versions Elena marked Verified | **Not done.** Waits for the loader (U-7), which waits for Elena's answer on Part 6: C-1 and C-3 for card schemes; C-2 for bank terms is held |
| Check every record against the branch and report what is ready | **Half done**: true for the regulators. The card scheme and bank part follows the step above |

## Part 4. Checklist lines that still say "you" (A-1 to A-18; approved by Elena, 1 Dec, 00:24)

**All of Part 4 is approved**, with "the institution" in place of "the bank" in the pack wording (Elena's rule of 30 Nov). These lines print only in evidence checklists, never in the letter (the agent's check, 30 Nov). The FIDReC pack no longer prints its checklist (15.2), so in practice they print in the Bank dispute pack; on screen the customer still reads "you" and "your bank".

| No. | Today | Proposed for the packs |
|---|---|---|
| A-1 | Your bank's record of logins, devices and alerts | The institution's record of logins, devices and alerts |
| A-2 | Your bank's record of how the card payments were approved | The institution's record of how the card payments were approved |
| A-3 | Which devices in the records are yours | Which devices in the records are the Complainant's |
| A-4 | Whether you asked your bank for its records of logins and devices | Whether the Complainant asked the institution for its records of logins and devices |
| A-5 | Whether you asked your bank to dispute the card payments | Whether the Complainant asked the institution to dispute the card payments |
| A-6 | What your bank did about disputing the card payments | What the institution did about disputing the card payments |
| A-7 | The word your bank used to describe your actions | The word the institution used to describe the Complainant's actions |
| A-8 | Your balance before the first payment you dispute | The Complainant's balance before the first disputed payment |
| A-9 | The amount above which your bank sends a payment alert | The amount above which the institution sends a payment alert |
| A-10 | Your bank's requests to pay the disputed amount | The institution's requests to pay the disputed amount |
| A-11 | Dates of your dispute with FIDReC | Dates of the Complainant's dispute with FIDReC |
| A-12 | Your card account's status in a credit bureau report or your bank's letter | The card account's status in a credit bureau report or the institution's letter |
| A-13 | …the institution's own record of logins, devices and alerts for the dates of the payments; you can ask the institution for it in writing | …; the Complainant can ask the institution for it in writing |
| A-14 | …including the device or token that approved it; you can ask the institution for it in writing | …; the Complainant can ask the institution for it in writing |
| A-15 | The police's reply on the outcome of the investigation: if the police have replied to you by email or letter about the investigation, you can add a copy. This is optional. | The police's reply on the outcome of the investigation: if the police have replied to the Complainant by email or letter about the investigation, a copy can be added. This is optional. |
| A-16 | S$[amount] (set by you) | S$[amount] (set by the Complainant) |
| A-17 | your own statement (who states a credit bureau report) | the Complainant's own statement |

**A-18.** The credit bureau suggestion is approved wording that nothing shows today. Pack form proposed: "If the institution reported the disputed amount to a credit bureau, a copy of the Complainant's credit bureau report can show it. This is optional." Approved, and to be shown.

**A-19, label for an optional item (approved 1 Dec, 00:35).** In a pack's checklist an optional item that is not provided is labelled "Optional:", not "Missing:". This covers A-18 (the credit bureau suggestion) and A-15 (the police's reply).

**A-20, whose device, as a pack prints it (approved 1 Dec, 00:35).** The three answers print as "the Complainant's", "not the Complainant's" and "the Complainant is not sure". On screen the customer still chooses "mine", "not mine" or "I'm not sure".

**Rule kept:** screens say "you"; only printed packs say "the Complainant". The FIDReC checklist on screen must therefore read "you" (the build of 1 Dec changed it by mistake; to be fixed). A-18 also shows in that on-screen checklist, in its "you" wording, and not in the free evaluation.

## Part 5. New sentences for section 15

### U-1, already filed with FIDReC (B-1, B-2 and the two points under them approved by Elena, 1 Dec, 00:31)
| No. | Proposed | Reviewer's view |
|---|---|---|
| B-1 | "The Complainant states the complaint was filed with FIDReC on [date], reference [reference]." | Approve |
| B-2 | The same without the reference | Approve |
| B-2a | Filed, and no date given: "The Complainant states the complaint has been filed with FIDReC." | Approved 1 Dec, 00:48 |

- Where to ask it first: in the question shown when the FIDReC pack is offered, since that is where the six months are worked out.
- Within the six months, a filed case should also drop "FIDReC must receive the complaint by [date]". It has been received.
- The question is asked once: the existing journey question "Have you already filed with FIDReC?" and its answer are reused, with only the filing date and an optional reference added. The on-screen advice about the six months must check this answer; a filed case is never told to file.

### U-2, "Remedy sought" (B-3, B-3a and B-4 to B-6 approved by Elena, 1 Dec, 00:38, with the four points under the table)
Elena: use the SRF's term. A person tricked by phishing unknowingly approved the binding of a digital token; they did not approve the payments. Those are two different facts. The SRF Guidelines call such payments "seemingly authorised transactions".

Reviewer's proposal, which works for every kind of scam because it names the payments as disputed and adds the SRF's term only where the SRF applies:

| No. | Pack | Proposed |
|---|---|---|
| B-3 | FIDReC | "The Complainant seeks a full refund of all the disputed payments, totalling [total]: [account amount] from the bank account and [card amount] by card." |
| B-3a | FIDReC, where "The SRF applies to this type of scam" | "The SRF Guidelines call a payment of this kind a 'seemingly authorised transaction' (paragraph 2.1)." (singular, approved 1 Dec, 00:57: the verified clause's own term is singular, and a quotation is never altered) |
| B-4 | FIDReC, with charges | "The Complainant also seeks a refund of the finance charges and bank fees of [charges] charged on top: [total with charges] in all." |
| B-5 | Bank letter | "I ask for a full refund of all the disputed payments, totalling [total]: [account amount] from my bank account and [card amount] by card." |
| B-6 | Bank letter, with charges | "I also ask for a refund of the finance charges and bank fees of [charges] charged on top: [total with charges] in all." |

- Payments the person made themselves: B-3 and B-5 hold as written, since they say "disputed", not "unauthorised".
- Money from an e-wallet or a source not known: "[amount] from other sources".
- More than one currency: no total; the payments table stands.
- The bank letter is not reduced (Elena, 1 Dec, 00:57): the existing approved sentence that asks for the findings of the investigation stays, after the refund sentence. What it used to ask about alerts, checks and holds is now in requests 5 and 8 of W-13b.
- B-3a quotes the SRF Guidelines. The quoted term and the paragraph number are taken from the verified clause in the corpus, not typed into the code; if the clause's words differ from "seemingly authorised transactions", the agent reports it before the line prints.
- The two facts stay apart elsewhere in the pack: what the records show about the token being activated, and that the Complainant states the payments were not made by the Complainant.

### U-3, credit limit (B-7 and B-8 approved by Elena, 1 Dec, 00:40)
| No. | Proposed | Reviewer's view |
|---|---|---|
| B-7 | "The card statement shows a credit limit of [limit]. The disputed card charges total [total], which is more than the limit." | Approve |
| B-8 | "The card statement shows a credit limit of [limit]. The disputed card charges total [total]." | Approve |

### U-4, records asked for (B-9 to B-12 approved by Elena, 1 Dec, 00:48; B-11 prints "the institution", B-9 and B-10 are on screen and keep "the bank")
| No. | Proposed | Reviewer's view |
|---|---|---|
| B-9a | Asked first, on screen (approved 1 Dec, 01:14): "Have you asked your bank for its records?" with "Yes" / "Not yet"; if yes, "When did you ask?" | Approved |
| B-9 | Question: "What did the bank answer?" | Approve |
| B-10 | Choices: "It gave the records", "It gave some of them", "It refused", "No answer yet" | Approve |
| B-11 | FIDReC: "The Complainant asked the institution for its records on [date]. The Complainant states that the institution [provided them / provided some of them / declined to provide them / has not answered]." | Approve |
| B-12 | Bank letter: "I asked for these records on [date]. [I have received them. / I have received only some of them. / You declined to provide them. / I have not had an answer.]" | Approve |

### U-6, token approval and 3-D Secure (B-13 to B-15 approved by Elena, 1 Dec, 00:51; Part 5 is now complete)
| No. | Today | Proposed | Reviewer's view |
|---|---|---|---|
| B-13 | "…authenticated by 3-D Secure with the digital token…" | "…approved with the digital token…" | Approve |
| B-14 | "…[n] of these payments were authenticated through 3-D Secure using the digital token activated at [time]." | "On the records provided, [n] of these payments were approved with the digital token activated at [time] on the device labelled '[label]'." | Approve |
| B-15 | "3-D Secure approved with a digital token" | "approved with a digital token" | Approve |

- B-14 counts only payments the record marks as authenticated (W-10b). Where the record gives no device label, the device is named by its number from W-7a ("Device 1"), not by a label.

The agent's three questions, with the reviewer's view (built this way unless Elena says otherwise):
1. Apply B-13 to B-15 to every token approval. They describe the record; whose device it was is a separate line.
2. "I'm not sure" about the device: keep the 3-D Secure statements in. Only a clear "not mine" takes them out.
3. Where the device is not the Complainant's, the card scheme comparison still prints, since the scheme's rule and the record are both facts, but the line says the device is stated not to be the Complainant's.

## Part 6. Loading card scheme statements and bank terms (U-7, design only)

Nothing is built and nothing is marked verified. **Decided:** C-1 approved; C-2 approved for DBS only, with the tag check first (by the agent's count 152 of 174 pairs across the three banks have no clause carrying the tag the request asks for); C-3 approved.

### C-1. Card scheme statements (14 statements, 8 editions) (approved by Elena, 1 Dec, 01:01; the new migration it names is written and tested locally only, and applying it to staging or production is a separate go)

- **Load:** the seed step also reads `seeds/statements/schemes/`, as drafts.
- **Tie to an edition:** a statement counts for an edition only where your review of that statement against that edition is recorded (the existing `statement_reviews` record: edition, statement, `unchanged`, `reworded` or `retired`). A rewording becomes a new revision for that edition.
- **One change the database likely needs:** today it picks a statement by matching clause wording, so a statement would carry to another edition with identical clauses without your review. For scheme statements the lookup should also require the recorded review. That is a new migration, to be confirmed by a failing test first.
- **What you would check:** one sheet per edition with each statement beside its clauses. At most 60 pairs (9 Visa statements × 5 editions, 5 Mastercard × 3).
- **Order:** loading the drafts blocks an edition from being verified until its statements are reviewed, which is the intent.

### C-2. Bank term requests (66 requests: DBS 24, OCBC 18, UOB 24) (approved by Elena, 1 Dec, 01:05, for DBS only)

**DBS first (24 requests).** Elena's first customer's case is against DBS, so the DBS terms are loaded and reviewed now, as the practice run. OCBC and UOB follow after both the Bank dispute pack and the FIDReC pack are live. Order for DBS: (1) the agent checks the tags of the DBS manifests against the 24 requests and reports every request whose tag selects no clause, before anything is reviewed; (2) the two steps below; (3) Elena's sheet, one per DBS version.

None is confirmed today: no outcome or term is filled in.

- **Step 1, confirm the request:** what the document says for that purpose: `defines` (with the term), `uses_undefined` (with the term) or `not_used`. Recorded as a new `term_confirmations` entry with your name, the time and the hashes of the clauses you read.
- **Step 2, review it per version:** a new `term_reviews` entry (version, institution, product, purpose, outcome), written to the existing `standard_dependant_reviews` table. The database already refuses to verify a version without it.
- **What you would check:** one sheet per bank version showing, for each request, the clauses its tags select.
- **Size, and a problem to settle first:** 174 request-and-version pairs over 14 documents. By my count from the files, **152 of them have no clause carrying the tag the request asks for.** Before you review anything, the manifests' tags need checking: otherwise you would be confirming "not found" for clauses that exist but are not tagged.
- A changed manifest or request makes its record stale, as for statements today.

### C-3. Proof before any version is marked verified (approved by Elena, 1 Dec, 01:07; Part 6 is now decided)

Failing tests first: a scheme statement unreviewed for an edition does not print for it; a bank version with an unreviewed request is refused; a record that no longer matches its hashes is refused. Then a run on a throwaway local database. Loading a hosted database stays your decision.

## Part 7. Devices in the institution's record (U-14 to U-16; approved by Elena, 1 Dec, 01:20)

**D-1 to D-4 are approved and are built as worded.** D-5 to D-7 were approved in their later form: they are requests 1 to 3 of W-13b in Part 1, which replaced them. D-4 carries the device number as well as the end of its ID (approved 1 Dec, 01:29): "First login from Device 1 (ID ending [last 4]): [time]. The record shows [an alert sent to the Complainant at [time] / no alert or approval request sent to the Complainant]."

| No. | Where | Proposed |
|---|---|---|
| D-1 | "The institution's record of logins, devices and alerts" | "The record shows logins from [n] device IDs and [n] IP addresses between [time] and [time]." |
| D-2 | Same, where the record gives no device type | "The record does not state what type of device each ID identifies." |
| D-3 | Same | "The record shows a digital token activated at [time][ and at [time]]. It shows no token activation for [n] of the [n] device IDs." |
| D-4 | Same, for the first login of each device ID | "First login from device ID ending [last 4]: [time]. The record shows [an alert sent to the Complainant at [time] / no alert or approval request sent to the Complainant]." |
| D-5 (replaced by W-13b, request 2) | Bank letter, added to "Records I ask the bank to provide" | "For each device ID in your records, please tell me what it identifies: the type of device, whether it is an installation of your app or a browser, when it was first registered, and whether a digital token was activated on it." |
| D-6 (replaced by W-13b, request 1) | Bank letter, same list (U-19) | "For each login in your records, please tell me how it was authenticated: with the digital token, a one-time password, or another way." |
| D-7 (replaced by W-13b, request 3) | Bank letter, same list (U-19) | "For each digital token activation in your records, please tell me how it was verified, and whether Singpass Face Verification was carried out." |

The pack states what the record shows and asks the question. It does not say what kind of device an ID is from the look of the ID.

## Part 8. Choices made while building the pack order (from the agent's sheet, section D) (approved by Elena, 1 Dec, 01:23)

**G-1 to G-5 are approved as the "Reviewer's view" column states:** G-1, G-2 and G-3 stay as built; G-4 changes to one line where the two times are the same, naming both sources, and both lines where they differ; G-5 is met, since "Remedy sought" is now approved (Part 5).

The agent's numbers D-1 to D-5 are G-1 to G-5 here, because Part 7 already uses D.

| No. | Choice made, or open | Reviewer's view | Elena |
|---|---|---|---|
| G-1 | Source line of a comparison keeps today's form: "Paragraph 4.2.1 of the …, version …: "…" (R#)", not the shorter "MAS, SRF Guidelines, paragraph 4.2.1: …" | Keep. The version and the R number let a reader find the exact text | |
| G-2 | Where a record line does not begin "The record shows", the matching ending reads "… The record shows this, as the standard sets out." | Approve. Same meaning as the approved ending | |
| G-3 | Chronology: a line about the entry before it stays under it; lines with no date follow the dated list; the card scheme lines and the institution's answer stay at the end | Keep | |
| G-4 | Chronology can say twice on one day that the Complainant reported to the institution (once from the account, once from the records) | One line where the two times are the same, naming both sources. Both lines where the times differ | |
| G-5 | "Remedy sought" is not printed until Part 5 (U-2) is approved | Follows from Part 5 | |

## Part 9. Sentences for alert screenshots (U-12, from the agent's sheet, section E) (E-1 to E-7 approved by Elena, 1 Dec, 01:25)

**All of Part 9 is approved and can be built.** The ten-run proof of the reading (about US$3 of AI calls, made-up files only) is still a separate go from Elena.

| No. | Where | Proposed | Elena |
|---|---|---|---|
| E-1 | Under the record table | The screenshots of payment alerts hold [n] payment alerts, the first at [time] and the last at [time]. (E#) | |
| E-2 | A file not read in full | The times in the screenshots of payment alerts are not shown: the file could not be read in full. | |
| E-3 | 12 hours after a token was activated | The screenshots show [n] payment alerts in the 12 hours after it. | |
| E-4 | Chronology | The first payment alert in the screenshots was at [time]. / The last was at [time]. | |
| E-5 | Fraud surveillance comparison (record line) | The screenshots show [n] payment alerts between [time] and [time]. | |
| E-6 | Evidence index (today: "an uploaded document") | screenshots of payment alerts (uploaded) | |
| E-7 | Record table | A "Source" column on every row: "Institution's record" or "Complainant's screenshot". Without it a reader takes a screenshot row for the institution's own record | **Approved 30 Nov, 14:11** |

E-7 also carries U-18: the two sources are read together, and each row says which one it came from.

## What is still open, as of 1 Dec, 01:29

Every sentence in this document is decided. Approved at 01:29: D-4 with the device number; and the two U-19 sentences, "The record shows [n] logins between [time] and [time]. It states how [n] of them were authenticated: [method], [n]; [method], [n]." (where none is stated: "It does not state how they were authenticated.") and "The condition for this measure is in [paragraph]. [What the record shows.]".

- **The ten-run proof for alert screenshots: go given by Elena, 1 Dec, 01:29.** Made-up files only, a US$3 ceiling, keys placed by Elena in her own file and never shown.
- **Still conditional, not goes:** the corpus migrations and load on staging, and the update's switch on staging and then production. Elena's condition is that #121 is released and signed off first. As of 01:29 #121 is not released: its gate run failed on 30 Nov, a fix is awaiting deploy, and her walkthrough has not started. Each migration and each switch change needs her go at that time.
- **Terms clause 6.4: closed (Elena, 1 Dec, 01:32). The Terms stay as they are.** The rule that no screen offers a refund covers the product's screens; the Terms are the contract and keep "we will put it right or refund you". No change, and nothing goes to the legal reviewer for this.

## Proposed, 1 Dec: the other two wallet page endings (not approved, not built)

Approved on 1 Dec and built in #149: "DBS's page 'Add Card to Mobile Wallet', as captured on [date]: …" and "The record differs from what DBS's page 'Add Card to Mobile Wallet' (R1) says." Two other endings can print for a wallet page and still use the old form.

| No. | When it prints | Today | Proposed | Elena |
|---|---|---|---|---|
| P-1 | The record does not show enough to compare | The records provided do not show whether what paragraph Important information of the Add Card to Mobile Wallet (R1) sets out took place. | The records provided do not show whether what DBS's page 'Add Card to Mobile Wallet' (R1) says took place. | |
| P-2 | The card was added before the page's stated start date | The standard's condition for this duty is in paragraph Important information of the Add Card to Mobile Wallet (R1). [record line] | DBS's page 'Add Card to Mobile Wallet' (R1) says when it applies from. [record line] | |

**P-1 and P-2 approved by Elena, 1 Dec, 21:04** (sent to the agent in her reply), P-2 with "says" in place of "states" so all three wallet lines use the same verb. Built in #149. Also approved that day and built in #148: the document headings "DBS Credit Card Agreement, version in force on [date], clause 3:" and "DBS's Terms and Conditions Governing Accounts (Applicable to individuals), version in force on [date], Section B, clause 15:" (the word "clause" is never repeated, and the bank's name is not added where the title already starts with it).

**Not in use (Elena, 1 Dec, 19:33).** The 18 DBS requests that no pack section reads, and the two Visa statements behind rows 6a, 6b, 7a and 7b, are listed in `supabase/standards/not-in-use.json` as marked by the platform. They are not loaded, no review is recorded for them, and none is marked "retired", which is one of Elena's own review answers. DBS row 17 (debit card agreement) stays blocked: its in-force date is not on file, and it waits for a debit card case.

## Proposed, 1 Dec: G-4, one chronology line for the report to the institution (not approved, not built)

**What prints today** (made-up case):

- "13 September 2025: The Complainant reported the scam to the institution"
- "13 September 2025: The Complainant reported to the institution on 13 September 2025. The record shows the card blocked at 08:45 on 13 September 2025. (E4)"

**Finding.** Both lines come from one confirmed fact, the date of the report. The institution's record gives the block, not a second time for the report. So the two report times are always the same today, and "both lines where the times differ" has nothing to apply to yet.

**Proposed: one line in place of the two.** The chronology already prints the date before it. "[block]" is the sentence already used: "The record shows [the card / access to the account] blocked at [time]." or "The records provided do not show [the card / access to the account] blocked."

| No. | When | Proposed | Elena |
|---|---|---|---|
| G-4a | A document in the case also shows the report | "The Complainant states, and [E#] shows, that the scam was reported to the institution. [block] (E#)" | |
| G-4b | Only the Complainant states it | "The Complainant states that the scam was reported to the institution. [block] (E#)" | |

The "(E#)" at the end is the record that shows the block, and is left out where none does. "The sequence the records show" appears only inside the chronology, so no other part of the pack changes.

## Part 10. Tribunal decision and the records table (U-25, U-26)

Proposed by the reviewer, 8 Dec. **Approved by Elena, 8 Dec, 12:52:** T-9, the mapping of requests to account kinds, the table's place (after the three technical record sections, before the duties), and that the decision prints wherever a definition of gross negligence prints, always with T-3. **T-1 to T-8 approved as written by Elena, 8 Dec (her reply to agent 2).** Nothing is built before the hold below is lifted. Quotations from the decision are taken only from the text Elena has verified, and are never altered.

**T-1, line before the quotations:** "The Small Claims Tribunals considered gross negligence in a case of unauthorised card transactions after a phishing scam, *JGX v JGZ* [2026] SGSCT 11:"
Then, in the tribunal's own words: its statement on disclosure through phishing (paragraphs 30 and 35); the test (paragraphs 32 to 34); what it found to be gross negligence (paragraphs 37 to 42).

**T-2, the outcome:** "In that case the tribunal dismissed the cardholder's claim (paragraphs 43 and 44)."

**T-3, what the decision is:** "The decision concerned a credit card and was decided under the card agreement and the ABS Code of Practice for Banks – Credit Cards. It is a decision of the Small Claims Tribunals on its own facts. It does not bind FIDReC."

**T-4, heading of the records table:** "Technical records requested and what the institution provided"

**T-5, columns:** "Record requested", "Requested in the complaint to the institution", "Requested again", "The institution's answer", "What the records provided contain", "Not provided"

**T-6, answer words:** "Provided", "Provided in part", "Not provided", "The institution states it holds no record", "No answer". "Declined (E#)" only where a document from the institution shows it declined.

**T-7, line under the table:** "Of [n] records requested, [n] were provided in full, [n] in part and [n] were not provided."

**T-8, the request:** "The Complainant asks that the institution provide the records marked 'Not provided' or 'Provided in part' above."

**T-9, pointer to the facts (approved 8 Dec):** "The alerts the records show, and when the Complainant reported to the institution, are set out in the chronology and in the institution's record of logins, devices and alerts."

**Hold on quoting the decision (8 Dec).** The agent's report of the terms: eLitigation's Terms of Use (clauses 4.2 and 6.1) do not allow text from the site to be reproduced without written approval, and the Judiciary's terms allow no reuse for commercial purposes without written permission, apart from fair dealing. A paid pack is a commercial use. So no paragraph of the decision is quoted in a pack until the legal reviewer has answered, or the Judiciary has given written permission. T-1 to T-3 stay approved for use with whatever form is allowed. The fallback is a citation with paragraph numbers and a neutral summary of both halves, whose wording needs Elena's approval; a summary is never printed as a quotation.

**Elena's position on quoting (8 Dec, 14:00):** quoting the tribunal to set out a scam victim's position against a financial institution is fair dealing. Recorded as her position.

**Hold lifted by Elena, 8 Dec, 14:13:** "lift the hold - we are using judiciary decision. i will write to them to confirm at a later stage. we are using it for fair dealing purposes." The tribunal's paragraphs may be quoted as U-25 sets out: short passages, word for word, with the citation and paragraph numbers, both halves together. Her letter to the Judiciary follows later. The decision still enters the corpus and is verified by her before anything prints. This decision covers the tribunal decision only; the other publishers in `legal-review-quoted-sources-2026-12-08.md` are a separate question for the legal reviewer.

### Screen wording for "Records you asked for" (U-26): approved by Elena, 8 Dec, 14:00

Screens say "your bank" throughout.

- **R-1, title:** "Records you asked for"
- **R-2, intro:** "Your FIDReC pack lists each record you asked your bank for, what your bank answered, and what is still missing. Only the records that apply to your accounts are shown."
- **R-3:** "When did you send your letter to the bank?" Help text: "The letter in your Bank dispute pack asks for these records." Choices: a date, or "I haven't sent it yet".
- **R-4, short names:** "Logins", "Devices", "Digital token", "Changes to your account", "Alerts and codes", "Payments from your account", "Card payments", "Holds and blocks", "Your report to your bank", "Your balance", "What the records mean".
- **R-5, question on each card:** "What did your bank do?"
- **R-6, choices and what each prints in the pack:** "It gave these records" (Provided); "It gave some of them" (Provided in part); "It refused" (Declined (E#), with a document); "It said it has no record" (The institution states it holds no record); "No answer yet" (No answer).
- **R-7, after "It refused":** "Which document from your bank shows this?" Help text: "Upload it first if it isn't here. Without a document from your bank, your pack says 'Not provided'."
- **R-8, after "It said it has no record":** "Which document shows this? (optional)"
- **R-9:** "The records you uploaded show: [parts]."
- **R-10:** "Not in the records you uploaded: [parts]."
- **R-11, before any records are uploaded:** "When you upload records from your bank, we'll show here what they contain."
- **R-12:** button "Save"; confirmation "Saved. Your FIDReC pack uses these answers when it is made."
- **R-13, on the FIDReC confirm step:** "Records you asked for: [n] of [n] answered." with a "Check them" link.

**Still open:** the legal reviewer's answer on the other quoted sources.

## Part 11. Two decisions of 1 Dec, recorded (Elena confirmed both stand, 8 Dec)

Both were approved on 1 Dec and built that day (commit `50a2a478`, merged with #146), but were not written here until now.

- **The bank letter's line after the refund sentences**, where "Remedy sought" prints: "I also ask you to give me the findings of your investigation, and to confirm which alerts, checks or holds applied to these payments." The letter asks for the money once. Where "Remedy sought" does not print, the full sentence stays: "I ask you to review the disputed payments and restore my funds, to give me the findings of your investigation, and to confirm which alerts, checks or holds applied to these payments." (`supabase/functions/_shared/facts/remedy.ts`)
- **"Remedy sought" sits above the executive summary** in both packs, on screen and in the files, so it is on page one whatever the summary's length.

## Part 12. Card payments before the first edition held (approved by Elena, 8 Dec, 23:42)

Elena: "yes agree with these statements - they are complete". The second was drafted in the lanes review of 24 Nov and left open there; neither was on record as approved before now.

- **X-1. Card scheme section**, once for each payment date not covered: "This pack does not hold [scheme]'s rules as in force on [date]." The code's line read "in force on"; it changes to "as in force on" to match X-2. No statement and no comparison prints for that date.
- **X-2. Chronology:** "This pack does not hold [scheme]'s rules as in force on [payment date]. The nearest edition held is dated [date]. The lines below are from that edition."

The card scheme section sets the record beside a rule, so it sets nothing beside a rule that was not in force. The chronology describes the process and names the edition it uses. See requirements 15.11.

## Part 13. Card scheme statements, DBS answers and two lines (approved by Elena, 9 Dec, 15:02)

**S-1. The 12 card scheme statements are approved as written** (Elena: "yes card scheme statements are approved"), as they stand in `supabase/standards/seeds/statements/schemes/mc.json` and `visa.json` on `feat/fidrec-update`, read to her in full on 9 Dec:

- Mastercard: `mc.authenticated`, `mc.cardholder`, `mc.dispute.permitted`, `mc.pin`, `mc.report`.
- Visa: `visa.3ds.attempted`, `visa.3ds.authenticated`, `visa.cardholder`, `visa.dispute.permitted`, `visa.no3ds`, `visa.report`, `visa.token.authenticated`.

This is the approval of the wording. The check of each statement against each edition is her record in #165 (8 editions, 50 statement reviews). `visa.parties` and `visa.resolve` are set aside; no section reads them. The seed files' notes that the statements are drafts, and that the Mastercard ones are "not approvable until checked against the 19 May 2026 edition", predate her review and are superseded by #165 and this entry.

**S-2. DBS, wallet rows 23 and 24.** "No waiting period stated" and "no start date" stand. Authentication: **"None stated"** (Elena: "none stated"). The Apple Pay, Google Pay and Samsung Pay clauses are not added to the request.

**S-3. DBS, row 6 (digital banking, clause 5).** The clause uses both "negligence" and "recklessness" and defines neither (Elena, 9 Dec, 01:41). Both are recorded.

**S-4. The line where the terms use two words without defining them** (Elena: "yes agree approved"): "The terms use 'negligence' and 'recklessness' and do not define them." It replaces "The terms use 'negligence, recklessness' and do not define it." The one-word form of the sentence is unchanged.

**S-5. DBS debit card terms.** The document's only date is "October 2020". Elena: "yes approved": the terms are treated as in force from **31 October 2020**, and the pack prints the edition as "October 2020", as the document does, with no day added.

**Still with Elena:** the DBS versions sheet, 16 rows (each request checked against each version). DBS is checked from its first version held, as the card schemes are (requirements 15.11, accepted defect 1); Elena's own measure case has payments in October 2025, after every start date held.

## Part 14. Lines for terms that are not held (approved by Elena, 9 Dec, 23:32, as placeholder wording)

Elena: "yes should be part of the defect as placeholder words that will have to be removed after defect is fixed." None of these was in this file before. They are fixed wording chosen by code. [bank] is the first institution named in the case's documents. For DBS, OCBC and UOB the pack prints its own fixed form ("DBS/POSB's terms …", "OCBC's …", "UOB's …") whatever spelling the documents use; any other bank prints as the documents spell it; where no institution is named it prints "The institution". (Corrected 10 Dec at the agent's question; the lines themselves are unchanged.) [date] prints like "3 July 2025".

| No. | Line | Where it prints |
|---|---|---|
| N-1 | "[bank]'s terms in force on [date] are not held." | "What each framework says about customer fault", once for each product the disputed payments were made on |
| N-2 | "The institution's own terms in force on [date] are not held for that date." | "The conduct the records show, and what each document refers to", one line for each date |
| N-3 | "[bank]'s published practice on adding cards to mobile wallets is not held." | "Industry codes, announced measures and MAS's stated positions", only where the record shows a card added to a mobile wallet and that bank's own page is not held |

- A fourth form, "[heading] link not held", cannot print with the data loaded and is not approved.
- **Who sees N-1 and N-2:** every OCBC and UOB case, until their terms are confirmed (requirements 15.11, accepted defect 3); a DBS case only for a payment dated before DBS's first verified version for that product; and every case against a bank whose terms are not held at all.
- **"Placeholder" applies to OCBC and UOB.** For a bank whose terms GuideBuoy does not hold, the lines keep printing after the defect is fixed, until that bank's terms are held. Elena decides then whether the wording stays.

## Part 15. The patch and U-27 (approved by Elena, 12 Dec, 19:09)

**P-1. A story with no payment date at all: Fix A** (Elena: "I agree with Fix A"). When no payment date is known, the rules are read as they stood on the confirmed date the person discovered the scam. Printed once:
- FIDReC pack: "The payment dates are not confirmed by a statement. The rules below are read as they stood on [date], the date the Complainant discovered the scam."
- Bank pack: "The payment dates are not confirmed by a statement. The rules below are read as they stood on [date], the date I discovered the scam."

Fix A is built together with the prompt line if the story-date proof confirms its cause (requirements 15.11, route R2 note; fix options note of 11 Dec).

**U27-1. Cut-off messages** (Elena: "just use one sentence but put a (s) nxt to message - simple"): "[n] message(s) are cut off at the edge of a screenshot and are not counted." One form for every count; no separate singular sentence.

**U27-2. No statement gives the year** (Elena: "yes this is ok"): "The times in the screenshots of payment alerts are not shown: the messages carry no year, and no statement in the case gives one."

U27-1 and U27-2 replace the two placeholders of requirements 15.13; the "[PLACEHOLDER U-27, NOT APPROVED]" mark is removed. A count-only form of E-1 for card alerts with no time is not approved; agent 1 proposes it first if it is needed.

**E-1, count-only forms for payment alerts with no time of their own (approved by Elena, 12 Dec, evening):**
- **Only alerts with no time:** "The screenshots of payment alerts hold [n] payment alert(s). They carry no time of their own, so no first or last time is shown."
- **Some timed, some not:** "The screenshots of payment alerts hold [n] payment alert(s). [k] of them carry a time: the first at [time] and the last at [time]."

Built by agent 1 on `feat/u27-alert-transcription` (`98a905fc`, `6ad95462`). E-1 as approved earlier stays for a file where every payment alert carries a time.

**The card-line fallback** (the card line applied only to uploaded documents) was not needed: with the approved prompt line, the story-date proof gave 10 of 10 dated reads under both prompts (patch runbook, "The proof, 12 Dec").

## Part 16. U-26 wording, and the walkthrough fixes W-1 to W-4 (Elena, 13 Dec)

**U-26 (on hold in the backlog as PB-012; built on `feat/u26-records-table`):**
- The parts: 53, word for word from W-13b, with 5.1 split into Alerts sent, One-time codes sent and Approval requests sent; 9.1 "When the report was recorded"; 9.2 "How the report was made".
- Q6, screen: "When did you file with FIDReC?"
- Sentence 1, pack: "[The institution's letter of [date] / The records provided] (E#) could not be read in full, so [it is / they are] not used for this row."
- Sentence 2, screen: "From your bank's letter of [date]: [answer]. You can change this if it is not right."
- Sentence 3, pack: "[Short name]: stated in the institution's letter of [date] (E#), not in the records provided."
- Sentence 4, screen: "This reply is dated after you filed with FIDReC on [date]. It will be used when you make the pack again."
- Sentence 5, pack: "The sentence in [the institution's letter of [date]] (E#) that answers this request is not quoted, because it contains a card number, an identity number or a one-time code." The row keeps the answer code decided and names the document; only the quotation goes.

**Walkthrough fixes (next release, with the patch and U-27; requirements 15.16):**
- W-1, the in-app back button on "Upload supporting evidence": "Back to your answers".
- W-2, under "Check or change your facts" on the Bank dispute pack and FIDReC pack pages: "Your pack was made from the facts you confirmed on [date]. Changing your facts now does not change this pack."
- W-3, the free evaluation's buttons are renamed "Download PDF" and "Download Word", the same as the packs.
- W-4, on the FIDReC pack page the Bank dispute pack section is replaced by "Your Bank dispute pack" with "Download PDF" and "Download Word"; no "Generated" line. (Agent 2, 13 Dec: the section never generated a second pack; it only downloads the stored one.)
