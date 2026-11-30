# FIDReC update: for Elena's approval

Written 30 Nov 2026. Nothing proposed here is built into a screen or a pack. Answer each item with **Approve** or your change. No real case data.

## A. Checklist lines that still say "you" (U-8)

Generated from the code across every checklist fact. The left column is what a pack prints today.

| No. | Today | Proposed for the packs |
|---|---|---|
| A-1 | Your bank's record of logins, devices and alerts | The bank's record of logins, devices and alerts |
| A-2 | Your bank's record of how the card payments were approved | The bank's record of how the card payments were approved |
| A-3 | Which devices in the records are yours | Which devices in the records are the Complainant's |
| A-4 | Whether you asked your bank for its records of logins and devices | Whether the Complainant asked the bank for its records of logins and devices |
| A-5 | Whether you asked your bank to dispute the card payments | Whether the Complainant asked the bank to dispute the card payments |
| A-6 | What your bank did about disputing the card payments | What the bank did about disputing the card payments |
| A-7 | The word your bank used to describe your actions | The word the bank used to describe the Complainant's actions |
| A-8 | Your balance before the first payment you dispute | The Complainant's balance before the first disputed payment |
| A-9 | The amount above which your bank sends a payment alert | The amount above which the bank sends a payment alert |
| A-10 | Your bank's requests to pay the disputed amount | The bank's requests to pay the disputed amount |
| A-11 | Dates of your dispute with FIDReC | Dates of the Complainant's dispute with FIDReC |
| A-12 | Your card account's status in a credit bureau report or your bank's letter | The card account's status in a credit bureau report or the bank's letter |
| A-13 | …the institution's own record of logins, devices and alerts for the dates of the payments; you can ask the institution for it in writing | …; the Complainant can ask the institution for it in writing |
| A-14 | …including the device or token that approved it; you can ask the institution for it in writing | …; the Complainant can ask the institution for it in writing |
| A-15 | The police's reply on the outcome of the investigation: if the police have replied to you by email or letter about the investigation, you can add a copy. This is optional. | The police's reply on the outcome of the investigation: if the police have replied to the Complainant by email or letter about the investigation, a copy can be added. This is optional. |
| A-16 | S$[amount] (set by you) | S$[amount] (set by the Complainant) |
| A-17 | your own statement (who states a credit bureau report) | the Complainant's own statement |

Also: the credit bureau suggestion ("If your bank reported the disputed amount to a credit bureau…") is approved wording that **no screen or output shows today**. If it should show, its pack form would be: "If the bank reported the disputed amount to a credit bureau, a copy of the Complainant's credit bureau report can show it. This is optional."

Requirement 15.2 takes the checklist out of the FIDReC pack. If you ask for 15.2 to be built, these lines matter for the Bank dispute pack and the screen only.

## B. New sentences for section 15

The packs' third-person text says "the Complainant". The Bank dispute pack's letter stays in "I".

### U-1: already filed with FIDReC

Built: with the switch on, a filed complaint is no longer told the six months have ended.

| No. | Where | Proposed |
|---|---|---|
| B-1 | "Filing with FIDReC" | The Complainant states the complaint was filed with FIDReC on [date], reference [reference]. |
| B-2 | Same, with no reference given | The Complainant states the complaint was filed with FIDReC on [date]. |

The question "Have you already filed with FIDReC?" already exists. **Question for you:** requirement 15.1 says to ask it first. First in which place: the story questions, or the question shown when the FIDReC pack is offered? (15.1 names `components/state-machine/layer3/fidrec-offer.tsx`; the file is in `components/state-machine/transition/`.)

Within the six months a filed case still reads "FIDReC must receive the complaint by [date]". Drop that sentence for a filed case too?

### U-2: "Remedy sought"

Built, not connected: the figures (total, from the bank account, by card, charges on top).

| No. | Pack | Proposed |
|---|---|---|
| B-3 | FIDReC | The Complainant seeks a full refund of all unauthorised payments, totalling [total]: [account amount] from the bank account and [card amount] by card. |
| B-4 | FIDReC, with charges | The Complainant also seeks a refund of the finance charges and bank fees of [charges] charged on top: [total with charges] in all. |
| B-5 | Bank letter | I ask for a full refund of all the payments I did not authorise, totalling [total]: [account amount] from my bank account and [card amount] by card. |
| B-6 | Bank letter, with charges | I also ask for a refund of the finance charges and bank fees of [charges] charged on top: [total with charges] in all. |

Where all the money left one source, the part after the colon is left out.

**Questions for you:**
1. **Payments the person made themselves** (investment, job or romance scams): "unauthorised" and "I did not authorise" would be wrong. What should those cases say?
2. Money from an e-wallet or an unknown source: say "[amount] from other sources", or leave it unnamed?
3. Payments in more than one currency: the figures are not added. Proposed: no total, and the existing payments table speaks for itself.

### U-3: credit limit against charges

Built, not connected: the limit is read from a card statement's heading (read correctly on the made-up card statement; images are not read), and whether the charges exceed it.

| No. | When | Proposed |
|---|---|---|
| B-7 | Charges larger than the limit | The card statement shows a credit limit of [limit]. The disputed card charges total [total], which is more than the limit. |
| B-8 | Otherwise | The card statement shows a credit limit of [limit]. The disputed card charges total [total]. |

When charges are below the limit, whether they took the card over it depends on the balance before them. B-8 says nothing about that.

### U-4: records asked for and refused

**Nothing built:** it is a question and a sentence, and both need your words.

