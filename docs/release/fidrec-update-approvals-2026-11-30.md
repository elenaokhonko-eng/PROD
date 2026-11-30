# FIDReC update: what Elena approves before it goes live

Prepared 30 Nov 2026 by the reviewer, from `feat/fidrec-update` at `f87abd8`. Every sentence below is in the code marked "wording awaiting Elena's approval". Answer each item with **Approve** or your change. Nothing here is real case data.

## Part 1. Wording (14 items)

**W-1. Headings of the new pack sections** (`update/render.ts`)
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

**W-5. The 12 hours after a digital token was activated**
- "The record shows [activity] at [time] on a device labelled '[label]'."
- "The records provided show none."
- "The record shows a card added to a mobile wallet. See 'Card added to a mobile wallet'."

**W-6. A quotation with no approved introduction:** "[Title], dated [date]:"

**W-7. Column labels of the record tables:** Date; Card ending; Payment; Card scheme; Entry mode; Result; Device; Time; Entry; Device reference; IP address; Channel; Authorised by; Sent to; Token reference; Merchant; Amount in the record; Authentication; Added to a mobile wallet; Wallet device; Wallet authentication; Removed from the wallet.

**W-8. Names of documents in a line:** MAS Notice FSM-N05, FSM-N06, FSM-N07, FSM-N08; The ABS media statement of 17 February 2025; The MAS–ABS media release of 19 January 2022; MAS's written reply of 13 January 2026; The Visa Core Rules; The Mastercard Chargeback Guide.

**W-9. What each line of the bank's access record is called:** Login; Login recorded as from a new device; Digital token activated; Device registered; Payee added; Transaction limit changed; Transaction notifications disabled; Contact details changed; One-time code sent; Alert sent; Payment authenticated; Access blocked; Other entry.

**W-10. Card record words:** chip; contactless; card details keyed in; online; mobile wallet. Result: authenticated; attempted; failed. Wallet approval: SMS one-time code; in-app approval; digital token.

**W-11. The police's reply (CR-1)**
- Fact name: "The police's reply on the outcome of the investigation"
- Document name: "the police's reply on the investigation (uploaded)"
- Suggestion when none is uploaded: "The police's reply on the outcome of the investigation: if the police have replied to you by email or letter about the investigation, you can add a copy. This is optional."
- In the pack: "Dated [date]" followed by the reply's own words in quotation marks; "[Fact]: shown by the police's reply on the investigation (uploaded)."

**W-12. Account status and credit records:** the status in the letter's own words in quotation marks, "as at [date]"; "the bank's letter"; "Date not given".

**W-13. Bank dispute pack: two new headings and two requests**
- Heading: "Records I ask the bank to provide"
- "Please give me the bank's record of the logins to my account, the devices used or registered, any digital token activation, the IP addresses recorded, and the alerts and one-time codes sent, around the time of the disputed payments."
- "Please give me the bank's record of how each disputed card payment was approved: the authentication used (for example 3-D Secure with a one-time code or a digital token), where any code was sent, the device or token that approved it, and any card added to a mobile wallet."
- Heading: "What the E-Payments User Protection Guidelines say while a transaction is disputed"

**W-14. Other**
- Heading of the list of clauses cited: "Documents cited in the sections above"
- Pricing page: "Prices in Singapore dollars. No GST is added."
- Pricing page: "Paid packs are made for your case on demand, so they aren’t normally refundable once made. If a pack fails, has an error caused by our systems, or you were charged twice, email info@guidebuoyai.sg within 14 days and we’ll put it right or refund you."

**Reviewer's notes on Part 1**
- W-1 item 5 is long. A shorter form: "Timed points in the SRF Guidelines and the EUPG".
- W-1, W-3: under option A the packs say "the Complainant" with a capital C. The update's lines must follow it.
- W-14, the refunds line: on 27 Nov you decided no screen offers a refund. This line does. Decide whether the pricing page is the exception.
- W-10 fits your point of 30 Nov: a payment approved with a digital token is named as that, not as 3DS.

## Part 2. Decisions that are yours

| No. | Decision | What it does |
|---|---|---|
| D-1 | Load the standards corpus into the **staging** database | The verified clauses and approved statements become available to the pack on staging. Needs your OK; it is on no hosted database today |
| D-2 | Switch the update's sections on, on **staging** (`FIDREC_UPDATE_SECTIONS_ENABLED`) | The new sections print in packs on staging |
| D-3 | The same two for **production** | Only after the update has passed its gate and your walkthrough |

## Part 3. What the reviewer does, and when

| Step | Waits for |
|---|---|
| Record the rule rows held back (6, 8, 11, 18 to 21); the SRF, EUPG, Response to Consultation, ABS card code and FIDReC Terms of Reference versions then become ready | The Part B rule wording reaching the update branch (the second agent's merge) |
| Record the 8 card scheme versions and 41 bank versions you marked Verified | The loader loading card scheme statements and bank term requests (requirement U-7 in section 15 of the requirements) |
| Check every record against the branch and report what is ready | Both of the above |
