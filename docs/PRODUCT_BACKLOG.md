# GuideBuoy AI — Product Backlog

Owner: Elena
Started: 9 December 2026
Status key: **Proposed** → **Ready** → **In progress** → **Released**

This file is the single list of product features waiting to be built. Each item gets an ID, a status, a short description of the problem and the outcome, scope, and open questions. Agents read items from here; Elena decides priority and moves items to **Ready**.

---

## Backlog summary

| ID | Feature | Workflow | Status | Priority |
|----|---------|----------|--------|----------|
| PB-001 | Small Claims Tribunal (SCT) Case Pack | Scam & fraud | Proposed | TBD |

---

## PB-001 — Small Claims Tribunal (SCT) Case Pack

**Status:** Proposed
**Workflow:** Scam & fraud (first workflow)
**Added:** 9 December 2026

### Summary

A paid case pack that prepares a scam or fraud victim's filing at the Small Claims Tribunals (SCT) of the State Courts of Singapore, for claims of up to S$20,000. It turns the user's story, documents and confirmed facts into a filing-ready pack the user submits themselves through the Community Justice and Tribunals System (CJTS).

### Problem

Scam and fraud victims with smaller losses may want a tribunal route as well as, or instead of, the bank complaint and FIDReC routes. Preparing an SCT claim — choosing the respondent, stating the claim, putting evidence in order, and fitting the tribunal's limits — is hard for a person to do alone.

### Who it is for

- Scam and fraud victims in Singapore whose claimed amount is S$20,000 or less.
- Claims above S$20,000 and up to S$30,000 only where both parties sign a Memorandum of Consent (the pack must state this and must not let a user split one claim into several to fit the limit).

### Eligibility rules the product must apply

Checked against official SCT guidance (judiciary.gov.sg), to be re-verified before release:

- Claim value: not more than S$20,000; up to S$30,000 with a Memorandum of Consent signed by both parties.
- A claim must not be divided into separate SCT claims just to bring each under the limit.
- Time limit: filed within 2 years of the event that gives rise to the claim. Older claims are pointed to the civil courts (e.g. Magistrates' Courts) — the pack states this neutrally.
- Claim type must fall within SCT jurisdiction. A scam-loss claim against the card-issuing institution has been heard as a claim under a contract for the provision of (credit card) services — see JGX v JGZ [2026] SGSCT 11 (Q1, resolved).
- Filing fees depend on the claim amount and whether the claimant is an individual — the pack shows the official fee table link, not a hard-coded figure.

### What the pack contains (draft scope)

1. **Eligibility check** — amount, time since the event, claim type, respondent; states the result in facts, never blocks purchase (consistent with the buy-first rule for other packs).
2. **Parties** — claimant details and the respondent (e.g. the institution), including the respondent details CJTS asks for.
3. **Statement of claim** — a neutral, fact-based account built from the confirmed story and documents, in the format CJTS expects.
4. **Amount claimed** — a payments table (transaction, date, merchant/payee, amount) read only from bank or card statements, with the total.
5. **Timeline** — key dates: scam event, report to the institution, police report, the institution's reply, any FIDReC step.
6. **Evidence list** — every uploaded document, labelled and numbered for the tribunal, with gaps stated neutrally (same wording rules as the bank and FIDReC packs).
7. **Filing guide** — step-by-step instructions for filing on CJTS, fees link, what happens after filing (consultation, then hearing), and what to bring.
8. **Downloads** — PDF and Word (.docx), as for the other paid packs.

### Product rules carried over from existing packs

- Neutral, fact-based wording throughout; "the institution", not "the bank".
- A case cannot exist without a story; conflicts between story, answers and documents are confirmed by the user before generation.
- Buy first; required documents are asked for at generation, not before payment.
- No screen offers a refund.
- Payments are read only from bank or card statements.
- Nothing is removed from the confirmed pack schema — where something cannot be stated, the pack describes the situation in words.
- The human case owner reviews everything and clicks generate themselves.

### Open questions (need Elena's decision or legal review)

- **Q1 — Jurisdiction: RESOLVED (9 Dec 2026).** Yes. In JGX v JGZ [2026] SGSCT 11 (Tribunal Magistrate Joel Tan, 12 June 2026), a credit-card scam victim's claim against the issuing bank was found to fall within the tribunal's subject-matter jurisdiction, as arising from credit card services provided by the respondent. The case involved tokenised (digital wallet) fraudulent transactions; the claim was dismissed on its facts (the tribunal held that disclosing card details/OTP to a phisher was not by itself gross negligence, but ignoring repeated bank alerts was). The pack's rules and RAG should load this decision as a versioned source. Judgment: https://www.elitigation.sg/gd/s/2026_SGSCT_11
- **Q2 — FIDReC interplay:** How should the pack handle a case already at, or decided by, FIDReC? Note: in JGX v JGZ the claimant went through FIDReC mediation first, did not accept the outcome, and then filed at the SCT — so the two routes can run one after the other. Still to decide: how the pack records the FIDReC history and whether a FIDReC adjudication that the user accepted changes the offer.
- **Q3 — Respondent:** Institution only, or also other parties (e.g. a merchant or payee)?
- **Q4 — Price point:** Where it sits against the S$18 bank pack and S$188 FIDReC pack.
- **Q5 — Entry points:** Offered below the free evaluation, after the bank's final reply, after FIDReC, or all of these?
- **Q6 — Memorandum of Consent:** Include a pre-filled consent template for S$20,000–S$30,000 claims?

### Acceptance criteria (draft)

- A user with a scam claim of S$20,000 or less can buy, upload documents, confirm facts and generate a complete SCT pack in PDF and .docx.
- The eligibility check correctly flags amount above S$20,000, missing consent for S$20,000–S$30,000, and events older than 2 years.
- Payments table supports up to 180 lines without failing.
- All official rules quoted in the pack carry source and version (consistent with the RAG versioning rule).

### Source references

- SCT eligibility and claim limit: https://www.judiciary.gov.sg/civil/cases-eligible-small-claim
- Filing a small claim: https://www.judiciary.gov.sg/civil/file-small-claim
- How to file and serve (fees): https://judiciary.gov.sg/civil/how-to-file-serve-small-claim
- JGX v JGZ [2026] SGSCT 11 (scam claim against card issuer heard at SCT): https://www.elitigation.sg/gd/s/2026_SGSCT_11
- SCT guide to small claims (PDF): https://www.judiciary.gov.sg/docs/default-source/civil-docs/sct_guide_to_small_claims.pdf