| No. | Where | Proposed |
|---|---|---|
| B-9 | Question, after "did you ask for records" | What did the bank answer? |
| B-10 | Choices | It gave the records · It gave some of them · It refused · No answer yet |
| B-11 | FIDReC pack | The Complainant asked the bank for its records on [date]. The Complainant states that the bank [provided them / provided some of them / declined to provide them / has not answered]. |
| B-12 | Bank letter | I asked for these records on [date]. [I have received them. / I have received only some of them. / You declined to provide them. / I have not had an answer.] |

### U-6: token approval and 3-D Secure

Built: where the person says the device is not theirs, a token-approved payment no longer brings in the Visa or Mastercard authentication statements or the MAS reply on 3-D Secure. The record lines below still say "3-D Secure" until you approve new words.

| No. | Today | Proposed |
|---|---|---|
| B-13 | …authenticated by 3-D Secure with the digital token… | …approved with the digital token… |
| B-14 | On the records provided, [n] of these payments were authenticated through 3-D Secure using the digital token activated at [time]. | On the records provided, [n] of these payments were approved with the digital token activated at [time] on the device labelled '[label]'. |
| B-15 | 3-D Secure approved with a digital token | approved with a digital token |

**Questions for you:**
1. Apply B-13 to B-15 to every token approval, or only where the device is not the person's?
2. "I'm not sure" about the device: today the 3-D Secure statements still come in. Keep, or treat like "not mine"?
3. The Visa and Mastercard comparison lines still set a token approval beside the scheme's list for authenticated payments. Should they, where the device is not theirs?

## C. U-7: loading card scheme statements and bank term requests (design only)

Nothing is built and nothing is marked verified.

### C-1. Card scheme statements (14 statements, 8 editions)

- **Load:** the seed step also reads `seeds/statements/schemes/`, as drafts.
- **Tie to an edition:** a statement counts for an edition only where your review of that statement against that edition is recorded (the existing `statement_reviews` record: edition, statement, `unchanged`, `reworded` or `retired`). A rewording becomes a new revision for that edition.
- **One change the database likely needs:** today it picks a statement by matching clause wording, so a statement would carry to another edition with identical clauses without your review. For scheme statements the lookup should also require the recorded review. That is a new migration, to be confirmed by a failing test first.
- **What you would check:** one sheet per edition with each statement beside its clauses. At most 60 pairs (9 Visa statements × 5 editions, 5 Mastercard × 3).
- **Order:** loading the drafts blocks an edition from being verified until its statements are reviewed, which is the intent.

### C-2. Bank term requests (66 requests: DBS 24, OCBC 18, UOB 24)

None is confirmed today: no outcome or term is filled in.

- **Step 1, confirm the request:** what the document says for that purpose: `defines` (with the term), `uses_undefined` (with the term) or `not_used`. Recorded as a new `term_confirmations` entry with your name, the time and the hashes of the clauses you read.
- **Step 2, review it per version:** a new `term_reviews` entry (version, institution, product, purpose, outcome), written to the existing `standard_dependant_reviews` table. The database already refuses to verify a version without it.
- **What you would check:** one sheet per bank version showing, for each request, the clauses its tags select.
- **Size, and a problem to settle first:** 174 request-and-version pairs over 14 documents. By my count from the files, **152 of them have no clause carrying the tag the request asks for.** Before you review anything, the manifests' tags need checking: otherwise you would be confirming "not found" for clauses that exist but are not tagged.
- A changed manifest or request makes its record stale, as for statements today.

### C-3. Proof before any version is marked verified

Failing tests first: a scheme statement unreviewed for an edition does not print for it; a bank version with an unreviewed request is refused; a record that no longer matches its hashes is refused. Then a run on a throwaway local database. Loading a hosted database stays your decision.

## D. Built since (U-10, U-11, W-2, W-3, W-4, U-13): choices to confirm

An earlier version of this section said the fourth comparison ending was not in the approved list. That was wrong: W-3 lists all four.

| No. | Choice made, or open | Your call |
|---|---|---|
| D-1 | Comparison source line: kept as it was ("Paragraph 4.2.1 of the …, version …: "…" (R#)"). Your example was "MAS, SRF Guidelines, paragraph 4.2.1: …" | Keep, or change to your form? |
| D-2 | Where a record line does not begin "The record shows", the matching ending reads "… The record shows this, as the standard sets out." | Approve? |
| D-3 | Chronology: a line about the entry before it stays under it; lines with no date follow the dated list; the card scheme lines and the bank's answer from the old sequence section stay at the end of Chronology | Keep? |
| D-4 | Chronology can say the Complainant reported to the institution twice on one day (one line from the story, one from the records) | Merge, or keep both? |
| D-5 | "Remedy sought" is not printed until section B is approved | |

## E. U-12 sentences (not built)

| No. | Where | Proposed |
|---|---|---|
| E-1 | Under the record table | The screenshots of payment alerts hold [n] payment alerts, the first at [time] and the last at [time]. (E#) |
| E-2 | A file not read in full | The times in the screenshots of payment alerts are not shown: the file could not be read in full. |
| E-3 | 12 hours after a token was activated | The screenshots show [n] payment alerts in the 12 hours after it. |
| E-4 | Chronology | The first payment alert in the screenshots was at [time]. / The last was at [time]. |
| E-5 | Fraud surveillance comparison (record line) | The screenshots show [n] payment alerts between [time] and [time]. |
| E-6 | Evidence index (today: "an uploaded document") | screenshots of payment alerts (uploaded) |

**A risk to decide before this goes live:** as asked, the screenshot entries print in the table headed "The institution's record of logins, devices and alerts". Nothing in a row says it came from the Complainant's screenshots, so a reader would take it for the bank's own record. Proposed: a column "Source" reading "Bank record" or "Complainant's screenshot".
