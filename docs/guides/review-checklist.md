# Guides — review checklist: Elena's decisions

Review of 4 December 2026 by Elena Okhonko. The 16 passages from the checklist of 1 December, what she decided,
and what changed in the guide. Files are in `content/guides/`.

| # | Guide | Passage | Decision (Elena, 4 Dec) | Change made |
|---|---|---|---|---|
| 1 | 1 `bank-rejected-scam-claim-singapore` | Asking the bank for its records | Use the bank pack's record requests; say banks usually refuse, and that at FIDReC you can ask for the investigation report to cover them | New sections "Ask the bank for its technical records" (the eleven requests of `bank-pack-update.ts`, with wallet and token-bound device points) and "What a FIDReC case relies on" |
| 2 | 2 `how-to-file-fidrec-complaint-scam` | Rule 5(iv) and police reports | State the rule, then practice: police close early, little can be traced overseas, the case is counted in the national figures | Rewritten with Rule 5(iv), GuideBuoy's experience and SPF's 2025 figures (37,308 cases, about S$913.1 million) |
| 3 | 2 | E-wallets and payment apps | New rules likely soon | States FIDReC's 125 payment-provider claims (FY2025/26), MAS's proposal, and "once the change takes effect" |
| 4 | 3 `fidrec-time-limits-final-reply` | SRF clocks | Correct | Kept; added what the clocks look like in practice (police close early, banks reject, goodwill up to half, most get nothing) |
| 5 | 3 | Review restarting the clock | A new angle gets a new final reply, so the six months effectively restart; FIDReC is understanding | Rewritten, with Rule 13 (FIDReC decides which reply counts) |
| 6 | 4 `fidrec-fees-claim-limit-awards` | Refund of the S$50 fee | Filing is free; expect adjudication; ask for costs if you win | Added "Plan for the S$50" with GuideBuoy's experience and FIDReC's mediation figure. Refund answer kept to FIDReC's rules: partial fee refund at the adjudicator's discretion; each side bears its own costs (Annex 4, cl. 14.2) |
| 7 | 5 `fidrec-early-resolution-mediation` | Early Resolution figures | Quote the press; use newer figures if available | FY2025/26: 5,344 claims (FIDReC), 891 resolved early (The Straits Times, linked in the text) |
| 8 | 5 | Mediation and adjudication | Mediation is without prejudice and confidential | Rewritten; added FY2025/26 mediation outcomes (63% settled, 27% did not continue) beside GuideBuoy's experience |
| 9 | 6 `fidrec-adjudication-what-to-expect` | Documents or hearing | Documents only, hearing, or both; documents suit cases with full technical records | New section "Documents, a hearing, or both" |
| 10 | 7 `fidrec-portal-status-meanings` | Status names | Correct | No change |
| 11 | 8 `after-fidrec-accept-reject-next-steps` | Time to decide | Flexible with a reasonable reason | Rewritten |
| 12 | 9 `shared-responsibility-framework-is-my-scam-covered` | Bank's five duties | Correct | No change |
| 13 | 9 | Telco duties | Only the four mobile network operators | Names Singtel, StarHub, M1 and SIMBA (MAS–IMDA response, footnote 2) |
| 14 | 10 `unauthorised-card-mobile-wallet-transactions-who-pays` | ABS card code | Correct; say GuideBuoy checks it automatically | "How GuideBuoy AI can help" section |
| 15 | 10 | EUPG section 8 | Correct; add that banks treat the payments as authorised | Added the practice paragraph |
| 16 | 10 | Card network disputes | Approved against the card scheme statements | No change |

Also decided on 4 December:

- `abs.org.sg` and `elitigation.sg` are accepted as official sources.
- All ten guides are published together, in one batch.
- Every guide has a "How GuideBuoy AI can help" section.
- "Resources" in the menu becomes a dropdown, with Guides as one of its entries.
- The branch is merged after `feat/fidrec-update`. (Changed on 8 December: right after PR #121.)

Added on 4 December:

- Guide 11, `learnings-from-real-cases-stolen-digital-token`: Elena's scam.sg article. Changed from the scam.sg text to
  match the other guides: the claim that both cases ended with money returned is out (only one outcome is confirmed);
  the transfer count from a real case is out (`CLAUDE.md`: no real case data); fraud surveillance, mediation and
  adjudication are worded as in guides 9, 5 and 6; the record list links to guide 1.
- The Resources dropdown entry for the Resources page is "Help and hotlines" (was "Who to call first").

Added on 8 December:

- Guide 12, `scammed-in-singapore-what-to-do-first` (stage "Just happened"): the first hours after a scam, for the
  question assistants get most often. Facts come from guides 1, 9 and 11, MoneySense, ScamShield and the police's
  advisory on "fund recovery" scams. As Elena asked, the request for the bank's technical records is the last step
  (Step 8), after the money is stopped and everything is reported in writing to the bank and the police; it links to
  the list in guide 1.
- Guide 1 retitled "Bank rejected your scam dispute? What to prepare before FIDReC" (address unchanged). Added: a
  numbered checklist at the top; "What to gather", linking FIDReC's list of supporting documents (KA-01325); "Build
  your timeline", a five-part template with a fictional example line; a link to the fictional sample evaluation; the
  question "What documents does FIDReC ask for?"; that FIDReC takes a case only against a member institution.
- Every guide page now carries `FAQPage` data for its questions, richer `Article` data and heading anchors; `/guides`
  carries an `ItemList`.
- Release order changed: `feat/guides` goes right after PR #121, before `feat/fidrec-update`.
- **For Elena on staging:** read guide 12 in full and the new parts of guide 1 before production. Both carry
  `reviewed_on: 2026-12-08`.

Added on 9 December:

- Guide 13, `legal-action-after-fidrec-cost-effective` (stage FIDReC): Elena's advice on taking legal action after a
  FIDReC decision at the lowest cost. Facts checked against FIDReC (who its adjudicators are; appointment criteria),
  the Singapore Courts (SCT limits, fees, the two-year limit, abandoning the excess; eLitigation and the Service
  Bureau; the simplified process; costs follow the event), the Legal Aid Bureau, the LSRA directory and the
  Community Legal Clinics @ CDC.
- Kept to the sources where Elena's notes differ: FIDReC describes its adjudicators as usually a retired judge, an
  experienced lawyer or a skilled professional (it does not say they volunteer); people acting for themselves can file
  court documents through the Service Bureau, so the guide says a lawyer is very likely needed rather than required;
  the SCT's two-year limit runs from the event, usually the payment dates, not from FIDReC's decision.
- Elena's own points kept as GuideBuoy's experience or plans: S$800 to S$1,000 an hour for an experienced lawyer; the
  S$99 30-minute call with Elena, booked by email.
- **For Elena:** read guide 13 in full before it is released. It carries `reviewed_on: 2026-12-09`.
- Elena's review (9 Dec), applied: the evaluation no longer predicts a court outcome or tells the reader not to sue;
  the SCT is described, not recommended; a tribunal or court hears a fresh claim rather than overturning FIDReC; the
  section and answer no longer say "treat legal action as a last resort" (now "Before you take legal action"); the
  sentence on a list of verified lawyers is out until the list exists.
- Elena's second review (9 Dec), applied: the S$99 call is described by what it covers (timeline, documents, the
  published MAS guidelines and industry codes) and what it does not (whether to take legal action, how a tribunal or
  court might decide); the FIDReC pack is described as prepared for the FIDReC complaint, to bring to a lawyer or legal
  clinic; the sentence on SCT case preparation in 2027 is out until the legal reviewer answers; every statement of the
  SCT time limit reads "within 2 years of the date your claim arose", counting from the disputed payments if unsure.
- Open question for the legal reviewer: may GuideBuoy charge for a call that reviews a person's facts against published
  MAS rules, worded as in guide 13, and may it later offer paid preparation of tribunal documents.

Added on 9 December (branch `feat/resources-support`):

- Guide 12, Step 5, gains one line linking the new Resources page "Emotional support" (`/resources/support`).
