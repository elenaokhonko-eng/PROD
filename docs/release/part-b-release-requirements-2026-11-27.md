# Part B release (#121): findings, fixes and final requirements

Written 27 Nov 2026, 21:00 Singapore time, for Elena and the coding agent. Section 8 added at 22:15, section 9 at 23:45, section 10 at 01:00 on 28 Nov, section 11 later on 28 Nov. It consolidates the Part B register, CR-2 and the decisions of 25 to 27 Nov. Where this file and an older one differ, this file is the requirement.

No case data: IDs, counts and synthetic test names only.

## 1. Where the release stands

Updated 8 Dec, 18:40 SGT (10:40 UTC), by the agent. The 29 Nov table is replaced; sections 8 to 12 hold the history.

| Item | State |
|---|---|
| Release | **Complete, 8 Dec.** #121 merged into main as `b5a93f3` (tree `7a8cc74`, the same as `a6697a4`, which passed the gate series). Accepted by Elena |
| Production | Web and worker on `8e1fbf2`, the guides (live 15:56 and 15:54 UTC, 8 Dec); before that `b5a93f3`. Edge functions: the seven of step 6 from `b5a93f3`; backfill_embeddings_v1, ai_model_health_v1 and url_catalogue unchanged. Database: 46 migrations, newest `20261128120000` |
| Paid packs | On sale on production. Elena bought both packs with live payments; both were generated |
| Staging | Web and worker on `8e1fbf2`, main (live 16:19 and 16:17 UTC, 8 Dec). **Free for the FIDReC update lane** since gate run 48104629256 ended (17:13 UTC). Each staging deploy needs Elena's go |
| Gate on main | Run 48104629256 on `8e1fbf2`, started by hand 8 Dec 16:20 UTC (Elena's go) with staging web and worker on `8e1fbf2` (live 16:19 and 16:17 UTC). It replaces run 48098548908, which failed only because staging was on another commit, not because a test failed. **Passed** (ended 17:13 UTC): all seven jobs passed; authenticated lane 153 passed, 0 failed, 111 skipped by design. |
| Step 11 | Closed (Elena, 8 Dec): the only short document is on her own account and needs no repair |
| Next | Guides released 8 Dec (#157). Then L-37 (agent 2), then L-39; L-51 (test first) after the guides |

## 2. What is left before production

In order. Each step needs the one before it. Every deploy and every migration needs Elena's go in her own words.

1. **Elena's decisions still open** (most were given on 29 Nov, 12.21): who the Bank dispute pack speaks to (12.19); the method names for the tables (12.21); the further date pairs and the 11 rules texts (12.20).
2. **Build 1 (the agent).** Already built and not deployed: the second reading of a part and keeping what was read (12.9), the confirmed difference (12.11), the early limit and restart cap (12.13), the approved wording of 12.16, the ceiling and the items listed in 12.21. Still to build: the code reader in use (12.12), the method question asked once per statement (12.17 O-7), protected PDFs (13.2 C-1), the count that takes an IP address for an amount (C-5), tick all (C-9), and the limits of 12.30. The tick list is built (12.29). Proof before deploy: the 150-row file read ten times with the same result.
3. **Staging go for Build 1**, with the Edge functions and the two raised staging limits in the same restart. The agent checks the build in a browser before Elena tests.
4. **Elena re-tests Build 1:** Tests 2, 4 and 6 again; Test 5 again, because the reading changed; the amount difference with its tick box; the over-limit message at upload. A FIDReC pack is generated and read in full: none has been seen on this batch since `b6be3f3`.
5. **Build 2 (the agent).** Adding and editing payments; the output faults of 12.17 not yet built (12.21 lists them); the dates check and the rules text in "the Complainant" (12.19); 12.5 and 12.6. Then a staging go, a browser check, and Elena regenerates a free evaluation, a Bank dispute pack and a FIDReC pack and reads them against 12.17.
6. **The fix branch is merged into `release/part-b-fixes`** and staging runs that exact commit.
7. **Three gate runs in a row pass on that commit.** No test gets a retry. Open before the series: the cause of the test file that failed once and of the locked build file (12.9); the unexplained "Save answer" failure of scout run 46021403378; the gate fixtures that live in the staging database; KI-1, waived once.
8. **Elena's re-test on the shorter sheet.** Step D.8 by hand whatever the gate says.
9. **Elena merges #121 into main.** The separate draft PRs it replaces are closed unmerged.
10. **Counts before production (counts only):** documents whose stored text is far shorter than their page count suggests, and their cases (section 9); how often the summary version of the free evaluation was used in 30 days (section 7); cases whose two figures differ with no confirmation (12.11). The agent reads production's limit settings. Section 7 item 4 is answered.
11. **Elena approves both migrations for production.** They are applied before the production deploy.
12. **Production deploy:** web app, worker and the changed Edge functions. Earlier cases are processed again from their stored files so the code reader has their rows (12.12).
13. **The free evaluation test set is re-run,** because its checks changed.

Production is a separate decision by Elena. Nothing in this file is that decision.

## 3. Findings and fixes

Status values: **In batch** means the fix is in #121. **Update** means it goes with `feat/fidrec-update`. "Reported" means the agent states it and it has not been re-checked by hand.

### 3.1 First walk-through, 25 Nov (staging `0994bc5`)

| ID | Finding | Fix | Status |
|---|---|---|---|
| PB-1 | A bank named on a statement did not count as shown | The issuing bank of a statement or letter counts as shown | In batch |
| PB-2 | Confirming facts before the last document left the paid step silent, then refused the first press | A document read after confirming returns the person to their facts | In batch. Re-test step A.3 failed on 26 Nov and is not yet explained; check again |
| PB-3 | The screen did not name what was missing | Wording approved by Elena | In batch |
| PB-4 | The bank pack offer named only the SRF | Wording approved by Elena | In batch |
| PB-5 | Two packs on one page looked like one report shown twice | Each pack is labelled | In batch. Step A.8 not yet tested |
| PB-6 | "Consultation unavailable" under a line saying how to book | Button removed | In batch |
| PB-7 | The FIDReC duties did not say whose rule each point is | Verified sources replace the old source store | Update |
| PB-8 | A bank letter about a different payment counted as proof | Demote only when it names a different payment | Update |
| PB-10 | Dates in machine format | Dates read "3 Oct 2026" | In batch |
| PB-11 | System values in the text ("sg_card") | Written in words ("Card payment") | In batch |
| PB-12 | Citations printed twice | Printed once | In batch |
| PB-13 | Whose date the FIDReC deadline is counted from | The line names the letter and its evidence number, and "(six months after the final reply)" | In batch |
| PB-14 | FIDReC PDF layout | Cosmetic | Not scheduled |
| PB-16 | Paid pack buttons on the pricing page were outlined | Filled | In batch |
| PB-17 | The FIDReC route question could not show its answer or be changed | Replaced by the timeline questionnaire (section 4.3) | In batch |
| PB-18, PB-19 | The pricing button led to the story page; two question sets on one screen | Replaced by CR-2 (section 4.1). PR #118 is not used | In batch |
| PB-20 | The same file could be uploaded twice | Refused: "You have already added this file to your case." | In batch |
| PB-21 | A document matching no item was silent | Wording approved by Elena | In batch |
| PB-22 | A document marked by hand as the police report was not used by the facts | Read as that kind and named "a document identified by the complainant as a police report" | In batch. Finding R-8 remains |
| PB-23 | The FIDReC duties ignored the scam type | Note before the duties, wording chosen by Elena | In batch |
| PB-24 | The "Filing with FIDReC" section ignored a confirmed final reply | Deadline from the confirmed final reply; a clash between an answer and a letter is put to the person | In batch |
| PB-25 | An unsigned acknowledgement was filed as a letter from the bank | A bank letter must come from a bank | In batch |
| PB-26 | Three card payments became one | A total is not a payment | In batch |

### 3.2 Rules review, 25 Nov (wording against the source text)

| ID | Finding | Fix | Status |
|---|---|---|---|
| Row 6 | The SMS line said the bank assesses the mobile operator's part | "Your bank is your point of contact and passes the claim to the operator, which investigates its own duties. If you disagree with the operator's assessment, you can write to IMDA." | In batch |
| Rows 8, 11 | "Not covered by a liability framework" for payments made knowingly | "Under the EUPG, the account holder is liable for payments an account user knew of and consented to, up to the agreed limits (paragraph 5.3). You can complain to your bank in writing." | In batch |
| Row 8 | The FIDReC sentence had no source | "MAS's workflow for the SRF states that FIDReC's assessment includes obligations outside the SRF, for example under statute, common law or the EUPG." | In batch |
| Row 18 | The SMS line did not say which operators | "The SRF applies to four mobile network operators only: Singtel, M1, StarHub and SIMBA. It does not apply to other mobile providers." | In batch |
| Row 19 | The court route was not mentioned | "MAS and IMDA's Response to Consultation also states that scam victims can pursue civil claims against the relevant entities through the courts (paragraph 6.11(d))." | In batch |
| Row 20 | The card line's last sentence was not from the ABS code | MAS's written reply of 7 January 2025 on 3DS, quoted, with what 3DS is | In batch |
| Row 21 | The pack did not know FIDReC's earlier route | Rule 13(1)(i) is part of the questionnaire's logic (section 4.3) | In batch |
| Row 22 | Nothing was said to a person whose final reply is over six months old | Two-dates sentence and the Rule 13(2) passage (section 5) | In batch |
| Row 27 | FIDReC Rule 5(iv), police investigation, was not mentioned | "Police investigation" section, CR-1 | Update (merged there as #123) |

### 3.3 Gate runs, 25 to 27 Nov

| ID | Finding | Fix | Status |
|---|---|---|---|
| G-1 | Route question: the form could show before the saved answer loaded, and a redraw lost the choice | Wait for the saved answer; keep the choice | In batch |
| G-2 | Route question: a finishing save closed an answer the person had started changing | "Change my answer" is disabled while saving; a save resets only what it submitted | In batch, then replaced by the questionnaire |
| G-3 | A paid FIDReC pack was delivered in a reduced form after two failed AI attempts | Never delivered or saved in reduced form (section 4.5) | In batch |
| G-4 | A changed route answer left the earlier answer's dates in the facts | A changed answer clears what the earlier one filled in | In batch |
| KI-1 | Story hand-over failed once on the mobile Safari profile (run 45691510299) | Not reproduced. Waived once by Elena after 4 of 4 clean tries on an iPhone. No retry added | Open, watched |

### 3.4 Re-test, 26 Nov (staging `9b8a813`): 37 passed, 5 failed, 1 skipped

| ID | Finding | Fix | Status |
|---|---|---|---|
| R-1 | S$188 paid, then the pack was refused, with no way to edit the facts | One shared check for the questionnaire and the generator; a final reply read from a letter counts | In batch |
| R-2 | "Generate my free evaluation" opened a hanging Stripe page | CR-2 removes the carried pack choice; a test checks the button never opens Stripe | In batch. Not reproduced by hand |
| R-3 | Pack buttons and "create your case" led a signed-in person to the public home page, in a loop for a new account | CR-2 (section 4.1) | In batch. Gate checks twelve buttons; step D.8 to be checked by hand |
| R-4 | The Rule 13(1)(i) and 13(2) text never appeared | They show whether paid stages are on or off | In batch |
| R-5 | The evaluation told a person to go to FIDReC after the six months had passed | That clause is dropped when the window has closed | In batch |
| R-6 | A date showed as "2026-12-12" | "12 Dec 2026" | In batch |
| R-7 | "They offered all of it back" as an answer option | Removed from the question; a letter saying so is still read | In batch |
| R-8 | The FIDReC pack used the police report as evidence and also listed it as missing | Not fixed | Update |
| R-9 | The bank pack said "I have not yet sent a written complaint" | The AI rewrites; no sentence is removed | In batch |
| R-10 | Two FIDReC pack sources are not in the verified documents; the "Sources" line omits the ABS code, the MAS reply and the Response to Consultation | Verified sources | Update |
| R-11 | A final reply showed "no supporting document" although a bank letter was uploaded | Not investigated | Open |
| R-12 | No progress line during a 20 to 30 second upload; the "You chose…" note not seen | The note is removed by CR-2. The progress line sits above the fold | Open, low |

### 3.5 Inventory under "a pack is never reduced", 27 Nov

Twenty-one places where an output dropped, shortened or swapped content. The agent reports all are built in `3083f1a`. The ones a customer would notice most:

| Item | Before | Now |
|---|---|---|
| 1 | Bank pack fell back to one line and a list of facts | Not delivered; the person can try again |
| 9 | Free evaluation fell back to a "summary version" | Not delivered. See section 7, question 2 |
| 12 | Only the first 5 payments shown on screen; document reading stopped at 15,000 characters | All payments shown; reading raised to 100,000 characters. See section 7, question 1 |
| 16 | FIDReC pack delivered without its duties when the rule lookup failed | Not delivered if the lookup fails; says so if no clause applies |
| 17, 18, 14 | Empty sections disappeared | Each section stays, with a plain sentence |
| 19 | An unreadable document was left out of the evidence index | Listed as a document that could not be read |

## 4. Final requirements

### 4.1 One flow inside "My cases" (CR-2)

After sign-in, everything happens inside the "My cases" dashboard. The public home page is for visitors who are not signed in.

**Free evaluation first.**
1. The visitor tells the story on the public home page and signs up.
2. Free evaluation: story, questions, documents, results, report.
3. Under the report: the Bank dispute pack, then the FIDReC pack.
4. Choosing a pack goes straight to Stripe. After payment the person returns to that case.

**Pack first.**
1. A pack card on the home page or a button on the pricing page. Both lead the same way.
2. Sign up.
3. Straight to Stripe, for both packs. The FIDReC pack shows one statement and the buy button first (section 5.1).
4. After payment: "My cases".
5. "Add a new case" opens the in-dashboard story page. For a FIDReC pack, the timeline questionnaire comes first.
6. "Submit the story" leads to the documents for the pack bought.

**Screens.**
- "My cases" always shows "Add a new case".
- The in-dashboard story page is the story box only (type or speak), inside the dashboard frame, with the button "Submit the story".
- A signed-in person is never sent to the public home page by a pack button, a "create your case" link or a return from Stripe.
- The FIDReC pack's report page offers no Bank dispute pack. The packs stay independent. A person who bought both sees both.

### 4.2 Pack buttons for a signed-in person

A person is never charged on an empty case when they already have a real one.

| The person has | A pack button leads to |
|---|---|
| No case with a story | The pack-first flow |
| Exactly one case with a story | That case, with the offer shown. Nothing is charged until they press it |
| Several cases with a story | "My cases", to choose a case or add one. Both lead to payment first (section 10.1) |
| One case that already has a FIDReC report, and they press the bank pack | "My cases", to add a new case |

A story told on the public home page fills a waiting empty case first. Backing out of Stripe reuses the same empty case.

### 4.3 The FIDReC pack is sold upfront

Purchase and generation are blocked as little as FIDReC's own rules allow. The worst case for a buyer is that the pack waits.

- No question before payment. One statement is shown (section 5.1).
- After payment the timeline questionnaire is the first step of the FIDReC case.
- The questionnaire, the "can generate" decision and the generator use one shared check.
- No screen offers a refund. The Terms apply to a customer who asks.
- A FIDReC buyer who has not complained to the bank yet pays S$18 for the Bank dispute pack.
- Nothing says or implies that a new letter from the bank restarts the six months.

**Questionnaire, titled "Your timeline with your bank".**

| Question | Answers |
|---|---|
| Have you complained to your bank in writing? | Yes / Not yet |
| Date of your written complaint | a date |
| Has your bank answered your complaint? | Yes, it gave its answer / It said it is still looking into it / No, not yet |
| Does the reply say it is your bank's final reply? | Yes / No |
| Date of the final reply, or date of the bank's answer | a date |

**What each situation leads to.**

| Situation | Rule | Result |
|---|---|---|
| The bank gave its answer and the matter is not resolved | 13(1)(i) | Generate |
| Four weeks have passed since the written complaint | 13(1)(i), 4(1)(v) | Generate |
| Complained; no answer, or "still looking into it"; under four weeks | 13(1)(i) | The pack waits and shows the date (section 5.2) |
| Not complained to the bank in writing | 4(2) | The pack waits; the Bank dispute pack is offered at S$18 (section 5.3) |
| A final reply more than six months old | 13(1)(ii), 5(vi), 13(2) | Generate. The pack states both dates and the rules (section 5.4) |

### 4.4 Paying before a case exists

An empty case is created before Stripe. The purchase attaches to it and "Add a new case" fills it. Only the server can create or mark such a case. Migrations `20261127120000_pack_first_cases` and `20261128120000_fidrec_sold_upfront`, both approved for staging only.

After Stripe, "My cases" shows "Confirming your payment" until the purchase is recorded.

### 4.5 A pack is never reduced

1. Every section of the confirmed schema is always present in the free evaluation, the Bank dispute pack and the FIDReC pack.
2. A conflict, a doubtful document or a detail a safety check will not print is described in neutral words, never dropped. The model is "a document identified by the complainant as a police report".
3. Safety checks stay. A blocked reference is described by its source. One with no source is rewritten by the AI.
4. No sentence is removed from what the AI wrote. The AI is asked to rewrite.
5. A pack that cannot be completed is not delivered and not saved. The person is told and can try again.
6. Every new sentence a customer reads needs Elena's approval before it merges.

### 4.6 Gate rules (unchanged)

- Three gate runs in a row pass on one commit before Elena's re-test.
- No test gets a retry.
- A dropped connection restarts the count once. Any other failure stops the series until the cause is known.
- Staging is on the exact commit the gate tests.
- Every deploy and every migration needs Elena's go in her own words. Production needs a separate one.

### 4.7 Gate for a content-only release (Elena, 8 Dec, 18:37)

Elena: "considering we r not changing much - 1 fun run without errors is enough."

- A release that changes only public page content (guide pages, public page wording) and no case, facts, payment or pack logic needs **one full gate run with no real failure**, on the exact commit, with staging on that commit, plus Elena's read of the new content on staging.
- A run whose only failure is one of the kinds 12.65 lets count (the 0 px window; a lost connection with the server's work complete) still needs its interrupted test to pass in another run, so in that case a second run is made.
- Everything else in 4.6 stands: no test gets a retry; every deploy needs Elena's go; production is a separate decision.
- The three-run rule of 4.6 still applies to any release that touches case, facts, payment or pack logic.
- First use: the guides (`feat/guides`), then L-37.

### 4.8 The guides release: Elena's decisions (8 Dec, 18:55)

Elena: "i dont want agent 1 to interfere with the packs at all this round. just implement guides and dont touch anything else." and "one run and me checking staging as second run is enough."

- **Scope.** The session releasing the guides changes nothing in the packs in this round. The guides release holds `feat/guides` only.
- **Gate.** One full gate run on the exact commit with staging on that commit, plus Elena's own check of staging (4.7). Her check includes the header menu on a phone and on a desktop, because the menu changes on every public page.
- **Adjudication fee.** Every guide that gives FIDReC's adjudication fee says "S$50 plus GST". Guide 1 said "a S$50 fee" and is changed to match.
- **Two statements about GuideBuoy's cases in guide 12**, confirmed true by Elena: the police investigation "was usually closed within weeks", and banks "have usually declined to release these records".
- **"Reviewed by Elena Okhonko"** on guide 12 becomes true with her read on staging, which comes before production.
- **Guide 1, "fact by fact".** The sentence that the FIDReC pack sets the bank's records and the evidence "against each framework, fact by fact" stays as written. Elena: "keep it anyway it will be true 100% in a few days anyway."
- **The empty duties section.** The printing fix (the approved "No duty could be set out" sentence also prints when the note is there) is not made by the guides' session. It goes with the FIDReC update. Gate named by Elena for that fix: one run plus a hand check of an empty pack on staging. Where it ships inside the update, the update's own three-run gate covers it.
- **Found on staging, counts only (agent, 8 Dec):** 18 of 73 FIDReC packs have no duties. Account transfers only: 2 of 53. Account and card together: 7 of 9. Payments of kind "other": 8 of 9. No confirmed payments: 1. Six of the 18 are SRF cases that should have had duties. The update must show that it sets out duties for these kinds of case.
- **"Points for the Complainant" with no point (approved by Elena, 8 Dec, 21:56):** "No point for the Complainant could be set out from the documents." Elena: "yes this is ok sentence to use". It prints under the heading when there is no point, on screen and in the PDF, so the heading no longer disappears (4.5). It is built on `fix/fidrec-pack-none-lines` (`d9e1d3e0`, `d9f8b243`), parked by the guides' session; the update lane takes that branch over. The code there was marked "Approved 8 Dec 2026" before Elena's approval was given; the approval is this entry.

- **Gate run on `df12d90` (4.7), 8 Dec.** The pull request's runs skip the staging lanes (they run only for `release/*` and main), so `release/guides-2026-12-08` was pushed at `df12d90` with no change and run 48076455242 started by hand at 14:00 UTC, with staging web and worker on `df12d90` (live 14:00 UTC). The run confirmed staging's commit. Six of seven jobs passed. The authenticated lane: 152 passed, 1 failed, 111 skipped. **A real failure**, not the 0 px kind: `paid-pack-journeys.spec.ts:90`, "the Bank dispute pack bought first, without the free evaluation" (chromium-1440). On the confirm screen the first "To check" card's "Save answer" button stayed disabled for 30 s; it read "Save answer", not "Saving…", so no save of that card was in progress. No rerun. Production carries the same code (`b5a93f3`; nothing in the tests, facts code, case screens or case API differs from `df12d90`). Recorded as L-51. The recording and network log are in the encrypted artifact, not yet opened.
- **Elena's check of staging (8 Dec):** passed; "all guides are perfect". Production for the guides waits for her decision after she tries the same step by hand on staging.
- **Exception to 4.7 (Elena, 8 Dec).** Elena: "I accept the failure of run 48076455242 as a fault in the test, not in the guides, as an exception to 4.7." Her grounds: on staging (`df12d90`) she answered two cards in a row on the confirm screen and it worked; she also ran a free evaluation through ticking, correcting a fact and generating the pack, and the pack was generated. The exception covers this run and the guides only; L-51 stays (failing test first).
- **Released 8 Dec.** Step 0 confirmed by Elena (both Stripe price settings on production start with `price_`; the API cannot read them). #157 merged into main as `8e1fbf2` (merge of `b5a93f3` and `df12d90`; the same files as `df12d90`). Production worker live on `8e1fbf2` at 15:54 UTC, web at 15:56 UTC. Live checks (15:56 to 15:57 UTC): health 200; home and /pricing 200 with the Guides link in the header; /guides 200 with 12 guides; all 12 guide pages and their 12 markdown copies 200; guide 1 says "S$50 plus GST"; `llms.txt` and `sitemap.xml` 200, not cached (`DYNAMIC`), 12 guides each; `robots.txt` unchanged, the cached copy matches the origin, so no purge. IndexNow: 23 pages (every public page, since the header changed), HTTP 200. `release/guides-2026-12-08` deleted.
- **Gate on main after the release (8 Dec).** Merging #157 started run 48098548908 on `8e1fbf2`. It failed only at the release identity check ("Deployed preview commit SHA does not match HARBOR_RELEASE_SHA": staging was on `df12d90`, the same files under another commit); install, build and contracts, database, public UI and synthetic passed, and the authenticated lane did not run. **It was replaced because staging was on a different commit, not because a test failed.** With Elena's go, staging web and worker were deployed to `8e1fbf2` (live 16:19 and 16:17 UTC) and run 48104629256 was started by hand on main. **It passed** (16:20 to 17:13 UTC): all seven jobs; the authenticated lane 153 passed, 0 failed, 111 skipped by design, no retries.

## 5. Approved wording

Approved by Elena on the dates shown. Use exactly as written.

**5.1 Before Stripe, FIDReC pack (27 Nov).**
"FIDReC takes a complaint after you have complained to your bank, and the bank has answered or four weeks have passed. If that is not yet your situation, your pack waits for you until it is."

**5.2 Complained, no answer yet, under four weeks (27 Nov).**
"FIDReC takes a complaint once your bank has answered and the matter is not resolved, or four weeks after your written complaint (Rule 13(1)(i)). Your written complaint is dated [date], so the four weeks end on [date]. You can wait for your bank's reply, or write to your bank now and ask for its answer. Your pack is ready to generate as soon as either happens."

**5.3 Not complained to the bank yet (27 Nov).**
"FIDReC sends back a dispute that was not first raised with the bank (Rule 4(2)). The Bank dispute pack prepares that written complaint from your facts. Send it to your bank, then come back here when your bank replies, or when its reply does not resolve the matter. Your FIDReC pack waits for you."

**5.4 A final reply more than six months old (26 and 27 Nov).**
"The final reply you told us about is dated [date]. Six months from that date ended on [date] (Rule 13(1)(ii); Rule 5(vi))."
Where a bank letter shows the date, the first sentence is: "The institution's letter dated [date] says it is its final reply (E#)."
Then, once: "FIDReC's Terms of Reference say a final reply is a letter that expressly states it is the institution's final reply, tells you that you can contact FIDReC within six months, and gives FIDReC's contact details (Rule 13(2)). If the reply you received did not state these, you can ask your bank in writing to confirm whether it was its final reply. Whether a document is a final reply is decided by FIDReC."

**5.5 Asking the bank again (27 Nov).**
"You can ask your bank to confirm in writing: (a) whether its reply was its final reply; (b) whether you can take the dispute to FIDReC, and by when; (c) what it offers: nothing, part of the amount, or all of it. Whether a later letter starts a new six-month period is decided by FIDReC (Rule 13(2)). When you have the bank's letter, add it to your case."

**5.6 FIDReC pack, deadline (25 Nov).**
"The institution's letter dated [date] says it is its final reply (E#). Counted from that date, FIDReC must receive the complaint by [date] (six months after the final reply)."
From the person's own answers: "You told us the final reply is dated [date]. Counted from that date, FIDReC must receive the complaint by [date] (six months after the final reply)."

**5.7 FIDReC pack, answered but not final (27 Nov).**
"The institution has answered the complaint and the matter is not resolved (Rule 13(1)(i))."

**5.8 FIDReC pack, before the duties (25 Nov).**
"This payment is likely not covered by the SRF (see 'How the rules may apply'). The duties below are listed because FIDReC can consider how the institution handled the case."

**5.9 Failure messages (27 Nov). No refund sentence.**
- FIDReC pack: "We couldn't complete your FIDReC pack this time. You can try again now. If it still doesn't work, email info@guidebuoyai.sg."
- Bank dispute pack: the same, naming the Bank dispute pack.
- Free evaluation: "We couldn't complete your free evaluation this time. You can try again now. If it still doesn't work, email info@guidebuoyai.sg."

**5.10 "My cases" messages (27 Nov).**
- "Payment received for your [Bank dispute pack / FIDReC pack]. Add a new case to tell your story."
- "Payment cancelled. You have not been charged."
- "Choose the case your [pack name] is for, or add a new case."
- Empty state: "Start with your story. GuideBuoy does not send anything to your bank or any other organisation."
- No saved draft: "We couldn't find a story saved in this browser tab, so no case was started. Add a new case to write your story."

**5.11 A reference a safety check will not print (27 Nov).**
- FIDReC pack, from a document: "the reference shown in [the institution's letter / the bank statement / the card statement / the police report / the scam message / an uploaded document] (E#)"
- FIDReC pack, from the story only: "a reference given in the complainant's account, with no supporting document"
- Bank pack, from a document: "the reference shown in [my bank's letter or email / my bank statement / my card statement / my police report / the scam message / my uploaded document]"
- Bank pack, from the story only: "a reference I gave in my account, with no supporting document"

**5.12 Other sentences approved on 27 Nov.**
- "No duty could be set out from the matched rule clauses and the documents."
- "No point for the Complainant could be set out from the documents." (8 Dec, 21:56; see 4.8)
- "This document was not read when this pack was written."
- "We couldn't read this file, so it is not part of your case. Please upload it again, or upload a different document."
- "My bank replied."
- Duplicate file: "You have already added this file to your case."

The rule wording of section 3.2 is also approved and is not repeated here.

## 6. Not in this release

With `feat/fidrec-update`:
- the "Police investigation" section (CR-1), with its optional police outcome document;
- verified sources in the FIDReC pack, and a complete "Sources" line (R-10, PB-7);
- the police report contradiction (R-8) and PB-8;
- the new citations added to the clause-key lists, after main is merged in;
- the standards confirmations (#115): 15 of 20 regulator documents are ready to verify; five wait for the rule wording of section 3.2 to reach that branch;
- raising the amount of each document read when the FIDReC pack is written.

Not scheduled: PB-14, R-11, R-12, an email alert to Elena when a paid pack fails, and the gate workflow follow-ups (a Windows fault skipping the staging jobs, stale version labels, cookie lines in test logs).

## 7. Open questions before production

1. **Long documents.** Answered in part on 27 Nov: the test showed documents of 5 pages or more lose almost all their text (section 9.1). The fix is section 9.2. Still open: where reading runs and its time limit, and the count of affected production documents.
2. **The free evaluation now fails outright** where it used to give a summary version, including when the daily spending cap is reached. How often was the summary version used in the last 30 days, on staging and production? Counts only.
3. **The upload box sentence** about how much of each document is read. Answered by Elena on 27 Nov: it comes out. Every document is read in full (section 8.1).
4. **The rejected reference** in gate run 45867707804. The staging log query will show whether it was a notice name from the rule text or a number the AI made up. That part of the check is not to be changed until the log says.

## 8. Three changes decided by Elena on 27 Nov, 21:05 (to build before the next gate series)

These change the build on staging (`b6be3f3`), so they make a new commit and the three gate runs start again after them.

### 8.1 Every document is read in full

**Rule.** Every document a person uploads is read in full, at every step that uses it. The product never reads only part of a document, and never tells a customer that it did.

**Remove:**
- the upload box sentence about how much of each document is read when a FIDReC pack is written;
- the sentence "Only part of this document was read when this pack was written." (inventory item 20), because the situation it describes must no longer occur.

**Consequence for the agent to report before building.** Today the step that writes the FIDReC pack reads about 4,000 characters of each document and 24,000 in total. Under this rule it must read all of each document, or be written from what was already read document by document. Report, with measurements on synthetic documents and counts only:
1. how many documents of 15 pages that step can read in full in one pack today;
2. how long it takes and what it costs per pack at that number;
3. where each reading step runs and its time limit (a staging function was cut off at about 150 seconds on 25 Nov).

A limit in 8.2 may not be higher than the number that can be read in full.

### 8.2 Limits on uploads

Limits are enforced at upload, before anything is stored or read. The same limits are checked on the server.

| | Documents | Pages per document |
|---|---|---|
| Free evaluation | 10 | 15 |
| Bank dispute pack | 10 (see 11.1) | 15 |
| FIDReC pack | 10 (see 11.1). Target 50 with a later update | 15 |

- The existing limits of 15 MB per file and the file types (PDF, PNG, JPEG) stay.
- The page limit replaces today's 30 pages.
- An image counts as one page.
- A document already in a case when the limit changes is kept. The limit applies to new uploads.
- Decided on 28 Nov: 10 documents for all three (section 11.1).

### 8.3 Failure messages name the fault

**Rule.** When something fails, the person is told what failed, in plain words, and what to do next. A technical fault asks them to try again now. The daily cap asks them to come back tomorrow. No message mentions cost or spending.

**Wording proposed by the reviewer on 27 Nov. Not yet approved by Elena. Do not merge until she approves.**

| Situation | Proposed wording |
|---|---|
| A file over the page limit, at upload | "This file has more than 15 pages. Please upload only the pages that matter, as a separate file." |
| Too many files | "You can add up to [number] documents for this [evaluation / pack]." |
| Reading did not finish in time | "Reading your documents took too long and did not finish. Please try again now." |
| The AI service failed or its checks failed twice | The approved failure message for that output (section 5.9) |
| The daily cap is reached (free evaluation) | "We've reached today's limit for free evaluations. Your answers are saved. Please come back tomorrow." |

Elena's own phrasing for the cap was "due to increased demand". The reviewer left it out because the cap can be reached on a quiet day, when that would be untrue. Elena decides.

- The daily cap message replaces the generic failure message in that case only. The person's answers and documents are kept.
- The log records which fault it was (too long, timed out, service failed, cap), with no case content, so the count in section 7, question 2 can be answered.

### 8.4 Tests

- Upload: a file of 16 pages is refused with the message; a file of 15 is accepted; the document count limit is enforced for each of the three outputs, on the screen and on the server.
- No output contains a sentence saying a document was read in part.
- Each failure in 8.3 shows its own message, and the cap case keeps the person's answers.
- A document at the page limit is read in full by every step that uses it, shown by a fact taken from its last page.

## 9. Reading documents in parts, payments shown as a table, and 150 payments (27 Nov, 23:45)

Found by Elena's upload test on staging `b6be3f3` with five synthetic statements, and by the agent's measurements. Build together with section 8, then one gate series.

### 9.1 The fault: long documents lose almost all their text and still say "ready"

| Synthetic file | Text kept | Expected, about | Result |
|---|---|---|---|
| 1 page | 2,468 characters | 2,600 | Complete |
| 3 pages | 7,300 | 7,600 | Complete |
| 5 pages | 213 | 12,700 | Under 2% kept |
| 10 pages | 272 | 25,400 | About 1% kept |
| 15 pages | 272 | 38,000 | Under 1% kept |

The AI abbreviated the text ("...") and the reading finished normally, so nothing flagged it. Later steps work only from the stored text. The agent reports that production runs the same instructions and the same answer cap, so real documents of 5 pages or more are probably affected there today. Not yet tested on production.

### 9.2 Requirement: every document is read in parts and joined

1. Each file is read in parts of up to 3 pages. Each part asks only for the text. The parts are joined in page order.
2. A part that comes back abbreviated, shortened or empty is a failed reading. The document is not marked ready. The person sees: "We couldn't read this file, so it is not part of your case. Please upload it again, or upload a different document." (approved 27 Nov).
3. A document is "ready" only when every page has been read. The stored record shows the number of pages read and the number in the file, and they must match.
4. Facts are read in parts too, so a long list of payments cannot make the "Confirm your facts" step fail.
5. The page limit per file in section 8.2 is the largest size that passes Elena's five-file test after this fix, and not above 15.
6. The time limit of the place where reading runs is stated, and reading in parts stays inside it.

**Before production, counts only:** the number of production documents whose stored text is far shorter than their page count suggests, and the number of cases they belong to. Elena decides what to do about those cases.

### 9.3 Requirement: up to 150 payments

A case with up to 150 payments goes through every step without failing: reading, confirming the facts, the free evaluation, the Bank dispute pack and the FIDReC pack. Every payment appears once in the payments table, with nothing dropped or merged, and the total equals the sum of the rows.

Above 150 payments the person is told plainly and nothing is cut silently. Wording for Elena's approval: "This case has more than 150 payments. Please email info@guidebuoyai.sg so we can help you with it."

### 9.4 Requirement: payments are shown as a table, never as a sentence

**In the Bank dispute pack and the FIDReC pack.** Payments appear once, as a table with the columns Date, Amount, Paid to and Method, on screen and in the PDF, followed by the total. The table continues across pages in the PDF with its header repeated.

**In the free evaluation** (summary, evidence checklist, facts confirmed) and on the "Confirm your facts" screen, payments are given as a count, a total and a date range. The full list is not printed in running text anywhere. Where the person needs to check individual payments, such as on the confirm screen, they are shown as a table.

**Where a document and the confirmed facts differ**, the difference is stated in numbers and the table marks the rows. The list is never repeated in a sentence. This replaces the form of inventory item 6 for payments.

**One output never contradicts itself about the total.** If a total is shown anywhere in an output, no sentence in that output says the total is not stated.

**Example wording, for Elena's approval. Not to merge until she approves.**

| Where | Example |
|---|---|
| Evidence checklist, payments shown by a document | "The payments you dispute: 120 payments, S$5,700 in total, 1 to 28 Oct 2026. Shown by your bank statement (uploaded)." |
| Facts confirmed | "The payments you dispute: 120 payments, S$5,700 in total, 1 to 28 Oct 2026." |
| A document shows fewer than were confirmed | "You confirmed 120 payments. Your bank statement (uploaded) shows 50 of them." |
| A document shows payments that were not confirmed | "Your bank statement (uploaded) shows 8 payments that are not in your confirmed facts." |
| FIDReC pack, the same two cases | "The complainant states 120 payments. The bank statement (E1) shows 50 of them." and "The bank statement (E1) shows 8 payments that are not in the confirmed facts." |
| Summary, when no total is confirmed | "The total amount lost is not confirmed." (approved 27 Nov, inventory item 14) |
| Table column for a marked row | "Not shown in a document" |

### 9.5 Tests

- Elena's five synthetic files (1, 3, 5, 10 and 15 pages) each keep their full text, checked by character count against the source and by a fact taken from the last page.
- A part forced to come back abbreviated makes the reading fail with the approved message.
- A synthetic statement with 150 payments: the count is 150 after reading, after confirming, and in each of the three outputs; the total equals the sum.
- No output contains a list of payments in running text. A test checks that a case with 20 payments prints them only in a table.
- An output that shows a total does not also say the total is not stated.

### 9.6 Also seen in the same evaluation, to check

- The scam type read "Phishing by SMS or messaging app" while the first contact read "Email". Confirm whether that came from the test answers or is a fault.

## 10. From Elena's test of staging `26ba685` (28 Nov, 01:00)

### 10.1 A pack button always leads to payment, then to that pack's path

**Found.** Signed in to an account with several cases, Elena pressed the FIDReC pack. She was sent to "My cases" (correct), added a new case, was never asked to pay, and ended with a free evaluation. Section 4.2 said "My cases, no payment, to choose a case or add one" and did not say what happens next. That was a gap in the requirement.

**Requirement, decided by Elena.** A person who reaches "My cases" from a pack button has two options, and both lead to payment first:

| The person chooses | Then |
|---|---|
| An existing case | The payment step for that pack on that case, then Stripe. After payment they return to that case, on that pack's path |
| "Add a new case" | An empty case is opened for the pack, then the payment step and Stripe. After payment they continue on that pack's path in the new case |

- The FIDReC pack's path starts with the timeline questionnaire ("Your timeline with your bank"), then the story if the case has none, then the documents.
- The Bank dispute pack's path starts with the story if the case has none, then the documents.
- The FIDReC payment step shows the approved statement (section 5.1) before Stripe.
- The pack chosen is carried in the address of "My cases" and of the step that follows, not in the browser's memory. Leaving "My cases" any other way drops it.
- If the chosen case already has that pack, the person goes to that case and is not asked to pay again.
- A case never reaches a free evaluation as the result of pressing a pack button without the person having been offered the payment step.

This replaces the "several cases" row of section 4.2. The "exactly one case" row stays: that case opens with the offer shown.

**Tests.** Signed in with several cases, for each pack: choosing an existing case reaches Stripe and returns to that case on the pack's path; "Add a new case" reaches Stripe and continues on the pack's path; in neither does the person reach a free evaluation without passing the payment step.

### 10.2 The bank field filled with scraps of the story

**Found.** In a free evaluation from a case whose story was the example text, "Banks or payment providers involved" printed fragments of the story, split at commas, in place of a bank's name.

**Requirement.** A fact that names a bank or payment provider holds names only. Text that is not a name is not stored there; the fact is then "not stated". A test covers a story that names no bank and a story that contains the example text.

### 10.3 "Shown by your bank statement" when several documents were uploaded

**Found.** One line said all 354 payments were "shown by your bank statement (uploaded)". The next said the statement shows 155.

**Requirement.** The first line names only what the documents together show, and the count it gives is the count the documents show. Where more than one document is involved it says "your bank statements (uploaded)". The two lines never give different counts for the same documents.

### 10.4 The date printed on an output

**Found.** A free evaluation generated after midnight in Singapore on 28 Nov printed "Generated: 27 Nov 2026".

**Requirement.** Every date the product prints or counts from uses Singapore time: the "Generated" date on all three outputs, FIDReC deadlines, the four-week date, and "today" in every check. A test generates an output just after midnight Singapore time.

### 10.5 A case above the payment limit

**Found.** The same case had 354 payments. Nothing said it was above 150. The approved message (section 9.3) is not built yet. Build it with this batch.

## 11. Elena's decisions of 28 Nov, after the overnight build

### 11.1 Upload limits: decided and closed

- 10 documents, 15 pages each, for the free evaluation, the Bank dispute pack and the FIDReC pack. This replaces the 15 for the packs in section 8.2.
- This change request is closed.
- With a later update: work out how to raise the number for the Bank dispute pack and the FIDReC pack. The target is 50. The FIDReC pack is expected to be the densest.
- Of section 8.1, only the number that fits by size has been reported. Time per pack is to be measured on staging (11.6). Elena will test costs further on production.

### 11.2 Wording variants: approved

The singular and plural forms of the section 9.4 sentences, the forms naming card statements, police reports, bank letters or documents, and the mark in the "Not shown in a document" column are approved. Every number in them is counted from the person's own confirmed payments and documents. No number is fixed in the text.

### 11.3 Choosing a case from "My cases" (adds to 10.1)

- A case with the Bank dispute pack can be chosen to add the FIDReC pack. The person is asked to pay for the FIDReC pack.
- A case with the FIDReC pack is not asked to pay.
- A case with only the free evaluation has no pack.

### 11.4 The same key questions in every path

A Bank dispute pack or FIDReC pack can be bought without a free evaluation. Where there is no free evaluation on the case, the pack asks the free evaluation's questions before the facts. Where there is one, they are not asked again.

### 11.5 Reading payments and the size of a FIDReC pack (reviewer's instructions, pasted by Elena)

1. Elena runs the two queries for the affected staging case. Until then the fact-reading code is not changed.
2. Whatever the cause, each part must carry the document's heading lines and say which part it is and what kind of document. **Not built.**
3. The "fewer than a quarter" guard is replaced: payments read are compared with the payment lines in the file's own text, both numbers show on the confirm screen, and a difference stops. **Not built.** The sentence on the confirm screen needs Elena's approval.
4. One real FIDReC pack is measured at about 90,000 characters and one at about 400,000: seconds, and whether it finishes inside the time limit. The release limit is whatever passes. **Not measured:** it needs a staging deploy.
5. A proposal for writing the pack from per-document notes, for the update branch: `proposal-pack-from-document-notes.md`.

Open point on item 3, raised by the agent: a line with a date and an amount is not always a payment (balances, deposits, fees), and a scanned file has no text of its own. An exact match would stop ordinary statements. What counts as a payment line has to be agreed before it is built.

### 11.6 To check on staging

- Time each step: reading each document, reading the facts, the free evaluation, each pack.
- A fact taken from the last page of a 15-page file reaches the confirm screen, the free evaluation, the Bank dispute pack and the FIDReC pack (section 8.4).

### 11.7 "Which of these are involved?"

Elena asked for this gap to be fixed before staging.

- **Mobile operator: built (1896875).** The choice reads "the scam SMS came through it", so it records that the scam came by SMS. A different answer elsewhere shows on the confirm screen as a conflict.
- **E-wallet: not built, waiting for Elena.** "Involved" does not say that money was taken from the e-wallet, and the rules and packs need that. Proposed wording for the choice, which she has not approved: "An e-wallet or payment app (money was taken from it)".
- The bank and "something else" choices state no fact on their own.

### 11.8 Decisions on the build report (28 Nov)

- The three text changes (renumbered bank questions after the FIDReC timeline; no "free triage" sentence for a paid buyer; "15 pages each") are approved.
- The payment-loss guard stays until it is replaced. It is still in place.
- Item 3 of 11.5 is changed: show both numbers and do not stop. **Built (3ef07ae).** Sentence: "This statement has [N] lines with a date and an amount. [M] payments were read from it. Please check the table below."
- As built: one box for each bank or card statement, whether or not the numbers differ, with the file name above and the payments read from that file below. "1 line" and "1 payment was" for one. A file from which nothing at all was read also gets a box if it has such lines. Letters and police reports get none. For a scan or photo, the lines are counted in the AI's transcript.

### 11.9 The 91 of 150 payments: query results and what was built

Staging counts only. Part 1 of the statement: 3,035 tokens in, 6,022 out, 31 seconds (91 payments). Part 2: 2,331 in, 197 out, 3 seconds (59 payments). 91 payments were stored from the document. So part 2 was received and almost nothing was returned.

**Built (c098c51):**
- Every part says which part it is. Each later part also says what kind of document it is and repeats its heading lines. This closes item 2 of 11.5.
- A part holds at most 60 payment lines (and 5,000 characters as before). 91 payments used 6,022 of the 8,192 answer tokens, so about 120 is the most one answer can take.
- Parts are still read at the same time. The kind therefore comes from the file's own heading words, not from part 1's answer; where the heading does not say, the part is called "a document".
- The e-wallet choice reads "An e-wallet or payment app (money was taken from it)" (approved) and records the e-wallet as an account the money was taken from. It saves a new value, so ticks made under the old wording are not read that way. This closes 11.7.

**Not proven:** that the missing heading is why part 2 came back empty. No AI call has been made. The proof is the same file showing 150 on staging; the part sizes changed too, so that test does not say which of the two changes did it.

**Limits:**
- The 150-payment test file has no column titles. Its later parts gain its one heading line and the kind.
- The e-wallet answer shows as an account the money was taken from. The SRF line about e-wallets still appears only when a payment or an amount lost is itself marked as e-wallet.
- Existing cases are not read again: the prompt version was not changed.

## 12. From Elena's smoke test of staging `c098c51` (29 Nov)

Case `93dc9fc6` on staging, the synthetic 150-payment statement, a story that names no bank. Counts and statuses only.

### 12.1 What happened

| Finding | Evidence |
|---|---|
| The facts step failed seven times, then completed | `case_fact_reconcile_runs`: 7 rows `failed` / `reconcile_failed` with 0 facts saved, each after 20 to 26 seconds; the 8th `completed` with 52 facts and 150 document payments. Same file every time |
| On the completed run the statement's payments were set aside | `case_fact_candidates`: 150 payments, kind `bank_statement`, `context` true, confidence 0.3. The threshold is 0.7 |
| The stated loss was never compared with the statement | Elena entered S$20,000. The 150 payments add up to S$7,372.50. Nothing was asked. S$20,000 was used throughout |
| The free evaluation said "No document supports a confirmed fact yet" | With the statement uploaded and read |
| A pack button led to an unfinished case | With a free evaluation stuck at the upload step, pressing the FIDReC pack on the home page did not open "My cases". It opened a case showing the bank pack card, with the unfinished evaluation's screen under it |
| The upload box does not say how many files | And its sentence appears twice |

### 12.2 Requirement: reading payments must give the same result every time

One success in eight attempts on the same file is not usable.

1. **First, the cause.** From the staging web log, the agent reports for each failed run the `[facts] … part N of 3` lines and the logged error. No code change before that.
2. **Where a PDF has its own text, payment rows are read by ordinary code,** not by the AI. The AI names the kind of document and reads what is not a table. The same file gives the same payments on every attempt.
3. **Where the AI must read rows** (scans, photos), a part that fails its check is read again once on its own, with the reason given. The other parts are kept. Only then does the reading fail, with the approved message.
4. **A facts run that fails saves what it read,** so "Try again" does not start from nothing and pay for every call again.
5. **Test:** the 150-payment file read ten times in a row gives 150 payments each time.

### 12.3 Requirement: a statement's payments are never set aside by one low score

**Cause.** A document's payments carry one confidence figure, the lowest of all its payments, for "is this about this scam". One doubtful row marks all 150 as background. A general story gives the AI little to tie a statement to, so the figure is low.

1. **Confidence is kept per payment,** never as the lowest for the whole list.
2. **No payment read from a statement is hidden.** Payments the AI ties to the scam are listed as the payments disputed. The others are shown on the confirm screen in the same table, for the person to include or leave out. The person decides which payments are disputed; the product does not decide for them and does not drop any.
3. **A payment the person confirms that appears in a statement is shown by that statement,** in the evidence list of every output.
4. **Wording for Elena's approval:** above the rows the AI did not tie to the scam: "These payments are also in your statement. Tick any that are part of this dispute."

### 12.4 Requirement: the amount lost is compared with the payments

When the amount the person gave differs from the sum of the payments in their documents, the confirm screen shows both and asks. It does not choose. The difference may be real, such as payments with no document yet.

**Wording approved by Elena on 29 Nov:** "You told us you lost S$[amount]. The payments in your documents add up to S$[amount]."

The outputs then state what the person confirmed, and where the two still differ, both figures, following section 4.5.

### 12.5 Requirement: "What you've shown us" reflects the documents read

"No document supports a confirmed fact yet" is printed only when no document was read, or none of them bears on any confirmed fact. A statement whose payments were read is listed. Fixing 12.3 should fix this; a test checks it on its own.

### 12.6 Requirement: a pack button with cases always opens "My cases"

Decided by Elena on 29 Nov. This replaces the "exactly one case" row of section 4.2.

1. A signed-in person who has any case and presses a pack button, anywhere, lands on "My cases", to choose a case or add a new one. They are never taken straight into a case.
2. A person with no case goes to the pack-first flow, as before.
3. **Each case is its own space.** Nothing from one case's free evaluation, including an unfinished upload or a facts check still running, appears on any screen but that case's own.
4. **Choosing a case whose free evaluation is unfinished** returns the person to the step they left, such as the upload. They finish it, and the pack's payment step follows on that same case.
5. Choosing a case whose evaluation is finished, or "Add a new case", is as in section 10.1.
6. **Test:** with one unfinished case, pressing each pack button opens "My cases"; choosing that case opens its unfinished step and nothing of it shows elsewhere.

### 12.7 The upload box

**Wording approved by Elena on 29 Nov,** shown once: "Up to 10 files. PDF, PNG or JPEG, up to 15 MB and 15 pages each."

### 12.8 Effect on the release

The build on staging is not ready for the gate runs. 12.2 and 12.3 come first: they decide whether the product reads a statement at all. Timing from this case: the longest single AI call was 26 seconds, and the whole case cost about 4 US cents across 27 calls.


### 12.9 Agent report, 29 Nov: log lines, two explanations, what is built, and the proposal for 12.2 item 2

**12.2 item 1. Staging web log, case `93dc9fc6`.** Each part is lines with a date and an amount, then payments listed. Every failed run logged `Fact reconciliation failed` with the error `Payments missing from a part of a document`.

| Run | Part 1 (60) | Part 2 (60) | Part 3 (30) | Result |
|---|---|---|---|---|
| `ddf7ac2c` | 60 | 60 | 0 | failed |
| `54af3dc1` | 60 | 0 | not logged | failed |
| `45a3a195` | 60 | 60 | 0 | failed |
| `4873acb3` | 60 | 60 | 0 | failed |
| `afc25f35` | 60 | 60 | 0 | failed |
| `27ba143e` | 60 | 60 | 0 | failed |
| `5a150c71` | 60 | 60 | 0 | failed |
| eighth | 60 | 60 | 30 | completed |

In every case the number the AI answered equals the number listed: the AI returned no payments, and nothing was removed afterwards.

**Cause.** The failure is established: the AI sometimes returns no payments for a later part. Why it does so is not established. The suspicion is that a part with nothing tying it to the scam is treated as having nothing to list (12.3). No test call was made: reading the local key files was refused.

**The stated loss was not compared (12.4).** Two separate reasons:
1. The payments were marked as background (confidence 0.3), and background values are left out of reconciliation.
2. The comparison in `snapshot.ts` runs only when the amount lost is labelled `confirmed`. An amount the person keeps as their own account, with no document, is labelled `claimant_only`, so it is skipped even when the payments are confirmed. **Fixing 12.3 alone does not fix 12.4.**

**"No document supports a confirmed fact yet" (12.5).** With the payments left out, no finding had a document behind it. The statement names no bank, so it supported no other fact either.

**Built (`41bc363`, not deployed):**
- 12.2 item 3: a part that comes back without its payments is asked again once, on its own, with the reason.
- 12.2 item 4: a failed run saves the answers that passed, with that run; the next attempt asks only for what is missing. No database change.
- 12.7: the upload box, in the approved wording, shown once.

**Not built:** 12.2 item 2 (below), 12.2 item 5 (the ten-times test), 12.3 (its sentence awaits approval), 12.4, 12.5, 12.6. The re-read has not been tried against the AI.

**Proposal for 12.2 item 2.** The app already records whether a document's text came from the PDF itself (`text_source`). That text has one space between columns, so for a statement with money-out, money-in and balance columns, code cannot tell which amount is which. A reader working from that text would pass the test file and be wrong or unusable on many real statements. Proposed instead:
1. When the PDF is processed, keep each row's cells with their positions.
2. Code finds the column titles and takes amounts by column. Money in and balances are not payments.
3. Where there are no recognised titles, code reads only rows with exactly one amount. Anything else goes to the AI reading, as now.
4. The AI is sent the heading and first rows to name the kind of document, and the text that is not a table.
5. Cases processed earlier have no positions stored: they need the file uploaded again.

**Decisions needed before building it:**
- "Paid to" would show the row's whole description as printed, not a shop name picked out of it.
- Payment method affects the rules assessment. Proposed: a card statement gives card payments; on a bank statement, the words PayNow, FAST or transfer give a bank transfer, an e-wallet name gives e-wallet, and anything else is "other".
- Samples of the column layouts that matter (made-up values only), so the titles are recognised.


### 12.10 The amount lost must match the payments disputed (Elena, 29 Nov, after Test 1)

"There should be a check between amount lost and payments you dispute: total must match up." Seen: S$12,900 lost and one payment of S$1,200, neither with a document, both accepted.

This changes 12.4, which allowed a difference to stand after asking.

**Built (`a3ad2ff`, not deployed):** the existing comparison (tolerance S$1) now also runs when either figure is kept with no supporting document, and stops Continue with the existing message. A figure marked "I'm not sure" or not known is not compared.

**Limits:**
- The disputed payments cannot be added or edited on the confirm screen. A person whose story names only some payments can change the amount lost, mark the payments "I'm not sure", or upload a statement.
- The rule is checked again at generation. A case already confirmed with two different figures is sent back to the confirm step. Before this reaches production, count such cases.
- The Edge functions that share this file need deploying with the web app.

### 12.11 A difference is shown and confirmed by the person; it does not block (Elena, 29 Nov, 16:00)

This is the requirement. Where 12.4 or 12.10 differ from it, this section applies.

**Elena's rule.** The payments disputed, added up, are expected to equal the amount lost. Where the two answers differ, for whatever reason, the system highlights the difference and asks the person to confirm it explicitly. The decision is the person's.

**Requirements**
1. On the confirm screen, when the amount lost and the total of the payments disputed differ by more than S$1, the screen shows both figures and the difference between them.
2. The person can then correct either figure, or confirm the difference with a separate, deliberate action (a tick box that starts empty). Continue is available once the figures agree or the difference is confirmed.
3. The system never chooses a figure, never changes one, and does not ask for a reason.
4. The comparison runs with or without supporting documents (kept from 12.10). A figure marked "I'm not sure" or not known is not compared.
5. If either figure changes after the difference was confirmed, the confirmation is cleared and asked again.
6. The confirmation is stored with the case: both figures, the difference and the time.
7. The outputs state both figures and that the person confirmed them, in neutral wording, following section 4.5. Nothing is left out.
8. At generation, a case with a confirmed difference goes ahead. Only a case whose figures differ with no confirmation is sent back to the confirm step. The count of such cases before production (12.10) still applies.

**This changes `a3ad2ff`,** where a difference stops Continue with no way forward except changing a figure.

**Adding and editing the payments disputed on the confirm screen** (the agent's suggestion in 12.10) is still wanted, because it lets a person correct the list. It is no longer a condition for production, since a difference can now be confirmed.

**Wording proposed, awaiting Elena's approval. Not to be built into customer screens or outputs before approval.**
- On the screen: "The amount you lost (S$[amount]) and the payments you dispute (S$[total]) differ by S$[difference]. Please check both."
- The tick box: "Both figures are correct. I confirm the difference of S$[difference]."
- In the outputs: "The claimant states a total loss of S$[amount]. The payments disputed add up to S$[total]. The claimant has confirmed both figures."

**Open questions for the agent** (from the reviewer's reply of 29 Nov): which sentence shows in which case, including the sentence approved in 12.4; how money the bank has already returned and payments in a foreign currency are treated in the total.

**Test:** with two figures that differ, Continue is not available until a figure is corrected or the box is ticked; after ticking, the pack states both figures; changing a figure afterwards clears the tick.


### 12.12 Agent report, 29 Nov: Elena's instruction to act on both review blocks

**12.11 is not built.** `a3ad2ff` still stops Continue where the figures differ. It was written before this report had read 12.11; Elena is asked to confirm 12.11 before the code changes.

**Built (`20668e1`, not deployed).**
- A row reader (`_shared/statement-rows.ts`). **The product does not use it yet.** Money out is taken by column title, or without titles only with a minus sign or DR mark. A card statement's unmarked amounts are charges. Printed totals and running balances are checked. Anything uncertain returns a reason and is left to the AI reading.
- The approved payment-method table, including "not clear". FAST counts only in capitals.
- For a document answer with no payments: a log line with status, stop reason, output tokens and size only.

**Proof so far.** Made-up layouts resembling DBS/POSB, OCBC, UOB and a card statement are read in tests; they are not copies of real layouts. 150 rows give the same result ten times. On the synthetic PDFs: column files A and B give 69 payments, S$15,223.75 each. Column file C goes to the AI (no year printed). **The 150-payment file goes to the AI** because it has no column titles and no minus or DR marks, as condition (a) requires, so the ten-times proof on it needs a version with column titles.

**What wiring it needs.** The processing function must keep each cell's position; the person must be able to choose the disputed rows (12.3 sentence, still awaiting approval) and a method where it is not clear. Without the tick list, every ordinary row on a statement would be treated as disputed.

**Original files** are kept: they are removed only when the document is deleted. Earlier cases can be re-processed without a new upload.

**Comparison of lost amount and payments.** Money the bank has returned is not subtracted. Where any payment is in another currency, no comparison is made and nothing says so.

**Sentences.** Only the existing block message shows today, in every case. The approved 12.4 sentence is not yet shown anywhere.

**Not done.** Adding and editing payments (wording first); neutral wording for "not sure" figures; counting mismatched cases on staging (the database connector refused the query); the browser check (needs a signed-in case with a database: not deployed, no local stack set up).

**Faults seen once.** The test file `confirm-double-click.test.ts` failed as a whole once; eight further full runs passed and the original output was not saved. One build stopped with a locked file in the `caniuse-lite` package. **Neither cause is known**; both are open before a gate series.

**5-case limit.** The sentence shown is "You've reached today's limit. Please try again tomorrow, or email info@guidebuoyai.sg." under "We couldn't start your case. Your saved draft is still here." The limit is the last 24 hours, not a calendar day.

**Count of confirmed cases whose figures differ** (run in the SQL editor of each environment):

```sql
with latest as (
  select distinct on (case_id, stage) case_id, stage, facts
  from case_fact_snapshots
  order by case_id, stage, created_at desc
), figures as (
  select l.case_id, l.stage, (l.facts->'total_loss'->'value'->>'amount')::numeric as lost, t.paid, t.n, t.same
  from latest l
  cross join lateral (
    select sum((x->'amount'->>'amount')::numeric) as paid, count(*) as n,
           bool_and(x->'amount'->>'currency' = l.facts->'total_loss'->'value'->>'currency') as same
    from jsonb_array_elements(case when jsonb_typeof(l.facts->'transactions'->'value') = 'array'
                                   then l.facts->'transactions'->'value' else '[]'::jsonb end) x
  ) t
  where l.facts->'total_loss'->>'label' in ('confirmed', 'claimant_only')
    and l.facts->'transactions'->>'label' in ('confirmed', 'claimant_only')
)
select stage, count(*) as with_both_figures,
       count(*) filter (where abs(paid - lost) > 1) as figures_differ
from figures where n > 0 and same
group by stage;
```

### 12.13 Too many payment lines: stop before the AI reads, and never restart without limit (Elena's Test 2, 29 Nov)

**Seen on staging (`c098c51`).** Four made-up documents with more than 1,000 payment lines between them. Counts only:

| What | Count |
|---|---|
| Fact reading calls to the AI | 379, over about 53 minutes from first to last |
| Tokens in / out for those calls | about 889,000 / 1,107,000 |
| Readings of the case (`case_fact_reconcile_runs`) | 25 `failed` / `reconcile_failed`, 2 `failed` / `superseded`, 1 `completed`, 1 still `running` when counted |

Nothing told the person the case was over the limit while this went on.

**Cause, from the code.**
1. The 150 limit (`MAX_PAYMENTS` in `snapshot.ts`) is applied when the confirmed facts are built, after every line has been read by the AI.
2. The number of payment lines is known earlier with no AI call: `paymentRows` in `document-parts.ts` counts them as soon as a file's text exists.
3. A reading that fails saves nothing on this build, and the next request for the facts starts a new reading from the beginning. The page asks every 5 seconds. Nothing limits how many times this happens.

**Requirement (Elena, 29 Nov):** as soon as the files are read and the system finds more than 150 payment records across them, processing stops. The person is told then, not after the AI has read every line.

1. When the text of every uploaded file exists, code adds up the payment lines across the files. Above the limit, no fact reading starts.
2. The person is told on the upload screen, as soon as the count is known.
3. Until rows are read by code (12.12), the limit counts payment lines, because every line goes to the AI. Once rows are read by code, the limit applies to the payments the person marks as disputed, and rows read by code cost no AI call.

**Proposed by the reviewer, awaiting Elena's decision:**
- A case's reading is not restarted automatically more than twice after it fails. After that the failure message shows and reading again is the person's choice. Each case also has a ceiling on AI calls.
- The limit is stated before upload, next to the upload box wording in 12.7. A person who bought a pack first otherwise learns it after paying.
- The message gives a way forward. Proposed wording, not approved: "Your documents show more than 150 payment lines. Please upload statements for the period of the scam only, or email info@guidebuoyai.sg." It would replace the sentence in 9.3, which offers the email address only.

**Test:** uploading the same four files makes no fact reading call and shows the message once the files are read; a case whose reading fails is read at most three times without the person asking.


### 12.14 Agent report, 29 Nov: what restarted the reading, and what is built for 12.13

**Staging log (counts).** The Test 2 case failed 27 times in the log window, every time with `Payments missing from a part of a document`. These were not time-outs. The last AI call was at 16:17 Singapore time.

**What restarted it.** The page asks again every 5 seconds while its last good answer says a reading is in progress. When a later request fails, the page library keeps that answer, so the timer went on under the failure message.

**Built (`b83fbfe`, not deployed):**
- 12.13 items 1 and 3: payment lines are added up across the files; above 150 no AI call is made and no reading is started.
- The existing sentence from 9.3 is shown, with no "Try again". The proposed new sentence is not used.
- The page stops asking by itself once a request has failed.

**Not built:** 12.13 item 2 as written. The message shows at the facts step that follows the upload, not on the upload screen itself. Also not built: the restart cap and call ceiling (awaiting decision), and the limit stated before upload.

**Still possible without the cap:** a reading that outlasts the web connection, and then fails, can be started again by the page.

**Strictness:** every line with a date and an amount counts, including balance lines that carry a date. A file with exactly 150 is read.


### 12.15 Agent report, 29 Nov: 12.13 and 12.11 built

**Approved by Elena (29 Nov):** the four 12.11 sentences, including the free evaluation sentence, and the 12.3 tick-list sentence.

**12.13 (`48d3943`, not deployed):**
- Above 150 payment lines no AI call is made.
- The upload screen says so, using the sentence already approved in 9.3. The new over-limit wording waits for approval.
- A failed reading restarts by itself at most twice for the same files and answers; "Try again" is always allowed. A changed file or answer starts afresh.
- Not built: a ceiling on AI calls per case; the limit stated before upload.

**12.11 (`b40e087`, not deployed):**
- The confirm screen shows the approved sentence, "Change" links to both figures, and a tick box that starts empty.
- The tick is saved with the confirmed facts (both figures, the difference; the time is the record's own). No database change. A changed figure no longer matches it.
- Packs state the approved sentence beside "Amount lost"; the free evaluation under "Facts you confirmed". The saved tick is not sent to the AI as a fact.
- The old totals message is gone. Two tests that described it were updated.
- Edge functions to deploy with the web app: `bright-function`, `run_bank_pack_v1`, `run_fidrec_pack_v1`.

**Not yet built for the staging build:** the 12.3 tick list, and the code reader in use. A payment whose method is not clear needs a chooser whose labels are not yet approved.

**Not checked:** nothing here has been seen in a browser.


### 12.16 Elena's decisions of 29 Nov (after Tests 5 and 6 passed), and what is built

**Test 5 and Test 6 passed** on `c098c51`, as Elena reported. **Correction (12.17 D):** the usage copied for case `1c3d2f5d` has no `fidrec_pack` call, so the size and time of a FIDReC pack are **not measured**.

**Approved:** the over-limit message; "How was this paid?" with the choices "Bank transfer", "Card", "An e-wallet or payment app (money was taken from it)", "Something else", "I'm not sure", also in the adding-payments form; "Upload statements for the period of the scam only." before upload; the two endings for an "I'm not sure" figure; balance lines left out of the 150 count; a ceiling on AI calls per case (number to be proposed).

**Built (`f955c3a`, not deployed):**
- The over-limit message replaces the 9.3 sentence everywhere it showed.
- The line before upload, in the upload box.
- Lines labelled as a balance are not counted towards 150.
- Where one figure is marked "I'm not sure" and the two differ, both packs state both figures and the approved ending. The free evaluation has no such sentence: its wording is not approved.
- Fault in `b40e087` fixed: where a figure's sources agreed, its "Change" link led nowhere. Both figures now have a card while they differ.

**Rows read by code and the 150 limit.** Confirmed as the rule (12.13 item 3), not yet true: the code reader is not in use. Once it is, rows it reads do not count and the limit applies to the payments ticked; rows still read by the AI (scans, layouts the code cannot be sure of) still count.

**The "Change" link for the payments** leads to the payments card on the confirm screen. There the person can press Change, untick a list of payments or choose "I'm not sure". Payments cannot be added or edited there yet.

**Proposed, awaiting Elena:** 300 fact-reading calls per case. No approved message fits; proposed: "We couldn't finish checking this case. Your story and documents are saved. Please email info@guidebuoyai.sg and we'll help you with it."

**Not yet built:** the 12.3 tick list, the code reader in use, adding and editing payments, the ceiling. Nothing has been checked in a browser.

### 12.17 Faults in the five outputs of the smoke test (reviewer, 29 Nov)

Elena generated four free evaluations and one Bank dispute pack on staging `c098c51`, all from made-up test data, and asked for every fault to be listed with its fix. Cases are named by the first part of their ID. Sentences written by the AI and figures from the outputs are described here, not copied.

**A. Already known; the fix is built or planned.** No new requirement.

| Seen in | Fault | Covered by |
|---|---|---|
| Evaluation `93dc9fc6` | The statement's payments are absent, the amount lost is not compared, and "No document supports a confirmed fact yet" is printed | 12.3, 12.5, 12.11 |
| Bank pack `53ac970e` | The amount lost reads as not confirmed beside a table of payments | The "I'm not sure" sentences approved in 12.16 |
| Confirm screen, Test 2 | The over-limit sentence shown under "Two answers don't fit together", twice | 12.13; give it its own heading |

**B. New requirements.** Each fault makes an output wrong or contradicts itself.

| No. | Seen in | Fault | Requirement |
|---|---|---|---|
| O-1 | Bank pack `53ac970e`, evidence checklist | A difference between the person's answer and a document is printed under the label "Shown:". The code has two labels only (`present ? "Shown" : "Missing"` in `bank-pack-pdf.ts` and `fidrec-pack-pdf.ts`) | A difference has its own label in both packs. It is never printed as shown |
| O-2 | Bank pack `53ac970e` | The pack cites the number of an uploaded police report, lists reporting to the police as missing, suggests a police report as the document that could show it, and carries a sentence that says both things at once | An uploaded police report with a report number supports "reported to the police". No output says a fact is unconfirmed while citing the document that shows it. R-8 covered the FIDReC pack and was left for the update; this is the Bank dispute pack of this release |
| O-3 | Bank pack `53ac970e`, evidence checklist | "Your documents (uploaded) show 1 payment that is not in your confirmed facts" does not say which payment or which document | The line gives the date, the amount and the document. On the confirm screen the person can add it to the payments disputed or leave it out |
| O-4 | Bank pack `53ac970e`, payments table | The rows are not in date order: the dates run up to the 28th and then start again at the 1st | The agent checks the test file: if the later rows carry another month, the month was misread and that is a reading fault. In every output the table is in date order |
| O-5 | Bank pack `53ac970e`, timeline | "My bank replied." is printed where the bank only acknowledged the report. The entry has no date and the entries are not in date order | An acknowledgement is stated as an acknowledgement. "My bank replied." is used only for an interim or final reply. Entries are in date order; an entry with no date says so |
| O-6 | Bank pack `53ac970e`, opening sentence | The account choice is pasted into the sentence as a menu label, next to the bank's name, and reads as an e-wallet held with a bank | The sentence names the account in plain words. The label in outputs matches the approved choice on the screen |
| O-7 | Bank pack `53ac970e` | Every payment has the method "Other payment" although the person confirmed one account type only, so "How the rules may apply" says "Not clear yet" and no rule is set out | The approved question "How was this paid?" is asked once for all the payments of a statement whose method is not clear, with the option to change single rows. It is not asked row by row |
| O-8 | Evaluations `1c3d2f5d`, `93dc9fc6`; bank pack `53ac970e` | "What's still missing" asks for a statement as proof of the amount lost, or of the account, when a statement was uploaded and read. In `1c3d2f5d` the amount lost equals the total of the payments the statement shows | Extends 12.5. Where the amount lost equals the total of payments shown by a document, it is shown by that document. No output suggests uploading a kind of document that is already uploaded and read |
| O-9 | Evaluations `96009273` and `8a39d3a2` | The same situation is written two ways. Both have an amount lost and a police report date with no document. One marks them "(no supporting document provided)" and says so in the summary; the other does not | The same facts give the same wording. The agent finds which label each case holds and why they differ |
| O-10 | Four of the five outputs (all but evaluation `1c3d2f5d`) | The "Sources" line names two documents. The text also cites the Response to Consultation, and in two evaluations the ABS code and the MAS written reply | Every document cited in the text is on the "Sources" line of that output. R-10 left this for the update; the sentences that cite them are in this release, so the line is corrected in this release |
| O-11 | Confirm screen, Test 2 | An amount was shown with one decimal place | Amounts show two decimal places, or none for whole dollars |
| O-12 | Evaluations `93dc9fc6` and `8a39d3a2`, summary | The first uses system words ("classified as", "recorded as"). The second uses an abbreviation that "Terms used" does not explain | The summary uses the person's own answers in plain words. An abbreviation is explained or not used |
| O-13 | Evaluation and bank pack | The payments tables have different column orders, and the method names differ from the choices of "How was this paid?" | One column order and one set of method names in the screen and all three outputs |

**C. For Elena's decision.**

1. **Dates that do not fit together.** In `1c3d2f5d` and `53ac970e` the payments are dated months after the date the person found out and told the bank. Nothing asked about it and the outputs state both. Proposed: the confirm screen shows such a difference and asks the person to correct a date or confirm, as 12.11 does for amounts.
2. **Who each part of the Bank dispute pack speaks to.** The letter is written as "I" to the bank. "How the rules may apply" and the evidence checklist speak to the customer as "you". If the customer sends the whole PDF to the bank, those parts read wrongly.
3. **"Likely covered by the SRF".** It is printed from the type of scam alone, including where the payments are "Not sure" and where the dates do not fit. A reader may take "covered" to mean the loss will be paid back.

**Wording proposed for B, awaiting Elena's approval. Not to be built into outputs before approval.**
- O-1, the label: "Differs:"
- O-3: "[Document] shows a payment of S$[amount] on [date] that is not among the payments you dispute."
- O-5: "My bank acknowledged my report."

**D. Test 6.** 12.16 records Test 6 as passed. The usage Elena copied for case `1c3d2f5d` at steps 6.1 and 6.2 has no `fidrec_pack` call, and that purpose is recorded against the case (`run_fidrec_pack_v1`). The free evaluation of that case holds the Test 5 file's payments, so Tests 5 and 6 used one case. Unless a FIDReC pack was written after that query, its time and size are still not measured.

### 12.18 Agent report, 29 Nov: checks on 12.17, before any of it is built

**O-4.** The test file `synthetic-pages-01.pdf` carries October dates only, and they start again at 1 October after the 28th. No other month was misread. The tables still need to be in date order.

**O-9, cause from the code (case labels not read: the database connector refused the agent).** A box kept as found with no document is saved as `claimant_only`. An amount typed or corrected, or chosen between answers that differ, is saved as `confirmed`, document or not. The summary is told "no document" only for `claimant_only`. Proposed fix: decide "no document" from the sources, whatever the label. To confirm the two cases, run in the staging SQL editor (labels only):

```sql
select left(case_id::text, 8) as case_ref, stage, created_at,
       facts->'total_loss'->>'label' as amount_label,
       facts->'reported_to_police'->>'label' as police_label
from case_fact_snapshots
where left(case_id::text, 8) in ('96009273', '8a39d3a2')
order by case_ref, created_at;

select left(case_id::text, 8) as case_ref, fact_key, finding_type, resolution->>'kind' as answered_by
from case_fact_findings
where left(case_id::text, 8) in ('96009273', '8a39d3a2')
  and fact_key in ('total_loss', 'reported_to_police') and invalidated_at is null
order by case_ref, fact_key;
```

**O-11.** The one-decimal amount matches the old totals message, which `b40e087` removed. Other amounts use one formatter that prints two decimals or none. A test is still to be added.

**Where the agent disagrees or needs something first:**
- **O-8:** "no output suggests uploading a kind of document already uploaded" is too wide. With two banks or two cards, a statement for one does not cover the other. Proposed: do not ask again for a document covering the same bank or account.
- **O-12:** the summary is written by the AI. It can be instructed, and system words replaced, but not guaranteed. A check that rejects the whole evaluation for an unexplained abbreviation would leave people with no evaluation. Proposed: instruct and replace; do not reject.
- **O-3, O-7:** need the tick list and the method chooser first; O-7 also needs labels for asking once and changing single rows.
- **O-5:** an undated entry needs words for "no date". **O-6:** needs the plain sentence naming the account. **12.17 A:** the over-limit message needs its own heading. None of these words is approved.


### 12.19 Elena's decisions on 12.17 C, and the reviewer's answers to 12.18 (29 Nov, 17:12)

**Decided by Elena**

1. **Dates that do not fit (12.17 C1): yes.** Where dates do not fit together, the confirm screen shows it in the usual way and the correct dates must be confirmed before the person goes on. First pairs to check: a payment dated after the date the person found out, and a payment dated after the date they told the bank. The agent lists any other pairs the facts allow and proposes them. As in 12.11, the person corrects a date or confirms the dates; the system changes nothing.
2. **Who the outputs speak to (12.17 C2).** The screens say "you" while the customer fills in the case. A generated pack says "the Complainant". This applies to the parts of the Bank dispute pack and the FIDReC pack that say "you" today: "How the rules may apply" and the evidence checklist.

**Open under decision 2, for Elena:**
- Whether the letter in the Bank dispute pack stays in "I" (its approved sentences in section 5 use "I" and "my"), with only the rules section and the checklist in "the Complainant".
- The pack sentences approved in 12.11 and 12.16 say "the claimant". For one term everywhere they would read "the Complainant". They were approved as written, so the change needs her yes.
- The free evaluation is read by the customer and keeps "you", as approved in 12.11, unless she says otherwise.
- The rules sentences in `rules/srf.ts` say "you" and "your" throughout. The agent lists each one with its pack version for approval; the meaning does not change.

**Reviewer's answers to 12.18**
- **O-4:** accepted. The file's dates start again in the same month, so nothing was misread. The requirement is date order only.
- **O-8:** the agent's narrower rule is accepted: do not ask again for a document that covers the same bank or account.
- **O-12:** accepted: instruct the AI and replace system words; do not reject an evaluation for an abbreviation.
- **O-9:** the proposed fix is accepted: "no document" is decided from the sources, whatever the label.

**Wording proposed, awaiting Elena's approval. Not to be built into screens or outputs before approval.**

*"Likely covered by the SRF" (12.17 C3).* The three headings in `rules/srf.ts` become:
- "The SRF applies to this type of scam" (today "Likely covered by the SRF")
- "The SRF likely does not apply" (today "Likely not covered by the SRF")
- "Not clear yet" (unchanged)

Under the first heading, after the existing reason, one added paragraph. It follows the approved statement `srf.fault.allocation`:
"This does not decide who bears the loss. Under Section 6 of the SRF Guidelines, the bank bears a loss that arises from not meeting one of its duties, or from its own fraud or negligence (paragraphs 6.2 and 6.3). If the bank met its duties and the scam came by SMS, the mobile operator bears a loss that arises from not meeting one of its duties (paragraph 6.4). Otherwise the account holder bears the loss and may seek recourse, such as FIDReC (paragraphs 6.7, 6.8 and 7.11)."

*Dates (decision 1).*
- On the screen: "Your payments are dated [first date] to [last date]. You told us you found out on [date]. Please check the dates."
- The tick box: "These dates are correct."

*The words 12.18 says are missing.*
- Over-limit heading: "Too many payment lines"
- O-1, checklist label for a difference: "Differs:"
- O-3, in a pack: "[Document] shows a payment of S$[amount] on [date] that is not among the payments the Complainant disputes."
- O-5, an acknowledgement in the timeline: "My bank acknowledged my report." An entry with no date starts "Date not given:".
- O-6, account names in outputs: "Bank account", "Credit card", "Debit card", "E-wallet or payment app".
- O-7, asked once for a statement: "How were the payments in this statement paid?" with the five approved choices, and a link "Change one payment".

### 12.20 Agent answers, 29 Nov: the ceiling, further date pairs, rules wording

Nothing in this section is built or approved.

**Ceiling of 300 reading calls (proposed design).** Counted for the life of the case, from the usage records of that case; it does not reset by itself. Unchanged files are not read again, so ordinary use does not add to it. To lift it for a customer who emails: add the case ID to a server setting that allows that case another 300, which restarts the web app. No database change. Lifting it without a restart would need a database change.

**Further date pairs the facts allow (12.19 decision 1), proposed:** a payment dated after the police report; the date found out later than the date the bank was told; a bank reply dated before the bank was told; a written complaint dated before the first payment; a FIDReC filing dated before the written complaint; any date in the future.

**Rules wording for approval (12.19 decision 2).** 11 texts in `rules/srf.ts`, printed in `bank_pack_v1` and `fidrec_pack_v1`; rules carry no version of their own. Today's text and the proposed "the Complainant" text, side by side: https://claude.ai/artifact/JesaCJPBuNpPHb9jLwZERA. In two places the proposal rewords more than the pronoun (card liability; the instruction to ask the card issuer). The final-reply advice in `rules/fidrec.ts` shows on screen only, so it keeps "you".

**Agent's view on two builds.** Agreed. The method question (O-7) belongs in Build 1 with the code reader, because the reader leaves some methods not clear.

### 12.21 Elena's approvals of 29 Nov (evening), and what is built

**Approved:** the narrower O-8 and O-12; "Differs:", "My bank acknowledged my report.", "Date not given", "Too many payment lines"; the unlisted-payment sentence ending "the Complainant disputes"; "The money was taken from [account]." for every account type; "How were the payments in this statement paid?" with "Change for one payment"; the dates check and its wording; "the Complainant" in the pack sentences, "you" in the free evaluation; the SRF headings and added paragraph; the 300-call ceiling and its message; the free evaluation's "not sure" sentence.

**Open:** who the Bank dispute pack speaks to (the option was left blank).

**Built (`bcf03ac`, not deployed):**
- O-2: an uploaded police report carrying the report number shows that the police were told. The cause on case `53ac970e` itself was not checked.
- O-4: every payments table is in date order, undated rows last.
- O-9: "no document" is decided from the sources, for the payments, the amount lost, the police report and the bank's reply.
- O-10: the "Sources" line names every document the rules text cites.
- O-13, column order only: one order everywhere. Likely cause: a saved pack does not keep the order of its keys. The method names wait for approval.
- "the Complainant" in the 12.11 and 12.16 pack sentences; the free evaluation's "not sure" sentence.
- SRF headings and the added paragraph, said once.
- "Too many payment lines" over the over-limit message.
- The ceiling: 300 reading calls per case and the approved message.

**The ceiling's count** is for the life of the case and does not reset. To lift it for a customer: add the case ID to `FACT_CALL_CEILING_RAISED_CASE_IDS` on the web service (it allows another 300 and restarts the web app).

**Not built yet:** O-1, O-3, O-5, O-6, O-7, O-8, O-11's test, O-12, the dates check, the rules text in "the Complainant", the 12.3 tick list, the code reader in use, adding payments. Nothing has been seen in a browser.

**Method names proposed for the tables (O-13), awaiting approval:**

| Choice in "How was this paid?" | In tables today | Proposed in tables |
|---|---|---|
| Bank transfer | Bank account payment | Bank transfer |
| Card | Card payment | Card |
| An e-wallet or payment app (money was taken from it) | E-wallet payment | E-wallet or payment app |
| Something else | Other payment | Something else |
| I'm not sure | Not known | Not sure |

Columns, everywhere: Date, Amount, Paid to, Method, then the mark for a payment no document shows.


### 12.22 Rules wording in the packs (Elena, 29 Nov)

Of the 11 texts listed in 12.20, **1 to 10 keep today's "you" wording**, in the packs as elsewhere. This replaces 12.19 decision 2 for those texts. No code change: they were not altered.

**Open:** text 11 (the opening line of "How the rules may apply") has no answer. Whether the evidence checklist in a generated pack still says "the Complainant" (12.19 decision 2) is to be confirmed.

### 12.23 Method names approved and built (Elena, 29 Nov)

All five names in the 12.21 table are approved and built (`5c00838`, not deployed): "Bank transfer", "Card", "E-wallet or payment app", "Something else", "Not sure".

- "Something else" also shows where the reading itself found no better method, before anyone is asked.
- "Not sure" is not shown yet: it is for a person who chooses "I'm not sure", and the question is not built. A payment with no method still reads "Not known".

### 12.24 Date pairs: which can be true (Elena, 29 Nov)

| No. | The screen asks when | Elena's answer |
|---|---|---|
| 1 | a payment is dated after the date the person found out | Possible. Approved: the bank may not stop an already reported scam |
| 2 | a payment is dated after the date the bank was told | Possible |
| 3 | a payment is dated after the police report | Possible, unlikely |
| 4 | the person found out later than they told the bank | Not possible |
| 5 | the bank's reply is dated before the bank was told | Impossible |
| 6 | the written complaint is dated before the first payment | Possible, very rare |
| 7 | the FIDReC filing is dated before the written complaint | Not possible |
| 8 | any date is in the future | Not possible (the table's "No") |

**Agent's reading, to be confirmed.** A possible pair (1, 2, 3, 6): the person corrects a date or ticks "These dates are correct." An impossible pair (4, 5, 7, 8): no tick; a date must be corrected before Continue. A same-day date does not count as before or after.

**Wording.** Only pair 1's sentence and the tick box are approved (12.19). Proposed, not approved:
- 2: "Your payments are dated [first date] to [last date]. You told us you told your bank on [date]. Please check the dates."
- 3: "Your payments are dated [first date] to [last date]. You told us you reported to the police on [date]. Please check the dates."
- 4: "You told us you found out on [date], but told your bank on [earlier date]. Please correct one of these dates."
- 5: "Your bank's reply is dated [date], before you told your bank on [date]. Please correct one of these dates."
- 6: "You told us you sent a written complaint on [date]. Your first payment is dated [date]. Please check the dates."
- 7: "Your FIDReC filing is dated [date], before your written complaint on [date]. Please correct one of these dates."
- 8: "[Date] is in the future. Please correct it."

Not built.

### 12.25 Date check accepted and built (Elena, 29 Nov)

**Accepted:** all eight pairs. Condition: pairs 1 to 3 are often true, so the screen only asks the person to confirm and never suggests the dates are wrong. Pair 8: correction only, no tick box.

**Built (`063c597`, not deployed).**
- Pairs 1, 2, 3 and 6: the sentence, "Change" links and the box "These dates are correct." Pairs 4, 5, 7 and 8: no box; a date has to be corrected.
- A tick is saved with the confirmed facts and no longer counts once its dates change. It is not sent to the AI. No database change.
- Sentences 1 to 3 end "Please confirm the dates." (12.24 proposed "Please check the dates.", changed to meet the condition). A pair that can be true has no warning colour.
- One payment date reads "Your payments are dated [date]." without "to".

**Limits.**
- Payment dates cannot be edited on the screen. A future payment date can only be left out or marked "I'm not sure", or the file replaced.
- Each stage (free, bank, FIDReC) asks for its own tick.
- A case already confirmed with such dates is sent back to the confirm step when a pack is generated.
- Not seen in a browser.


### 12.26 Who each generated document speaks to: option A (Elena, 29 Nov, 18:08)

**Elena's rule.** If the letter, the rules and the checklist all appear in a single generated document, option A applies. If they were separate documents, today's wording would stay.

**The fact, from the code.** Each output is one PDF.
- Bank dispute pack (`bank-pack-pdf.ts`), in this order: Executive summary, Timeline, Disputed transactions, How the rules may apply, Requested resolution, Evidence checklist. The summary and the requested resolution are written as "I". The rules section and the checklist sit in the same PDF and say "you".
- FIDReC pack (`fidrec-pack-pdf.ts`): written in the third person throughout, with "How the rules may apply" and "Evidence checklist" as its last two sections, which say "you".
- Free evaluation: one PDF addressed to the customer. It has no letter.

**So option A applies. This replaces 12.22.**
1. Bank dispute pack: the letter parts stay in "I" and "my". "How the rules may apply" and the evidence checklist say "the Complainant".
2. FIDReC pack: "How the rules may apply" and the evidence checklist say "the Complainant", like the rest of the pack. Its headings write "complainant" in lower case; one spelling is used throughout.
3. Free evaluation: "you" everywhere, as approved in 12.11.
4. The 11 rules texts of 12.20 use their pack versions in the two packs and today's versions in the free evaluation and on screen. Texts 5 and 6 change more than the pronoun; Elena has seen both changes. Her approval of the 11 pack versions is still to be given.

**Still for Elena's approval:** the sentences for date pairs 2 to 8 in 12.24, which 12.25 built before approval, with "Please confirm the dates." for pairs 1 to 3.

### 12.27 Rules texts: keep the current versions (Elena, 29 Nov, after 12.26)

Elena, replying to the explanation of the 11 rules texts: "keep current versions only. no need to change anything."

**Agent's reading:** the 11 texts keep today's "you" wording everywhere, the two packs included. This replaces item 4 of 12.26, and the rules section part of items 1 and 2. No code change: the texts were not altered.

**To be confirmed:** whether the evidence checklist in the packs still changes to "the Complainant" (12.26 items 1 and 2), and whether the tick list, code reader and statement question are to be started.

### 12.28 Option A confirmed for both packs (Elena, 29 Nov, 18:22)

Elena to the reviewer: she agrees with option A for the FIDReC pack and the Bank dispute pack, to be used across all reports.

**Settled**
- Bank dispute pack: the letter stays in "I".
- Both packs: the evidence checklist says "the Complainant". This answers the open point of 12.27.
- Free evaluation: "you" everywhere.

**One point where two instructions differ.** 12.27 (recorded at 18:21) keeps the 11 rules texts in "you" in the packs. Option A as agreed at 18:22 puts "How the rules may apply" in "the Complainant" in the packs. The agent does not change the rules texts until Elena says which stands.

### 12.29 Agent report: four confirmations given to the agent, the tick list and carried ticks

**Confirmed to the agent:** (1) the evidence checklist in the packs stays as "you", like the rules texts. **This differs from 12.28**, which records the checklist as "the Complainant"; Elena to say which stands, and the checklist has not been changed. (2) Start the tick list, then the code reader and the whole-statement question. (3) "I would accept all eight" approved the date sentences, 2 to 8 included. (4) A date or amount tick carries to the next stage while the figures and dates are unchanged.

**Built (`9d4c69e`, not deployed):**
- A statement's payments are scored one by one. Those the reading ties to the scam are the disputed ones; every other row is listed under the approved sentence with a tick box. A tick moves the payment into the disputed list, shown by that statement. No AI call. No database change (the ticks are saved as a case answer).
- Ticks for a difference or for dates carry across stages.

**Limits:**
- Each tick is saved at once and the screen reloads; ticking many rows is slow (see C-9).
- Cases read before this build keep their one-score reading: their rows all show for ticking.
- Where the story lists payments and the ticked list differs from it, both show as differing answers. Choosing both can count a payment twice; the amount check then shows the difference.
- At the 300-call ceiling, a tick cannot be applied either.
- Not seen in a browser.

**Not yet built:** the code reader in use, the whole-statement question, the rest of 12.17, adding payments. Section 13 C-1 (protected PDFs cannot be read on this branch) is not yet checked or fixed by the agent.

### 12.30 Elena's decisions of 29 Nov, 18:52: option A in full, limits, and what moves into #121

**Option A is adopted in full.** In the Bank dispute pack and the FIDReC pack, "How the rules may apply" and the evidence checklist say "the Complainant". The Bank dispute pack's letter stays in "I". The free evaluation keeps "you". The 11 rules texts use their pack versions from the page in 12.20 inside the two packs, and today's versions in the free evaluation and on screen. This settles the difference between 12.26 and 12.27, and item 1 of 12.29.

**Into #121 (section 13):**
- **C-1, protected statements.** Elena can open both files with no password, and so can any reader. The fault is in the code: the library that cuts a PDF into parts refuses a protected file. Fixed in #121.
- **C-5, the count.** An IP address is not an amount. Recorded as a fix.
- **C-9, tick all.** Needed with the tick list. 12.29 notes that each tick reloads the screen, so one action must tick every row of a statement, or of a date range, and save once.

**Limits**
- **Payment lines: 180, everywhere the limit is 150 today** (the count before reading, the payments confirmed, the tests and the approved sentences that state the number). A case with 180 payments goes through every step, as 9.3 required for 150.
- **Files: 15.**
- **Pages (decided in 12.31):** Elena can ask a client to split a long file, so C-2 does not block. She asked whether two long files could be allowed (one of 20 pages and one of 30) with the other 13 files at 10 pages each: 180 pages at most. The reviewer's alternative, for her choice: up to 15 files, up to 30 pages in a file, and 150 pages in a case, which is today's total and needs no special cases. Not decided. The upload box sentence changes with either and needs her approval.

**Later, not now (section 14):** C-7, C-8 and C-10. For her client's case Elena will ask for the statements only, without the file of payment alerts.

### 12.31 Elena's decisions of 29 Nov, 19:01: the page rule, option A, the made-up set

- **Upload limits (replaces `MAX_DOCUMENTS = 10` and `MAX_PDF_PAGES = 15`):** up to 15 files in a case, up to 30 pages in a file, and up to 150 pages in a case. The page total is new: it is checked at upload like the other limits, and a file that would take the case over 150 pages is refused by name.
- **Upload box, approved by Elena:** "Up to 15 files and 150 pages in total. PDF, PNG or JPEG, up to 15 MB and 30 pages each." The refusal sentences of 8.2 that state 15 pages change their number to 30. A sentence for the 150-page total is still to be proposed and approved.
- **Option A confirmed again, in full** (12.30). It is final.
- **C-5, in plain words.** The product's line count wrongly takes an IP address for an amount, so sign-in lines are counted as payment lines. Elena's decision is that this fault is fixed in #121. She did not decide that an IP address counts as an amount.
- **The made-up set (13.5) is on Elena's machine** at `C:\guidebuoy-backups\page-limit-test\real-shape\` (11 PDFs, `README.txt`, `expected-values.json`), for the agent to test with now.

### 12.32 Agent report, 29 Nov (evening): Build 1 items

**Built, not deployed** (`60cd35e`, `34b2cec`):
- Option A: both packs' rules section (the 11 pack versions) and evidence checklist say "the Complainant"; the bank letter stays in "I"; the free evaluation keeps "you". The checklist's labels and examples were reworded to match and have not been seen by Elena.
- C-5: an IP address is not an amount. The made-up sign-in log now counts 0.
- Limits: 180 payment lines (sentences included), 15 files, 30 pages a file; the approved upload box.
- C-9: "Tick all" for each statement, saved once. By date range: not built.
- The code reader is connected: the processing step keeps the rows it can read; they are not sent to the AI, do not count towards 180, and all wait for a tick (none is chosen for the person).
- The statement question, with the approved words and choices.
- On the made-up set, the code reader matches the expected values on both statements: 140 money-out rows, 22,168.31; 6 card charges, 9,669.49.

**Not built:**
- **C-1.** A fork of the PDF library that removes the protection (`@cantoo/pdf-lib` 2.11.1, MIT) was tried outside the repository: both protected statements open and their cut parts hold the same text. Adding it to the project was refused by the permission check; it waits for Elena. **Until then the two protected statements still fail at processing.**
- The 150-page case total: no refusal sentence is approved. Proposed: "This file would take your case over 150 pages. Please upload only the pages that matter, as a separate file." **The upload box already states the total, which is not yet enforced.**
- The full run of the made-up set, a FIDReC pack included: it needs a deployed build.
- Browser check; adding payments; O-1, O-3, O-5, O-6, O-8, O-12.

### 12.34 Agent report, 29 Nov: Build 2 started on its own branch

Build 2 is on `fix/part-b-build2`, from `34b2cec`, so that fixes still owed to Build 1 do not land on top of it. `fix/part-b-retest` is unchanged and staging can run exactly Build 1. When Build 1 is finished, its commits are merged into the Build 2 branch.

**Built (`8eb1a74`, not deployed):** O-1 ("Differs:" in both packs, PDF and screen); O-5 (an acknowledgement stated as one, "Date not given:" on an undated entry, in both timelines); O-11 (test); O-12 (the instruction to the AI; system words are not replaced after the fact).

**Not built:** O-3, O-6, O-8, adding and editing payments, 12.5, 12.6.

**The two sentences asked about.**
- Foreign currency ("We couldn't compare the amount you lost with your payments because some are in another currency."): **not built**, and the agent has no approval of it on record. A mixed-currency case is still compared silently with nothing said.
- The older over-limit sentence for counts from the story or answers: **not built**, no approval on record. Every over-limit case shows the documents sentence, now saying 180.

**Build 1 still owes:** protected PDFs (C-1, waiting for permission to add the library) and the 150-page case rule (sentence not approved).

### 12.35 Agent report, 29 Nov: the 150-page limit; where C-1 will run

**Approved by Elena:** "This file would take your case over 150 pages. Please upload only the pages that matter, as a separate file." Tick all per statement is enough for now. Browser check and the full run of the made-up set come on her staging go. No deploy yet.

**Built (`c1c91c7`, not deployed):** the 150-page limit, checked in one selection on the screen, and on the server before storing and again after saving. An image counts as one page. No database change.

**C-1, confirmations asked for:**
- `C:\Users\dance\gb-trial` is a linked worktree of the project repository, on `fix/part-b-retest`, with the same GitHub remote. `C:\dev\guidebuoy` is a separate clone on another branch.
- The library will run in the Supabase function `evidence_processed_v2`, which names its libraries with `npm:` lines. It will be pinned there as `npm:@cantoo/pdf-lib@2.11.1`, used only to cut a customer's PDF into parts. `pnpm add -D` pins it for the tests only; the code that writes pack PDFs keeps `pdf-lib`.
- Waiting for Elena to run the command. Build 1 is not ready until C-1 is in.

### 12.36 Agent report, 29 Nov: Build 1 is ready for Elena's staging go

**Build 1: `7335f26` on `fix/part-b-retest`. Not deployed.**

**C-1 under the four conditions of 12.33:** `@cantoo/pdf-lib` pinned at 2.11.1 in `evidence_processed_v2` and in the project (added by Elena); used only to cut a customer's PDF; a made-up protected file is tested (each part holds the same pages, unprotected); a file needing a real password is refused and shows the approved "We couldn't read this file" sentence. All 11 files of the made-up set cut with the same text; the two protected statements also cut under Deno 2.1.4. The Edge function has no lock file, so the library's own four dependencies are not fixed there.

**Also built:** the foreign currency sentence on the confirm screen; the older over-limit sentence, with 180, where the count comes from the story or answers.

**To deploy:** web and worker; Edge functions `evidence_processed_v2`, `bright-function`, `run_bank_pack_v1`, `run_fidrec_pack_v1`. No database or settings change since `c098c51`.

**Not proven until staging:** nothing has been seen in a browser; the made-up set has not been run through every step; no FIDReC pack has been timed.

**Re-test notes:** use new cases. Cases processed earlier have no stored rows and are read by the AI as before.

**Build 2:** Build 1 is merged into `fix/part-b-build2` (`c0fd822`). Still to build there: O-3, O-6, O-8, adding payments, 12.5, 12.6.

### 12.37 Agent report, 29 Nov: Build 1 deployed to staging; what was not done

**Elena's go:** staging updated to `7335f26`, and the staging limits raised to 30 cases and 100 uploads a day.

**Done:** web and worker live on `7335f26`; `evidence_processed_v2` v26, `bright-function` v49, `run_bank_pack_v1` v12, `run_fidrec_pack_v1` v13. No database change. Home and pricing pages load; the web log shows a clean start; each function starts and refuses unsigned calls. Production not touched. To go back: `c098c51`.

**Not done:**
- **The limits.** Render refused both writes (403). Staging still allows 5 new cases and 20 uploads a day.
- **The browser check and the run of the made-up set,** including the FIDReC pack. The permission check refused the agent creating a test account. Build 1 has not been seen in a browser; no counts or timings exist.

**Also to know:** a limit of 30 model requests per address per hour is separate and unchanged.

### 12.38 Agent report, 29 Nov: Build 1 browser check on staging, made-up files only

**State:** web and worker on `7335f26`, redeployed after Elena saved the limits. An upload past 20 in the day was accepted, so the higher upload limit works. Render does not let the agent's key read or write these settings. Signed in by Elena; no account created. Production not touched. No code change.

**Counts:** card statement 6 payments (S$9,669.49); account statement 146 lines, 140 payments (S$22,168.31); together 146, S$31,837.80, 3 to 28 Aug 2026. These match the set's expected values. Alerts file: 143 payments read (log).

**Timings:** 3 files ready in about 2 min 25 s; free evaluation about 30 s; bank pack under 1 min; bank reply letter read in under 30 s; FIDReC pack 24 s; all 11 files (63 pages) ready in 4 min 9 s; free evaluation on them 19 s.

**Passed:** upload box wording; tick lists; date checks; "you" in the free evaluation; "I" in the bank letter; "the Complainant" in both packs' rules section and checklist; payment table.

**Faults:**
1. 14 of 146 payments marked "Not shown in a document"; checklist says 132 shown and 14 not confirmed. Free evaluation and both packs. Likely cause, from reading the code and not yet reproduced: `matchTransactions` pairs within 1% on the first candidate, not the exact one first.
2. 11 files: `extract` answers 500 ("malformed JSON"), 2 of 2 tries on that case (`4e23cbfc`). After a reload the opening questions return. The free evaluation was still made. Likely cause, not proven: reply cap of 400 tokens (`case_extraction`). The same cap is on `origin/main`; production not checked. The reported stage "00_init" is wrong for every error, because the stage is read once.
3. A one-day difference (told bank 14 or 15 Aug) is merged; both packs say 15 although the police report says 14.
4. Answers attributed to sentences that do not say them; the complaint date in the bank's letter offered as "told your bank", shown as a difference in the FIDReC checklist.
5. Two statements' payments shown as "Different answers".
6. The 3 alert-only payments are not shown.

**Smaller:** FIDReC evidence index says "your"; its duties section says no duty could be set out; "Debit card" pre-ticked from a savings statement; a partly refused upload shows both "could not be uploaded" and "All files uploaded successfully".

**Not checked:** PDF downloads; test sheet A4, A5, D to J. The set had no bank reply letter; a made-up one was added outside the repository.

### 12.39 Decisions and agent report, 29 Nov: browser check faults fixed on a branch

**Elena's decisions:** fix faults 1 and 2 of 12.38, with fault 3 (a one-day difference in dates shows as a difference), fault 5 (payments from two statements add together) and "your bank" in the FIDReC evidence list. Fault 4: propose before building. Fault 6, the pre-ticked "Debit card" and the double upload message go to Build 2. No deploy.

**Built:** `e6ca815` on `fix/part-b-browser-faults`, from `7335f26`. **Not deployed.** Each fix had a failing test first. 780 of 781 tests pass, 1 skipped; type check, project checks, build and function bundles pass.

- **1.** A payment pairs with the same amount and day before a close one.
- **2.** The case analysis no longer makes the model repeat the file names; its cap is 800; a cut-off reply says so; errors name the step that failed. The cause is inferred from the code, not read from a log. Only the 11-file run on staging proves it.
- **3.** Told the bank, told the police, written complaint and bank reply: dates must be the same day. This replaces the plus or minus one day of the design (2.2). Payment matching keeps one day, because statements carry posting dates.
- **5.** Two statements make one list. A row that both carry counts once.
- **Evidence list:** "the bank statement", "a letter or email from the bank", and so on, as in the checklist.

**Not changed:** after the case analysis fails for any reason, a reload still shows the opening questions again.

**To deploy:** web and worker; `bright-function`, `run_bank_pack_v1`, `run_fidrec_pack_v1`, `run_case_extract_v4`. No database or settings change.

### 12.40 Agent report, 29 to 30 Nov: staging runs on `7335f26` and `e6ca815`, and a second round of fixes

**Deployed:** `e6ca815` to staging on Elena's go (web, worker, `bright-function`, `run_bank_pack_v1`, `run_fidrec_pack_v1`, `run_case_extract_v4`); web and worker redeployed twice at the same commit for the raised limits. Production not touched. New cases only; nothing deleted.

**On `e6ca815`, made-up files:**
- Passed: A1 to A4, A6, A7, B1 to B3, C1, D, E1 to E3, G1 to G4, I1, J2 (pack in 31 s).
- H1, five runs: all 150 listed each time. Parts of 60, 60 and 30 lines; in four runs the second part first came back empty and was read again. Pre-listed as disputed: 90, 90, 90, 120, 150. H2 passed.
- J1: the pack failed once (`citation_missing`); "Try again" made it in 24 s.
- 11-file case: the case analysis completes. 146 payments, S$31,837.80.
- Version 2 set (13.6): confirm screen card 6, S$9,669.49, account 140, S$26,586.09; free evaluation, bank pack and FIDReC pack each 146, S$36,255.58, no "Not shown" mark.
- Failed: **F1**, the spinner stayed until a reload (the earlier "still checking" answer was shown ahead of the error). **F2**, four readings before the total passed 180 (reading starts when any file is ready).
- Not run: F3 (needs deleting). A5: its question did not appear.

**Fault 5, "the same row" in `e6ca815`:** same date, amount, currency, card digits and description (kept to 120 characters) in two different documents; within one document nothing is merged. Matching payments to documents uses date (one day), amount (1%) and card digits only. The cross-document merge does not meet 13.6 C-13 as written; Elena to decide.

**Second round, `14f2cd1` on `fix/part-b-round2`, not deployed:** fault 4 (all three parts); F1; the bank pack's column order on screen; page footer joined to a payee; PDF heading overlap; FIDReC title turned into a sentence. 790 of 791 tests pass, 1 skipped; type check, project checks, build and function bundles pass. To deploy: web, worker, `evidence_processed_v2`, `bright-function`, `run_bank_pack_v1`, `run_fidrec_pack_v1`.

**Open:** F2 (a change to when reading starts); "You told us" in the FIDReC pack (new sentence needs approval); internal words such as "claimant-only information" in the FIDReC text; the loss called not documented although the statements total it; the intermittent pack failure; 13.6 C-13; Build 2 items (alert-only payments, "Debit card" pre-ticked, the double upload message).

### 12.41 Elena's decisions of 30 Nov on the staging run, built in `d7cb098` (not deployed)

**Decisions:**
- F2: reading stays as it is. The test is "no reading starts after the total passes the limit".
- Identical rows in two documents: keep counting once, as built. The reviewer will correct 13.6.
- "The Complainant states the final reply is dated [date]." is approved. It is used before and after the six months end, in place of both "You told us" sentences.
- "claimant-only information" and the other internal words are replaced in the FIDReC text: "stated by the complainant, with no document", "stated by the complainant", "text", "evidence index", "confirmed account". The new sentences were sent to Elena to see.
- AI-read statements: nothing is pre-listed as disputed. The person ticks, with "Tick all". This replaces the row-by-row score of 12.3.
- A pack that fails its check is tried once more before a failure is shown. Not for documents that are too long.
- F3 may remove files in that test case only.

**H1, from the function log** (cases `26536c1c`, `1a66fd89`, `4b124678`, `06d91840`, part 2 of 3, 60 payment lines): each first answer ended with status "completed" and no stop reason; 195, 334, 316 and 334 output tokens (785, 1176, 1158 and 1176 characters). Each second reading returned 60. So the answers were not cut off: the model returned a complete answer that listed no payments. Why it did so is not established. The earlier "150 read, none shown" (case `a03899a4`) did not recur and its cause is not established.

**A5:** the method question is asked only for statement payments with no clear method. Every row of the made-up set names its method, so it was not due.

**Checks on `d7cb098`:** 794 of 795 tests pass, 1 skipped; type check, project checks, build and function bundles pass.

**Open:** the loss called not documented although the statements total it; Build 2 items. The whole sheet runs again after Elena's staging go.

### 12.42 Elena's second decisions of 30 Nov, built in `06ff102` (not deployed)

**Decisions:**
- "the confirmed facts", not "the confirmed account", everywhere.
- Both packs write "the Complainant" with a capital C, headings included.
- With nothing pre-listed, the tick list says "These payments are in your statement. Tick the ones that are part of this dispute." Where a payment is already listed from the story or another document, the earlier "also" sentence stays.
- The internal-words instruction applies to the bank pack too. The bank pack is a first-person letter that refuses "the complainant", so it says "stated by me, with no document" and "stated by me". Elena to see these.
- Both time-limit sentences approved.

**Found while building:** a document counted only on the person's word was described in the FIDReC text by its kind ("the police report"), because the label already had the capital C. Fixed.

**The four empty H1 answers:** their text cannot be read from our side. The log keeps only status, stop reason and size, and a failed first answer is not saved. The web app does not set `store` on its OpenAI calls, so OpenAI's default applies and the answers are likely in the OpenAI project's Logs. The same default means document text from real cases is likely kept there too; the privacy policy does not say so. Elena to decide.

**Checks on `06ff102`:** 798 of 799 tests pass, 1 skipped; type check, project checks, build and function bundles pass. To deploy: web, worker, `evidence_processed_v2`, `bright-function`, `run_bank_pack_v1`, `run_fidrec_pack_v1`. No database or settings change.

**To add to the run after the deploy:** a made-up statement whose rows name no method (A5); what the confirm screen shows when no payment is ticked.

### 12.43 Agent report, 30 Nov, night: run on staging `06ff102`; Build 1 did not pass

**Deployed** on Elena's go: web, worker, `evidence_processed_v2`, `bright-function`, `run_bank_pack_v1`, `run_fidrec_pack_v1`. Production not touched. New cases only; files removed in the F3 case only. Run 01:11 to 02:31 Singapore time.

**Passed** (case IDs, first eight characters): A1 to A4, A6, A7, B1 to B3 (`c6db8326`, version 2: 146, S$36,255.58; also version 1, `6b7f6bc3`); C1 (`fe6ca467`, 11 files, 146); D1, D2 (`fabeb85d`); E1 to E3 (`0c020c51`, `f67a5e53`, `107b8f0c`); F1 to F3 (`0de67548`); G1 to G4 (`b66792a3`, `f275c2e2`, `3319cb4e`); H1, H2 (`3727cd20`, one run); J1 23 s (`a02fd2f6`); J2 29 s (`f3b3747c`); A5 (`c14c9f53`).

**Failed: I1** (`06255370`). Part 7 of 8 read both payments; they were then neither listed nor offered, with no message. Cause: a document read in parts took its kind from part one alone, and part one held only notes. Probably also the cause of "150 read, none shown" on `7335f26` (not proved).

**Also found:** the v2 bank letter said "The confirmed payment information records".

**Observed, not changed:**
- With no payment ticked, the confirm screen says "Everything is confirmed." and Continue is on; it says nothing about payments.
- "Amount lost": the confirmed figure stays ticked when the card is reopened, so "Something else" adds to it.
- After the method question is answered, the statement table keeps "Not known"; the disputed table is right.

**Fixed in `aa73215` on `fix/part-b-round3`, not deployed**, failing tests first: a later part that names a statement, or the file's heading over payment lines, decides the kind; "confirmed payment information" reads "the confirmed facts". 801 of 802 tests pass, 1 skipped; type check, project checks, build and bundles pass. To deploy: web, worker, `bright-function`, `run_bank_pack_v1`, `run_fidrec_pack_v1`.

**Build 2 not started** (Build 1 did not pass).

**The update branch** (`feat/fidrec-update` at `f87abd8`, assessed in a throwaway copy with no remote; nothing pushed):
- As it stands: 988 tests, 980 pass, 8 skipped, 0 fail; type check, project checks and build pass. No gate run and no staging run.
- Trial merge of `fix/part-b-round3`: 12 files conflict, 34 blocks. Facts functions 6 (`bank-pack`, `extraction`, `fidrec-pack`, `free-sections`, `index`, `reconcile`), `lib/server/facts` 4 (`run-reconcile`, `facts-service`, both pack PDFs), the two pack functions 2. Tests of the merged result not run.
- `main` is not in the update branch (34 commits). Migrations: 7 on the update, 2 on Build 1, no file in common; order against production not checked.
- Section 6: CR-1 is merged there (#123), behind `FIDREC_UPDATE_SECTIONS_ENABLED`. Not verified or open: verified sources and the Sources line (R-10, PB-7); R-8 and PB-8; the new citations in the clause-key lists (after `main` is merged); the standards confirmations that wait for the section 3.2 wording. Whole-document reading arrives with the merge.
- 13.3: more document kinds (bank alert, device or login log) are not in the reading; C-7, C-8, C-10 (asking on the confirm screen) open. C-2, C-3, C-6, C-9, C-12 are covered by Build 1.
- Section 14 (L-1 to L-3): after both releases.

### 12.44 Elena's decisions of 30 Nov, 09:38

**Where payments come from: closed by design.** A payment is read only from a bank or card statement, and later from screenshots of payment alerts (section 14, L-1 and L-2). Every other document, such as a police report or a bank letter, repeats what those two hold, so payments are not taken from them and nothing has to be offered from them on the confirm screen. The reviewer's proposal of 30 Nov, that any payment read from any document be offered for ticking, is not adopted. What matters is that a statement is recognised as a statement and read in full; the I1 fix in `aa73215` serves that and stays. The three alert-only payments of 12.38 fault 6 are closed with this decision until L-1 is built.

**Decided**
- "Amount lost": a correction replaces the earlier figure. It does not add to it.
- Nothing ticked: Continue stays off until the person ticks a payment or chooses "I'm not sure". Approved sentence: "You have not ticked any payment. Tick the payments that are part of this dispute, or choose 'I'm not sure'."
- A file that no part calls a statement takes its kind from its heading: agreed.
- These two fixes, and the statement table that still says "Not known" after the method question is answered, go into Build 2. They are listed as known faults on the walkthrough sheet.

**Order of work from here**
1. `aa73215` goes on staging on Elena's go. The agent checks I1 and one statement case there, and Elena starts her walkthrough of Build 1. No full run of the sheet is repeated for this change.
2. Build 2 starts at once, on its own branch.
3. In parallel, `feat/fidrec-update` is prepared so it can follow #121 without delay: the Build 1 line and the 34 commits from `main` are merged into a branch off it, every conflict is resolved (12 files, 34 places at the count of 12.43), and the tests, type check and build are run. Nothing is pushed to `feat/fidrec-update` itself; Elena merges the pull request. Where both sides changed a sentence, the wording approved in this file stands, and the update's own features (the police investigation section, verified sources) are kept. Anything unclear is listed for Elena, not guessed.

### 12.45 Agent report, 30 Nov: Build 2, first part (branch `fix/part-b-build2`, not deployed)

Build 1 (`aa73215`) is merged into the Build 2 branch with no conflicts. Each change below had a failing test first. 828 of 830 tests pass, 2 skipped; type check, project checks, build and function bundles pass. Nothing has been seen in a browser, and the browser tests have not run.

**Built:**
- `store: false` on every OpenAI generation request. Embedding requests have no such setting. OpenAI's separate abuse-monitoring log is not turned off by it.
- Rows are compared across documents on the whole description (13.6 C-13).
- The statement table shows the method once the question is answered.
- A corrected amount lost replaces the earlier figure.
- With no payment listed or ticked, Continue is off until the person ticks one or chooses "I'm not sure"; the server refuses too.
- A debit card is taken only from words that name one. The success box is not shown beside a refused file.
- 12.17 O-3 (packs name each unlisted payment, as a difference) and O-8 (a statement already read is not asked for again). O-1, O-5, O-11 and O-12 were built earlier. A test now holds 12.5.

**Limits, for Elena:**
- Where the AI read a statement, rows are compared on the payee as the AI gave it. A reference it leaves out cannot be compared.
- "Nothing ticked" applies where no payment is listed beforehand. Where the story or another source already lists one, ticking stays optional.
- The code still takes payments from a police report or a bank letter into the comparison. 12.44 says payments are not taken from them. Not changed: it would alter which payments are shown by a document.

**Not built:**
- O-6: "The money was taken from [account]." does not say what words fill the gap.
- Adding and editing payments: no wording yet.
- 12.6: needs a browser run to build safely.

**To deploy, when Elena says:** web, worker, `bright-function`, `run_bank_pack_v1`, `run_fidrec_pack_v1`, `run_case_extract_v4`, `run_case_decision_v1`, `run_report_selfserve_v1`. No database or settings change.

### 12.46 Elena's decisions of 30 Nov on 12.45; `aa73215` on staging

**Decided**
- Payments are not taken from a police report, a bank letter or any document that is not a statement. Only the payments list: those documents still supply their other facts. A case with no statement then says no document shows the payments; that is correct.
- "The money was taken from [account]." Bank pack: "my bank account", "my credit card", "my debit card", "my e-wallet or payment app". FIDReC pack: "the Complainant's …".
- Adding and editing payments moves to after the update (14, L-4). Not built now.
- Build 2 is then: the two items above, 12.6, and a browser check of all of Build 2 once staging is free.

**Staging:** `aa73215` deployed on Elena's go (web, worker, `bright-function`, `run_bank_pack_v1`, `run_fidrec_pack_v1`). I1 passed (`a1410d01`: both payments listed for ticking). One statement case passed (`f0f07478`: 146 payments, S$36,255.58, nothing pre-ticked, free evaluation 146 rows). Elena starts her walkthrough of Build 1. To go back: `06ff102`.

### 12.47 Elena's change of plan of 30 Nov: one build, one walkthrough; the build for it

**Decided:** no walkthrough on `aa73215`. Build 2 is finished and merged into `release/part-b-fixes`, so staging will carry the head of #121. After Elena's staging go for that commit: finish and check 12.6 in the browser, run the whole sheet A to J, the version 2 set, the 11-file case and every Build 2 change, and update the walkthrough sheet. No redeploy without her go. She then does one walkthrough, which is also her formal re-test; no gate run starts while she is testing. After it, three gate runs in a row on that same commit, no retries, with the expected failures told beforehand. Production is a separate decision.

**The commit: `ec84f58`** on `release/part-b-fixes`. Its files are identical to `fix/part-b-build2` at `800d3d9`. In it, since `aa73215`: `store: false`; rows compared on the whole description; the statement table shows the method; a corrected amount replaces; nothing ticked blocks Continue; debit card only when named; no success box beside a refused file; "Differs:", the acknowledgement and "Date not given" (O-1, O-5), O-12; O-3; O-8; payments from statements only (12.44); the account sentence in both packs (O-6); 12.6. Not in it: adding and editing payments (14, L-4).

**12.6 as built, not yet seen in a browser:** a pack button with any case opens "My cases"; choosing a case with a story, no free evaluation and no pack returns to its step with no pack card; the finished results offer the packs; a case that has the bank pack keeps its FIDReC offer. A finished case or "Add a new case" is as in 10.1.

**To deploy:** web, worker, `bright-function`, `run_bank_pack_v1`, `run_fidrec_pack_v1`, `run_case_extract_v4`, `run_case_decision_v1`, `run_report_selfserve_v1`. No database or settings change on staging. To go back: `aa73215`. For production later: two migrations are not on `main` (`pack_first_cases`, `fidrec_sold_upfront`).

### 12.48 Run on `ec84f58` (30 Nov), Elena's decisions on it, and the next build

**Deployed** on Elena's go: web, worker and six functions. **Passed** (case IDs): "My cases" (pack buttons, unfinished, finished, new, bank-pack case on to FIDReC); A1 to A4, A6, A7, B1's account sentence (`7e270fef`); C1 (`274393c2`); D1, D2 (`a3d0a064`); E1 to E3 (`d622fc99`, `1f57b82c`, `d1b1988c`); A5 with the statement table, and O-3 (`d622fc99`); G1, G2 (`d1b1988c`).

**Failed: B1 and B2.** Both packs' text said there was no document for the total loss while their checklists said the statements showed it. Both also used "payment records".

**Found:** a file with payment lines that is not treated as a statement was passed over with no message (`1f57b82c`).

**Not yet run:** B3 (the agent chose "Phone call" as the contact on that case), F1 to F3, G3, G4, H1, H2, I1, J1, J2. The staging case limit is a rolling 24 hours and stopped new cases; Elena has saved higher limits, to take effect with the next deploy.

**Elena's decisions:** an unfinished evaluation returns to its step and the finished one offers both packs: as built. Account words: "my investment account", "another account of mine", and in the FIDReC pack "another account of the Complainant's". Notice on the confirm screen: "[file name] has lines that look like payments. We did not read them as payments because it does not look like a bank or card statement. If it is one, please upload the statement as downloaded from your bank."

**Built and merged:** `c20d89d` on `release/part-b-fixes` (from `fix/part-b-round4`, `5adc8d8`): the two faults, the account words and the notice. The notice names a file with two or more payment lines (one line, such as a letter naming a refund, does not). To deploy: web, worker, `bright-function`, `run_bank_pack_v1`, `run_fidrec_pack_v1`. No database or settings change. To go back: `ec84f58`.

**After the deploy:** run the rest of the sheet and recheck B1, B2 and B3, B3 with a message or email as the contact.

### 12.49 `c20d89d` on staging (30 Nov): B rechecked; a known limit of this release

**Known limit of this release (Elena, 30 Nov): alert screenshots are passed over without a message.** The notice for payment lines not taken names a file only where the text read from it has two or more lines holding both a date and an amount. The made-up alerts file (image pages) gives no such line, so it is not named, and nothing on the screen says its alerts were not used. Closed in the FIDReC update by U-12 (15.3). No new wording in #121.

**Decided:** "…in light of the reported phishing and the payment records" stays: ordinary wording, not the label.

**On `c20d89d`:** B1, B2 and B3 passed (`274393c2`: SMS contact; account payments "The SRF applies to this type of scam", card payments "Card rules apply, not the SRF"; no "no document" for the total). The notice passed on the two made-up letters (`1f57b82c`). The web service is restarted on the same commit, on Elena's go, to apply the raised limits.

### 12.50 Agent report, 30 Nov: the rest of the run on `c20d89d`; walkthrough may start

Web restarted on the same commit on Elena's go (13:42) for the raised limits; nothing else deployed. No step was retried.

**Passed:** F1 to F3 (`2e098a74`; no reading after 05:43:53 UTC); G3, G4 (`6098e4aa`); H1, H2 (`dabcb130`, 150 payments, S$7,372.50); I1 (`c1255db2`); J1, 31 s (`c26b8d30`); J2, 35 s (`d92baae0`). With 12.49: B1 to B3 and the notice. Passed on `ec84f58` and not repeated: A, C1, D, E, G1, G2, A5, O-3, "My cases" (12.48).

**Observed, not changed:** a free evaluation can say "You told us that you say your total loss was…" where the total has no document (`dabcb130`). A police report's stated amounts can show as a differing "amount lost" although its payments are not taken (`d622fc99`).

The walkthrough sheet is rewritten for `c20d89d`. Elena's walkthrough is also her formal re-test; no gate run while she tests. The expected gate failures are told before any gate run.

### 12.51 The evaluation sentence before the walkthrough; gate forecast (30 Nov)

**Decided by Elena:** fix the garbled sentence before her walkthrough. Approved wording: "You told us your total loss was [amount]. No document you uploaded shows this total."

**Built and merged:** `d7346cf` on `release/part-b-fixes` (from `fix/part-b-round5`, `ec3d3c4`). Cause: the model's instructions offered "you say" and also required "You told us that". The server now writes the two sentences; one that also gives a date or another amount is left as written. Not yet deployed. To deploy: web, worker, `bright-function`, `run_bank_pack_v1`, `run_fidrec_pack_v1`. To go back: `c20d89d`.

**Checks:** 865 of 867 tests pass, 2 skipped; type check, project checks, build, bundles; pull request checks. Run locally without staging on `d7346cf`: public browser lane 528 passed, 8 skipped, 0 failed; synthetic lane 24 passed.

**Gate forecast (no gate run on staging until Elena says).** Expected to pass: public, synthetic, preview handshakes. At risk, all in the signed-in lane, which cannot run without staging: the `layer3Tier2` fixture screen (failed in four browsers in both runs of 27 Nov; the test changed since, never proven); the "one case" pack-button test (rewritten for 12.6, never run); the paid and evaluation journeys (statement payments are no longer listed automatically, no run has covered that); "the free evaluation, then the FIDReC pack" (timed out once on 27 Nov). The changed helper step is not expected to run, as the test story names its payment. The agent recommends one gate run after the deploy and before the walkthrough; Elena to decide.

### 12.52 d7346cf on staging; gate run 46373630433 failed (30 Nov)

**Deployed** on Elena's go: web, worker, `bright-function`, `run_bank_pack_v1`, `run_fidrec_pack_v1`; no migration. The new total-loss sentence read as approved on case `0d959d73`. To go back: `c20d89d`.

**Gate** (one run, no retries): install, type/build/contracts, migrations, public (528 passed, 8 skipped), synthetic (24) and preview (3 passed, 6 skipped) lanes passed. Signed-in lane: 84 passed, 30 failed, 75 skipped, 75 not reached when the 60-minute job limit cancelled it (9 desktop, all 66 phone Safari). It does not count towards the three runs.

**The 30 failures.** (a) 22: seeded and disposable test cases answer only the first journey question; since 28 Nov the police answer marks the questions as done, so they show "Where are you with your bank?" (18 state fixtures, 2 refresh tests, 2 fallback-notice tests). Read from code, not seen on screen. (b) 4: pack-first purchase tests expect the documents step straight after the story; the 28 Nov questions come first. (c) 1: "no case" pack buttons: the first press creates an empty case, so under 12.6 the next goes to My cases (probable). (d) 1, unexplained: FIDReC pack bought first, intake form did not appear after the journey questions. (e) 1, unexplained: FIDReC button not pressable after Back from Stripe. (f) 1, unexplained: removing the only document did not reopen the confirmed facts within 6 minutes.

**Forecast (12.51) was wrong:** it missed (a) and (b); the 28 Nov changes had not been through any gate run.

### 12.53 Abandoned direct checkout (Elena, 30 Nov); hand tests of the unexplained failures

**Decision (Elena).** A case is valid if it has a story or a payment. A record with neither is a shell: (1) hidden: not shown in My cases and does not trigger the "go to My cases" rule; (2) reused: a new checkout by the same person uses the existing shell, never a second one; (3) not deleted in #121, because a Stripe page can still be paid for up to 24 hours. A clean-up job for shells older than 7 days is a later item needing her go.

**Confirmed on staging (`d7346cf`).** Leaving bank checkout left case `93d3d3c3`, shown as "Waiting for your story"; the FIDReC button then opened My cases; a second checkout reused the same record.

**Hand tests of 12.52 (d)-(f).** (d) a real fault: for about 1 s a paid FIDReC case shows the six-question screen before the four-question one; Continue pressed then is refused (cases `419e4f1d`, `93d3d3c3`). (e) not reproduced in 8 tries (case `103ddb93`, and `888be8c3` once). (f) not reproduced: facts reopened after 4 s (case `888be8c3`); cause of the gate failure not established.

**On branch `fix/part-b-round6` (not deployed).** The (d) fix; the shell rule (only records opened by a pack button can be shells; a payment means paid, partly refunded, refunded or disputed); test data and tests brought up to the 28 and 29 Nov changes.

### 12.54 a6e3da8 web on staging; hand checks; check c failed, so no gate run (1 Dec)

**Decisions (Elena).** Release and deploy 9d3dfe2 (web only, no migration). Refresh the saved test cases if the script touches only the gate's own cases and its three test accounts. Raise the signed-in job limit to 90 minutes. Hand checks a, b, c before one gate run; if the paid case is missing in c, stop.

**Done.** release/part-b-fixes = a6e3da8 (head of draft #121; adds only the 90-minute limit to 9d3dfe2). Staging web a6e3da8; staging worker still d7346cf. Automatic checks on a6e3da8 passed. Rollback for staging web: d7346cf.

**a. Question screen: passed** (case 06e2e49d). After the story, 5 reloads and 1 slow load: "Loading your case", then the four questions. The long screen never drew.

**b. Abandoned checkout, then FIDReC button: passed** (case 06e2e49d). Both My cases views showed "No saved cases yet"; the button opened the FIDReC offer.

**c. Paid direct checkout: failed** (case ed68cc5f). While the purchase is still pending, My cases from the menu shows "No saved cases yet" with no message; the return address shows "Confirming your payment" above "No saved cases yet". In the live payment the case appeared about 2.5 s after Pay and Stripe returned the customer at 6.7 s with "Payment received" and the case, so this customer did not see it. A late or lost confirmation would show it. Cause: the shell rule (505aea0) cannot tell a pending payment that Stripe has taken from a checkout that was left.

**Proposed, not built.** Where a record has no story and a pending purchase, ask Stripe whether that checkout was paid; if paid, or if Stripe cannot be asked, treat it as a case. Abandoned checkouts stay hidden. No new customer wording.

**Saved test cases.** Condition checked and dry run rolled back: 38 saved cases, all owned by the three test accounts; other cases (559), documents (693), purchases (189) and account plans (445) unchanged. Not applied: held with the gate run.

**Open.** The gate also needs the worker on the commit under test (needs a go; no worker code changed). The three saved sign-ins end 1 Dec 23:59 SGT.

### 12.55 Pending paid checkout: the fix on a branch (1 Dec)

**Decisions (Elena).** Build the fix, failing test first; show before any deploy. First answer whether a shown case works as paid; if not, the fix also records the payment when Stripe confirms it. The next deploy covers web and worker on one commit, no migration. Refresh the three saved sign-ins just before the gate run. Then: hand checks a, b, c; apply the saved test case refresh; one gate run, no retries; walkthrough after it.

**Answer (from code).** No. Access is granted only when the payment is recorded. A shown but unrecorded case would stay locked; buying again would reopen the finished Stripe checkout, and after about 24 hours end in an error. A second charge on that record is not reachable (the new checkout is expired before it is offered).

**Built.** fix/part-b-round7 cff6714, from a6e3da8; not deployed. For a case without a story, My cases, the pack step and the story page ask Stripe about a pending checkout: paid, recorded as the webhook records it; not paid, hidden; Stripe unreachable, shown. 5-second limit, no retry. Webhook database calls moved unchanged to lib/payments/stripe-fulfilment.ts. Web only: no migration, no function, no new customer wording. Type check, build, project checks and 884 tests (883 pass, 1 skipped). Not run against Stripe or a running app.

**Not covered.** A case that already has a story, bought from its case page, whose confirmation is lost: it stays locked, as before this release. A lost confirmation cannot be produced on staging without switching off the sandbox webhook.

### 12.56 cff6714 approved; go for web and worker on staging; later items (1 Dec)

**Decisions (Elena).** The reviewer read cff6714: the moved payment code is unchanged and the fix records through the same checked path. Approved. Merge it into the release branch; deploy web and worker on that commit; no migration. The staging (sandbox) Stripe webhook may be switched off for a few minutes for check c, and must be confirmed on before the gate run. Then: checks a, b, c; new sign-ins; saved test case refresh; one gate run, no retries; stop if any check fails; walkthrough after the run.

**Later items, after this release (each needs her go).**
1. A case that already has a story, bought from its case page, stays locked if its payment confirmation is lost.
2. Stop asking Stripe about a shell once its checkout has expired.

### 12.57 cb07979 on staging (web and worker); checks a, b, c passed; gate run started (1 Dec)

**Staging.** release/part-b-fixes = cb07979 (files identical to cff6714), on web and worker. No migration. Automatic checks on it passed. To undo: redeploy both at d7346cf (web ran a6e3da8 briefly).

**a (case 33a9924c): passed.** After the story, 5 reloads and 1 slow load, every draw showed the four items.
**b (case 33a9924c): passed.** Abandoned bank checkout left "No saved cases yet"; the FIDReC button opened the S$188 offer.
**c: passed, with the sandbox webhook off from 01:28:27 to 01:29:28 SGT.** Case 5750a0fc (return page never loaded): My cases showed the case, bank pack owned, and the bank button went to My cases, not to payment. Case bb8ba8d9 (normal return): "Payment received" with the case, bank pack owned. Both payments recorded by the new check, none by a webhook. Webhook confirmed on before the gate run.

**Sign-ins.** The three secrets replaced; sessions end 8 Dec about 01:30 SGT. Local copies removed.
**Saved test cases.** Applied: 38 recreated, all owned by the three test accounts; other cases (564), documents (693), purchases (196) and account plans (450) unchanged. The two fixture secrets updated.

**Gate.** One run, no retries: 46474529377 on cb07979, started 01:32 SGT. Result to follow.

### 12.58 Gate run 46474529377 on cb07979 failed: causes (1 Dec)

**Run.** One run, no retries, 01:32 to 02:23 SGT (17:32 to 18:23 UTC 30 Nov). 151 passed, 2 failed, 111 skipped by the tests' own rules. Signed-in tests 40 minutes, iPhone Safari included. Both failures on desktop (chromium-1440).

**Decision (Elena).** Find both causes first: no rerun, fix or deploy. A new gate run only after the cause is found, fixed and recorded, and on her word. A cause in the code is shown as a fix on a branch first.

**1. FIDReC pack bought first (case 838ad5fa).** Cause: test data. The test dates the written complaint 60 days before today and its story dates the payment 3 October 2026; on this run the complaint fell on 2 October, a day before the payment. The app asked the person to confirm the two dates (12.19, 12.24). The test helper does not tick date boxes, so the confirm button stayed off. Three documents ready by 18:10:53; last reading done 18:11:06; last question answered 18:11:26; test gave up 18:12:06. Applying the app's rules to the stored answers: no open question, one block, the date box, which can be ticked. Not retried in a browser: the test removes its account. The test would pass from 2 December only because of the calendar.

**2. Document upload (case 9fff34ef).** Cause: test data. The test uploads a blank 1x1 image. Since 99bcf8f (27 Nov) an empty reading is a failed reading. Three attempts failed (document_part_abbreviated) at 18:16:18, :28 and :38; the document could not reach Ready; test gave up 18:18:22 and removed its records. First desktop run of this test since that rule.

**Shared cause: none.** Both are older test data meeting newer rules.

**Worker.** Built and started once at 17:22:37 on cb07979; no restart. During the run 16 jobs started, 13 completed, 3 failed (the three above).
**Handshake step.** Skipped because the step before it failed (it has no run-always condition). The worker version and end-to-end handshake are therefore not checked.
**AI limit.** No usage-limit refusal in the web log (17:15 to 18:30 UTC). The 12 refusals logged are the checkout tests' deliberate bad requests. 113 model calls in the hour to 18:23, all succeeded, none rate-limited, all during the signed-in tests; the hand checks made none. The limit itself counts requests per internet address, is not logged per request, and its staging value cannot be read with the deploy key.

**Seen while looking (not a cause, not changed).** When a date box or the amount box is the only thing left, the confirm step still says "Everything is confirmed." and gives no reason under the disabled button (read from the code).

**Proposed, not done.** Tests only: date the complaint 45 days ago, and upload a synthetic image with readable text.

### 12.59 Fixes for 12.58 on a branch (1 Dec)

**Decisions (Elena).** Fix the two tests on a branch: the complaint date set relative to the payment date, and a made-up image with readable text. Fix the confirm step, failing test first: it must not say "Everything is confirmed." while a date or amount tick is outstanding; beside the greyed-out button: "Tick the box above to continue." (approved). Show the branch before any deploy, then one gate run, no retries.

**Built.** fix/part-b-round8, from cb07979; not deployed. Web and browser tests only: no migration, no function. Each outstanding box counts as a fact left to check, so the header reads "1 fact left to check." (or "2 facts ...") in place of "Everything is confirmed.". A date that must be corrected counts too and has no tick line. The complaint is dated five days after the payment; the final reply stays ten days before the run.

**Checked.** Failing tests first (the date test showed the gate's date pair 6). Type check, build, project checks, 891 tests (1 skipped). Confirm step in a locally served app with made-up facts: date box, amount box, both, a date to be corrected, nothing outstanding. The new picture reached Ready on staging in 20 s (case db4c4990). Not checked: the confirm step on staging with a real case; the browser tests themselves.

### 12.60 b8c632f on staging; confirm step checked; gate run started (1 Dec)

**Decisions (Elena).** Approved: "1 fact left to check." / "2 facts left to check."; "Tick the boxes above to continue." for more than one unticked box; "Correct the date above to continue." for a date that must be corrected; "Tick the box above to continue.". Then: merge, deploy web and worker, check the confirm step on staging in all three states, refresh the saved test cases, one gate run, no retries. Settings file left as it is until #121 is in production.

**Staging.** release/part-b-fixes = b8c632f on web and worker. No migration, no function. To undo: redeploy both at cb07979.

**Confirm step on staging (case e58e9891, free evaluation, no documents).** Date to be corrected plus one unticked box: "2 facts left to check.", "Correct the date above to continue.". After correcting it, two boxes: "2 facts left to check.", "Tick the boxes above to continue.". One ticked: "1 fact left to check.", "Tick the box above to continue.". Both ticked: "Everything is confirmed.", button on, confirmation accepted (HTTP 200).

**Saved test cases.** Refreshed: 38 recreated, all owned by the three test accounts; other cases (583), documents (705), purchases (206) and account plans (468) unchanged; the two fixture secrets updated. Saved sign-ins not replaced: valid to 8 Dec.

**Note (second session, reported by Elena).** The backend-design plugin's 112 automatic checks achieved nothing: its warnings never reach the agent.

**Gate.** One run, no retries: 46598761724 on b8c632f, started 15:29 SGT. Result to follow.

### 12.61 Gate run 46598761724 on b8c632f passed (1 Dec)

One run, no retries, 15:29 to 16:18 SGT. Every job passed. Signed-in tests: 153 passed, 0 failed, 111 skipped by their own rules, 36 minutes, iPhone Safari included; both failures of 12.58 passed. Staging handshake: 5 passed, 1 skipped (email: staging has no test inbox). Public tests 528 passed, 8 skipped; simulated-provider 24 passed. Sandbox webhook on; web and worker on b8c632f.

Walkthrough sheet updated for b8c632f. No gate run while Elena tests. Open: how many of the three runs after the walkthrough this run counts as; the saved test cases need refreshing before each further run; saved sign-ins valid to 8 Dec. Production is a separate decision.

### 12.62 `fix/out-of-scope-story`: a failing test, its cause, and the checks before a gate (2 Dec)

The branch is `fix/out-of-scope-story`, built on `feat/fidrec-update`. It is not merged and not deployed. Nothing here touches `b8c632f`.

**The first-run failure.** In the first full run of the public tests on 1 Dec (commit `56b5db2`), one iPhone Safari test failed: "No on a recorded story" did not reach the stop screen. The same run also had one browser that failed to start. It passed in three runs on its own and in a second full run, so it was not explained that day.

**Elena's checks of 2 Dec, and what they found**

1. **The test, 20 times on its own.** 20 of 20 passed on `56b5db2`. The machine was not idle: CPU was between 43% and 100% throughout, from other programs on the PC, and could not be cleared without closing Elena's other work. So this ran under load.
2. **The full public set, five times in a row, on `56b5db2`.** Four runs passed with 548 tests each. One run (the third) failed one test: "Yes carries on to sign-up", iPhone Safari, the question card still showing 30 seconds after the tap.
3. **Cause, found from the trace.** The page scrolls smoothly (`scroll-behavior: smooth` in `app/globals.css`), and the question card brought its heading into view with that animation. For about a second after the card appeared, the Yes and No buttons were still moving, so a tap could miss. A new test measured the button's top edge over 1.5 seconds: it moved from 82 to 148 pixels in iPhone Safari in 3 of 3 runs, and held still in Chromium. The failing test and the earlier "No on a recorded story" failure are the same fault.
4. **Fix, commit `5aa9e42`.** The card is scrolled into place instantly, before it is painted, with room under the header. The test "the question holds still from the moment it shows" failed before the fix and passes after, in all four browser sizes.
5. **After the fix.** The two question tests 20 times each in iPhone Safari: 40 of 40 passed. The full public set five times: 552 passed, 8 skipped, none failed, in every run. The machine was again under load (CPU 79% to 100% at the start of each run). Contract tests: 1,500 passed, 8 skipped, none failed.

**The paid check, against a real database.** A copy of the branch was built wired to the staging database and sign-in (Clerk development), with only the settings it needs. It asked `/api/story-question` as real staging test accounts, with the database's own access rules:

| Account's situation | Answer |
|---|---|
| Not signed in | asked |
| A case waiting for its story, with a paid purchase (`user_3Mpq9UC…`) | not asked |
| Nothing waiting (`user_3MsHGPM…`) | asked |
| A case waiting, checkout left unpaid (the same account, after the waiting case `09f9804c` was made through the pack route) | asked |

The waiting case `09f9804c` was left on staging, on that test account. Nothing was deleted. The copy of the staging service key and the sign-in tickets used for this were removed afterwards.

**The signed-in tests: not run.** They drive the deployed staging app, so the branch would first have to be on staging, with its web and worker. That is not done, for three reasons: nothing is deployed without Elena's word; staging holds `b8c632f` for her walkthrough; and the branch is built on the FIDReC update, whose seven migrations are not on staging. The run waits for the update to be on staging, then the gate's signed-in job runs with the branch, including `pack-first.spec.ts`, which this branch changed.

### 12.63 Elena's walkthrough of `b8c632f` finished; no blocker (7 Dec)

Staging, Stripe test mode, made-up cases. Elena found no blocker. Every step done; the ones below are with a note. The rest passed as expected.

| Step | Result | Note |
|---|---|---|
| A1 | passed | Upload fast; reading about a minute |
| A3 | passed | No debit card option because the files show only credit card and savings account payments: correct |
| A7 | passed | The same date confirmation shown three times: already L-9. The tick boxes are slow and freeze: L-17. The pack button wording: L-19 |
| B1 | passed | Stripe checkout took 10 to 15 s to load (B2 loaded at once): L-20 |
| B3 | passed | "No duty could be set out from the matched rule clauses and the documents." printed: see the answers below |
| D3 | passed on retry | After changing the amount lost and confirming, "We couldn't produce a reliable evaluation from these facts"; the earlier evaluation stayed; the retry worked. See the answers below |
| F1, F2 | **failed, not a blocker** | Every file was read before the 180-line message; the screen showed payment lines, then switched to the message: L-18 |
| F3 | passed | Same flicker after removing a file: L-18 |
| H2 | passed | Back on the confirm screen, there is no documents section to change the files: L-21 |
| J2 | passed | 150 pages uploaded in 6½ minutes; the case generated in 22 s |
| K2 | passed | Works; choosing the disputed payments from a full statement needs more polish and stricter logic: L-22 |
| M3, M4 | passed | "Payment cancelled" offers "Back to free draft" only after a bank pack, and no way back after a FIDReC pack: L-23. M4: a new case then failed its fact check (the spend limit, below) |
| N3 | passed | "Where are you with your bank" shown twice for the FIDReC pack: L-24 |
| N4 | passed | One fact check failed (the spend limit, below) |

**Answers from the records (agent, 7 Dec; counts and IDs only):**

1. **M4 and N4: OpenAI's spend limit.** Staging cases `9b0d2207` (6 Dec 23:44–23:45 SGT, 4 tries) and `8f5a86f8` (7 Dec 00:11, 3 tries). From 23:20 SGT every OpenAI call returned 429 `organization_spend_limit_exceeded`. Staging and production keys are two projects in one OpenAI organisation, so production was refused too (checked 7 Dec); no production AI call was made while it lasted. Our own limits were not involved: the facts route has none per hour. Elena raised the limit on 7 Dec; both keys answered again the same day.
2. **D3: the output check.** Staging case `dac9ee42`, 3 Dec 14:42: both tries were rejected by the "contradiction" check (the text contradicted a confirmed yes/no answer; only the check name is logged). Nothing was saved, so the earlier evaluation stayed while the confirmed facts held the new amount. The retry at 14:52 passed. Staging since 28 Nov: 1 in 61 evaluations; production: none in 6.
3. **F1/F2: 136 AI calls, about US$0.24** for staging case `b6c9a8b8`: 78 document readings (Gemini), 43 fact-check calls, 14 answer readings, 1 evaluation. The count of payment lines takes only the files already read, so while files were still being read it was under 180, the fact check ran and payment lines showed; when the last files were read it passed 180. The 300-call ceiling per case still applies.
4. **B3: the duties section is empty in 15 of 60 FIDReC packs** the AI wrote on staging (rule clauses were found for every one), plus the 5 fixed-wording packs, which never have duties. Case `a3884184` (6 Dec) was one. Not caused by the update; the update replaces this with fixed comparisons. Production has never made a FIDReC pack.
5. **Production fact checks since 12 Nov: no real customer's failed.** 15 runs: the one customer case's run completed; the 6 failures were all Elena's demo case `7bddc3e0` (3 Dec, L-10), each "Model output is not valid JSON for facts_document" (L-11): the document's answer was capped at 1,100 tokens and cut off. On production `59f5420` the page restarted a failed reading by itself with no limit, which looked like endless checking. `b8c632f` reads each document in parts of about two pages (at most 60 payment lines), allows 8,192 tokens per part, reads statement rows by code, stops after 3 automatic tries and shows "We couldn't check your facts just now" with Try again. **Staging on `b8c632f` (1–7 Dec):** 132 fact checks, 125 completed, 7 failed, all 7 the spend limit; 31 of 33 cases checked. (54 more runs were stood down because a newer run of the same case started; not failures.)
6. **Selling the Bank dispute pack while the FIDReC pack stays "coming shortly": not possible on `b8c632f` without a code change.** The FIDReC pack is on when `PAID_STAGES_ENABLED` is `true`; the bank pack needs that and `BANK_PACK_ENABLED` = `true` (`lib/billing/paid-stages.ts`). There is no FIDReC-only switch, and the database refuses only unknown products. Production today: both packs show "Coming shortly" on the live home page (structured data `PreOrder` for both), so `PAID_STAGES_ENABLED` is not `true` there. Decision for Elena.

### 12.64 Decision (c), gate run 1 of 2, production checklist (7 Dec)

**Decision (Elena, 7 Dec).** Option (c): both packs go on sale with #121; no code change to `b8c632f`. The FIDReC-only switch is a later item (L-25). Nothing goes to production until Elena says so; nothing was changed on production.

**Before the run.** Both OpenAI keys answered (one 16-token request each). Saved test cases refreshed: dry run, then applied; 38 recreated, all owned by the three test accounts; other cases (621), documents (761), purchases (227) and account plans (492) unchanged; the test accounts' purchases went from 7 to 4 (earlier test runs' purchases removed). The two fixture secrets updated 01:55 SGT. Saved sign-ins valid to 8 Dec.

**Gate run 47682042212 on `b8c632f` (01:55–02:04 SGT): failed. No retry; run 2 not started.** One test of 528 in "Playwright public UI" (Windows, one worker): `tests/e2e/public/funnel-steps.spec.ts` "home, story and sign-up steps, once each…" on chromium-768, `page.goto: net::ERR_NO_BUFFER_SPACE` on the runner, before the page loaded; 527 passed. The signed-in and handshake jobs were skipped because of it; every other job passed. The Clerk and service-role lines in the web server log appear in the passing run 46598761724 too. This is the Windows socket-buffer failure that #102 (one worker) was meant to stop; under the agreed rule (24 Nov) the Linux option for this job comes back to Elena. Failed log kept: `C:\guidebuoy-backups\gate-artifacts\47682042212\`.

**Production checklist (values not shown):**

1. **Stripe.** Live secret key; account can take charges (SG). Prices: Bank dispute pack S$18 and FIDReC pack S$188, one-time, live, active. One payment-confirmation endpoint enabled, `guidebuoyai.sg/api/payments/webhook` (checkout completed and expired, payment succeeded, refunded, dispute created); the old `guidebuoyaisg.onrender.com` endpoint is disabled, so no duplicate. Read with the key in the local production env file: Render refuses to show service settings to the API key, so Elena checks the web service holds the same values.
2. **The switch.** Read only by the web service `guidebuoy-prod-web` (`lib/billing/paid-stages.ts`). On: `PAID_STAGES_ENABLED=true` and `BANK_PACK_ENABLED=true`, after #121 is deployed. Off, both packs: `PAID_STAGES_ENABLED=false` (back to "Coming shortly"); off, bank pack only: `BANK_PACK_ENABLED=false`. Each change redeploys the web service (minutes). Then check the home page; purge Cloudflare if it shows the old state. Today both packs show "Coming shortly".
3. **#121 on production: what the release applies (rewritten 8 Dec for the real starting point).** Nothing is read from or changed on production for this list. Nothing is applied without Elena's go, and each migration needs its own go.

   **Production today (Render, read 8 Dec).**

   | Service | Commit | Live since | First deploy of that commit |
   |---|---|---|---|
   | `guidebuoy-prod-web` | `59f5420` | 4 Dec 04:32:55 UTC (a service update rebuilt the same commit) | 23 Nov 09:35 UTC |
   | `guidebuoy-prod-worker` | `59f5420` | 4 Dec 04:33:49 UTC (a service update rebuilt the same commit) | 23 Nov 09:33 UTC |

   `59f5420` is on main. Main (`0994bc5`) has 16 merged changes production lacks (24 to 25 Nov): #35, #36, #38, #52, #63, #71, #73, #74, #83, #86, #87, #90, #91, #96, #102, #104. Among them: one migration, `20261124120000_document_complainant_item`, and the Edge function files `_shared/evidence-minimums.ts` (new), `_shared/facts/fidrec-pack.ts`, `_shared/safe-error.ts`, `run_bank_pack_v1`, `run_fidrec_pack_v1`.

   **Migrations: three, in this order.** Production's newest applied migration is `20261121120000_fidrec_pack` (Elena's own read of the production migration list, 8 Dec).

   | # | Migration | What it changes | How to undo |
   |---|---|---|---|
   | 1 | `20261124120000_document_complainant_item` | Adds one optional column, `case_documents.complainant_item`, written only by the server: the item a customer says a document is. No data change. The pack functions read it, so it goes before them. | Drop the column, after the functions and app that read it are back on `59f5420`. Any values written since are lost. |
   | 2 | `20261127120000_pack_first_cases` | Adds `cases.pack_first_at`, the server-only function `open_pack_case_v1` and the signed-in function `fill_pack_case_v1`. Replaces `get_case_product_readiness_v1` so that a case opened for a pack may buy without a story. No data change. | Re-run the `get_case_product_readiness_v1` definition from `20261120120000_product_readiness`; drop `fill_pack_case_v1` and `open_pack_case_v1`; drop `cases.pack_first_at`. Cases opened for a pack after go-live lose that mark: not known how many until then. |
   | 3 | `20261128120000_fidrec_sold_upfront` | Replaces `get_case_product_readiness_v1` again: the FIDReC pack is sold upfront, and the route answer no longer gates the sale. | Re-run the definition from `20261127120000_pack_first_cases` (forward only, as the migration says). |

   **Edge functions: eight to deploy for `a6697a4`.** Derived from the code: every function whose own files, or any local file it imports at any depth, changed between `59f5420` and `a6697a4`. That is 36 files: 5 functions' own `index.ts` and 31 shared files; none deleted, and every changed shared file is used by at least one function.

   | Function | Why |
   |---|---|
   | `bright-function` | own file and 25 shared files |
   | `evidence_processed_v2` | own file and 7 shared files |
   | `run_bank_pack_v1` | own file and 25 shared files |
   | `run_case_extract_v4` | own file and 4 shared files |
   | `run_fidrec_pack_v1` | own file and 25 shared files |
   | `run_case_decision_v1` | shared: `safe-error.ts`, `openai-params.ts`, `facts/keys.ts` |
   | `run_report_selfserve_v1` | shared: `safe-error.ts`, `openai-params.ts` |
   | `backfill_embeddings_v1` | shared: `safe-error.ts` |

   Unchanged, not deployed: `ai_model_health_v1`, `url_catalogue`. **Not known:** which version of each function production runs today. Functions are deployed apart from Render, so production may differ from `59f5420`.

   **Settings: names only, no values.**
   - Change on `guidebuoy-prod-web`, after the deploy: `PAID_STAGES_ENABLED` and `BANK_PACK_ENABLED`, both on, per Elena's decision (item 2). Current values: not known (both packs show "Coming shortly" today).
   - New, optional, `guidebuoy-prod-web` only: `FACT_CALL_CEILING_RAISED_CASE_IDS`. It is read by the web app's fact check and may stay unset.
   - Read by the payment code and must hold live values (item 1): `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`. Whether they do: not known; Elena checks.
   - Also read by the switches: `PAID_STAGES_AVAILABLE_FROM`. Its production value: not known.
   - The Edge functions read no setting at `a6697a4` that they did not read at `59f5420`.

   **Order on the day.** (1) The three migrations, in order, each with Elena's go. (2) The eight Edge functions. (3) Web and worker on the release commit (`a6697a4` today). (4) The two pack switches on. (5) Checks: a test purchase of each pack on production (live card, live Stripe; never exercised there; the S$18 bank pack first), IndexNow run, Cloudflare cache purged. (6) Elena looks at each FIDReC pack sold and has it made again if its duties section is empty (item 5).

4. **Limits (code defaults; production overrides not readable).** AI spend US$20 a day (`MODEL_DAILY_CAP_USD`, also the minimum; warning at 80%), plus the OpenAI organisation limit shared with staging; 300 fact-check calls per case; 5 cases per account per day; 3 free evaluations per case per day; 20 uploads per account per day; 30 AI-starting requests per IP per hour signed in, 8 an hour and 20 a day before sign-in. **If OpenAI refuses:** fact check, "We couldn't check your facts just now. Nothing has been lost. Please try again in a moment." (3 automatic tries, then Try again); free evaluation and packs, "We couldn't complete your … this time. You can try again now. If it still doesn't work, email info@guidebuoyai.sg." (a pack tries once more first; nothing is saved; a paid pack stays to be made). None says a limit was reached: L-27.
5. **Sales and empty duties.** The app sends no notice of a sale. Until it does: Stripe's own email for each successful payment (Stripe dashboard, notification settings; not checkable by API), and the read-only script `C:\guidebuoy-backups\ops\pack-sales.cjs` (each paid pack, whether it was made, and for the FIDReC pack the number of duties, flagged when 0; checked on staging, where it flagged `8010b3fe` and `a3884184`). **A pack cannot be made again today:** one FIDReC pack per case, a repeat request returns the stored one, and there is no button for it. Redoing a pack with an empty duties section means removing the stored pack on production (a data change, Elena's go each time) and generating again: L-26.

### 12.65 Rule for a void gate run; run 47682042212 is void (Elena, 7 Dec)

**The rule (added to the gate).** A gate run is **void**, not failed, only when all three hold: (1) the only failure is `ERR_NO_BUFFER_SPACE` or a browser failing to start; (2) the page under test never loaded; (3) no product check failed anywhere in the run. A void run is recorded with its log, counts as neither a pass nor a retry, and a fresh run is started. Two void runs in a row: stop and go back to Elena. Any failure where the product was tested is a real failure: no rerun.

**Added (Elena, 8 Dec, after 12.71).** A gate run is also **void** when the failure is a click reported as "outside of the viewport" and the test's own record shows the browser window 0 px high. It counts as neither a pass nor a retry and is recorded with its log. Two void runs in a row: stop.

**Rule change (Elena, 8 Dec, during the series on `a6697a4`), in her words.** A run whose only failure is the 0 px window (12.65, second kind) counts as a clean run, provided (a) the interrupted test passes in another run of this series on the same commit, and (b) every test that did not run because of that failure also passes in another run of the series. A run void for the network buffer fault still does not count. Any other failure is real: stop, no rerun. Three counted runs, at most six attempts. "Two void runs in a row, stop" no longer applies to the 0 px kind.

**Rule change (Elena, 8 Dec, after attempt 2 on `a6697a4`), in her words.** A run whose only failure is a lost connection counts as a clean run where the evidence shows all of: (i) the staging database log shows the server completed every request the browser was waiting for; (ii) Render shows no restart, failed health check or replaced instance in those minutes; (iii) the interrupted test passes in another run of the series on the same commit; (iv) every test that did not run because of it also passes in another run. Any other failure is real: stop, no rerun. Three counted runs, at most six attempts.

**Run 47682042212 is void** under this rule (12.64: one failure, `ERR_NO_BUFFER_SPACE` in `page.goto` before the page loaded; 527 passed; no product check failed; log in `C:\guidebuoy-backups\gate-artifacts\47682042212\`). Two full clean runs on `b8c632f` are still needed. Moving the public UI job to Linux comes with the FIDReC update (#135 does it there), not with #121.

### 12.66 Gate run 47685389763 on `b8c632f`: a real failure; stopped (7 Dec)

Before the run: both OpenAI keys answered; saved test cases refreshed (dry run clean, then applied; 38 recreated, all owned by the three test accounts; other cases 621, documents 761, purchases 227, account plans 492 unchanged); the two fixture secrets updated 02:27 SGT. Run 02:27–03:21 SGT. Public UI, handshakes, provider, build and migrations passed. **Signed-in job: 152 passed, 1 failed, 111 skipped.** Under 12.65 the product was tested, so this is a real failure: no rerun, no further run. Log: `C:\guidebuoy-backups\gate-artifacts\47685389763\failed.log`.

**The failure.** `tests/e2e/authenticated/free-evaluation-edge-cases.spec.ts`, step (f) "removing a document after confirmation reopens the facts and marks the evaluation out of date", chromium-1440 (the only project that runs it): after the statement was removed, `/api/cases/<case>/facts?stage=free` still reported the confirmed facts as `unchanged` when the 6-minute limit ran out. It passed in run 46598761724 (1 Dec); the test notes a failure on 30 Nov that was not reproduced by hand.

**What staging recorded (test case `f940f09e`).** The confirmed snapshots (02:49:22, 02:50:21) came from fact check `f4696783`, which held 11 candidates read from the document. After the removal, fact check `1a46fe92` (02:50:41) completed with story and answer candidates only. No AI error in the window. "Unchanged" is the hash of the snapshot's fact values (`facts-service.ts` line 162), so the document's removal was not seen as a change: the facts without it hashed the same as the confirmed ones. The same comparison decides whether the old snapshot may still be used to generate (line 371). Whether this is a product fault (a confirmed fact can rest on a document that is gone) or a test that assumes every statement changes a fact is not yet decided; it depends on what the AI read from the statement in that run, which explains why it passes on some runs and not others.

### 12.67 Run 47685389763: the cause is a product fault (agent, 7 Dec)

Read from staging test case `f940f09e` (made-up) and the code at `b8c632f`. No code change, no rerun, no deploy.

**1. The 11 facts read from the statement.** The confirmed set keeps only a value and a label per fact, never the source. `confirmed` means the person accepted or chose the value; `claimant_only` means they accepted a fact no document supports (`snapshot.ts` `effective`). After the removal, the facts without the statement hashed the same as the confirmed set, so **no value and no label changed** for any fact. Of the 11: the bank's name, account type, amount recovered, bank reply and written complaint matched the story and answers; the payment (S$2,400, 3 Oct) matched but was already `claimant_only`; for channel, police report, report to the bank, credentials and impersonated entity the statement read differently or "unsure" and the person's answers stood.

**2. What is printed after the removal.** A new evaluation or pack takes the facts from the confirmed set (the same as the current ones), but the findings and documents as they are now (`bright-function`, `run_bank_pack_v1`, `run_fidrec_pack_v1`); the removal deletes the evidence row, the document row and the file. So **a new output cannot cite the removed statement.** The output already made can: the free evaluation made at 02:49 still says, in "What you've shown us", "Banks or payment providers involved: Synthetic Bank. Shown by your bank statement (uploaded)." and "Accounts or cards the money was taken from: Bank account. Shown by your bank statement (uploaded)." Because the confirmed set is "unchanged", the evaluation is not marked out of date, the case page keeps showing it, and the confirm step is not reopened. The support for those two facts was in the findings, not in the confirmed set. Why it passed on 1 Dec: the AI's reading of the statement differs per run; when it changes a value or a label, removal is seen.

**3. Conclusion: a product fault; the test is right.** "Unchanged" (`facts-service.ts` line 162) and "may this confirmed set still be used" (line 371) compare fact values and labels only, not which documents stand behind them. Smallest fix: also compare the documents behind the confirmed set (the document sources of its fact check, `run_id`) with those behind the current fact check; any difference makes it "changed". Both places, no migration, with a unit test first. The same gap in reverse: a document added after confirmation that changes no fact leaves an evaluation saying "No document yet".

**Sign-ins.** The three saved sign-ins replaced on 7 Dec 11:23 SGT (Clerk Development sessions last about seven days); local copies deleted.

### 12.68 Fixes on the new commit `72d6811`; on staging (7 Dec)

**The list (Elena, 7 Dec; fixed, nothing added).** 1. The document fault of 12.67. 2. L-19: the bank buy button reads "Prepare my Bank Complaint"; the card title "Get your Bank dispute pack" stays. 3. L-23: "Payment cancelled" offers "Back to My cases" after either pack, with "Try again"; its body text stays as it is (Elena). 4. L-27: when the AI service refuses calls for a spending limit or quota (HTTP 429), the facts screen and the generate step say the service is unavailable, in the approved wording below, never naming a spending limit. Web service only: a refusal inside a pack's edge function keeps the general message. L-17 and L-18 stay later items (risk to the core fact check).

**Approved wording (7 Dec).** Checking facts: "We can't check your facts right now. The service we use to read them is temporarily unavailable. Everything you've entered and uploaded is saved. Please try again later." Making a paid pack: "We can't prepare your pack right now. The service we use is temporarily unavailable. Your payment is recorded and nothing you've entered is lost. Please try again later, or email info@guidebuoyai.sg and we'll put it right."

**Built** on `fix/part-b-round9`, one commit per fix, each with a failing test first: `7f2497d` (1), `5e39c26` (2), `e6eacbb` (3), `ce53061` (4). No file is in two commits. Contract and release tests 903 pass, 1 skipped; type check and lint clean. The reviewer read the branch to `ce53061`: approved. Merged into `release/part-b-fixes` as `72d6811` (same tree as `ce53061`); staging web and worker deployed on it on Elena's go. No migration, no edge function deploy.

**The reviewer's two questions, answered.** (a) A document's key is the ID of its stored reading, which a re-read of the same file updates in place (same model, prompt and pipeline version), so a re-read keeps the key and does not reopen the confirm step; the key changes only with a new reading model or pipeline version, or when the person marks the document (intended). The key falls back to the reading-based one for 13 of 773 ready documents on staging and 0 of 9 on production. (b) A document that gave no facts is not seen by the check, and nothing names it as support: "Shown by" names only documents that supplied that fact. The FIDReC pack's exhibit list names every file present when the pack is made, so a file removed before then is not listed; a pack made before a removal still lists it, as for any removed file.

**Agent's check on staging `72d6811` (7 Dec).** 1: the gate's own test of a removed document (`free-evaluation-edge-cases.spec.ts`, steps a to g, Chromium 1440, a new test account deleted afterwards) passed in 4.1 minutes, run from this machine against staging; step (f) is the step that failed in run 47685389763. 2: on seeded case `transitionBuyReport` the button reads "Prepare my Bank Complaint", the old label is gone, the card title stays. 3: back from a cancelled checkout for each pack, "Payment cancelled" shows the unchanged body, "Back to My cases" (which opens My cases) and, once the purchase status has loaded, "Try again"; "Back to free draft" is gone. 4: cannot be produced on staging without stopping its AI key; covered by the contract tests only. The normal fact check is unaffected (the run above made real AI calls).

### 12.69 Elena's recheck of `72d6811` and the go for gate runs (7 Dec)

- Items 2 to 5 passed on Elena's recheck. Item 1 was first done out of order (cases 0293dd15 and 9af1c675 never removed a document after confirming the bank facts); the agent ran it on two fresh made-up cases (free flow 162bd9eb, bank flow 5c4e699a; in both the old confirmed facts were refused with HTTP 409), the recheck page was changed so "press Confirm" is its own step before "remove the document", and Elena redid item 1 in that order: **passed.**
- The free flow cannot be done on screen: once the free evaluation is made, the case page has no remove button. The agent used the request the bin icon sends; after a reload the case page said "Your facts changed since this evaluation."
- The few seconds of "Your facts haven't changed" in the bank flow: recorded under L-32, not a fail (Elena).
- Payment date rule: not in this release; F-1 on the FIDReC update list (14.2).
- Later list: L-29 (FIDReC button), L-30 (reopen line; wording approved, both lines), L-31, L-32. Elena: "all new wordings are approved."
- Go: three clean gate runs on `72d6811`, one after the other, fresh test cases and a key check before each, void-run rule (12.65), no retries.

### 12.70 Gate run 47781300635 on `72d6811` (run 1 of 3): a real failure; stopped (7 Dec)

Before the run: both OpenAI keys answered (HTTP 200); saved test cases refreshed (everything outside them unchanged); the two fixture secrets updated 16:32 SGT. Run 16:32-17:20 SGT. Build and contracts, migrations, public UI, handshakes and the synthetic provider passed. **Signed-in job: 152 passed, 1 failed, 111 skipped.** Under 12.65 the page had loaded and the product was being tested, so this is a real failure: no rerun; runs 2 and 3 not started.

**The failure.** `tests/e2e/authenticated/paid-pack-journeys.spec.ts`, "the free evaluation, then the FIDReC pack", chromium-1440: after Stripe Checkout and the browser's Back, the second click on "Prepare my FIDReC case" timed out (30 s): "element is outside of the viewport", at times "not stable". The test's own record at the failure: node `S1-Tier0Draft`, scroll position 7258, page height 7258, **window height 0**, button 662 px above the top. The same "outside of the viewport" was seen on 30 Nov and not reproduced by hand. Log and artifacts in `C:\guidebuoy-backups\gate-artifacts\47781300635\`.

### 12.71 Run 47781300635: the window 0 px high, measured (agent, 8 Dec)

No change to the test or the product, no gate run. Measured on staging (`72d6811`) on Elena's go, with a probe that is not part of the gate and was deleted afterwards: one fresh test account (free evaluation made once, then signed in to both browsers), deleted afterwards; no payment, 20 unpaid Stripe checkouts opened and left. Each run: open the case, press "Prepare my FIDReC case", wait for Stripe, Back, then read the window height, scroll position and button position every 50 ms until Playwright could click the button (a trial click, nothing pressed), at most 30 s. Run 1 in Chromium followed straight on from the free evaluation, as the gate test does.

| Browser | Runs | Window 0 px high after Back | Button clickable after Back |
|---|---|---|---|
| Chromium 1440 | 10 | 1 (run 9); run 10 then failed in the same tab | runs 1 to 8: 2.4 to 3.0 s |
| iPhone Safari (WebKit, 390) | 10 | 0 | 2.8 to 3.5 s |

**Run 9 is the gate failure.** The window was 0 px high in the first reading after Back (1.3 s, the page still loading) and in all 400 readings for 30 s; it ended with scroll position 7258, page height 7258, button 662 px above the top, and "outside of the viewport", exactly as in run 47781300635. **Run 10**, in the same tab, opened the case again and could not press the button even before Stripe: the 0 px window outlived a fresh page load. On Stripe the window was the full size in every run (900 / 844 px).

**Not a moving button.** In the 18 good runs the button stood at one place, or moved once in a single step (the trial click bringing it into view, or the browser putting back the scroll position; the readings do not tell which), and could be clicked 2.4 to 3.5 s after Back. Nothing slid for a second as on 30 Nov (12.62); no code on the case page scrolls or focuses on return.

**Cause of the 0 px window: not yet found.** A page cannot set its own window height, and run 10 shows the state belongs to the browser tab, not to one page. But a bare page (no GuideBuoy code, a jump to another site and Back, same Playwright 1.61.1) kept 900 px in 100 of 100 runs in Chromium, and in a Linux container and iPhone Safari too; so the real flow, our page or Stripe's page, is part of what sets it off. The gate's own trace (`authenticated-evidence.tar.gz.enc`) shows the window and a screenshot at each step; it is being unlocked by Elena.

**A real customer.** Not shown to be affected: the fault is in the test browser's tab and appeared only in Chromium under Playwright, where the window size is set by Playwright. Not proven either way until the cause is known. No fix proposed.

**The run's own recording (unlocked by Elena, read 8 Dec).** The trace of the failed test, times from the Back: 3 s before, the case page with the FIDReC button greyed out (pressed); at 0.3 to 0.9 s, the Stripe checkout page still loading (price shown, card form not yet in); at 1.3 s, a blank page in GuideBuoy's background colour, the case page starting to load; **no picture is recorded after that**, for the remaining 35 s. The screenshot at the failure is the same blank page. The window in the page records: 1440 × 900 on Stripe; **0 × 0 (width as well as height) in every record from the end of the Back (2.8 s) to the end**, through the 30 s click. So the window was 0 px from the Back onwards, and the browser stopped drawing the page. The page itself had loaded (node `S1-Tier0Draft`, page height 7258). The Back was taken while Stripe's page was still loading.

**Decision (Elena, 8 Dec).** Run 47781300635 is void under the rule added to 12.65. Later, for the FIDReC update: the test checks the window size after Back and fails with a clear message (L-33); and what in the real flow sets it off is found (L-34).

### 12.72 Gate runs on `72d6811` after 12.71 (8 Dec)

**Go (Elena, 8 Dec).** Three clean gate runs on `72d6811`, one after the other, overnight. Fresh test cases and a key check before each. At most six attempts in total. Any failure not void under 12.65 is a real failure: stop, no rerun. Every run recorded here.

| Attempt | Run | Before the run | Result |
|---|---|---|---|
| 1 | 47874868074, started 17:07 UTC 7 Dec | Both OpenAI keys HTTP 200; 38 test cases recreated, other records unchanged; the two fixture secrets updated 17:07 UTC; branch at `72d6811` | **Real failure: runs stopped.** 152 passed, 1 failed, 111 skipped. Failed: `pack-first.spec.ts:106` "signed in with no case, every pack button ends inside the dashboard", chromium-1440. The FIDReC button on `/pricing` reached `/app/pack/fidrec`, but `[data-pack-first="fidrec"] [data-fidrec-offer]` was not found in 120 s ("element(s) not found"). Not a click outside the viewport, so not void under 12.65. `paid-pack-journeys.spec.ts` passed in this run, including "the free evaluation, then the FIDReC pack" (3.3 min). Log and encrypted evidence kept outside the repository. No rerun. |

**Attempt 1: what the run's recording shows (8 Dec).** The test is signed in as a new account with no case. It clicks the bank button on `/pricing`, goes to Stripe and comes back without paying, and My cases shows "No saved cases yet". It then clicks the FIDReC button on `/pricing`. `/app/pack/fidrec` showed "We couldn't open the payment step" with Try again for the whole 120 s. The offer never appeared. Requests from the trace (UTC, 7 Dec):

| Time | Request | Status | Duration |
|---|---|---|---|
| 18:01:24.0 | POST /api/cases/pack-first (bank) | 200 | 1,341 ms; case `94ef4491`, `owned: false` |
| 18:01:25.5 | PUT /api/cases/`94ef4491`/responses | 200 | 833 ms |
| 18:01:26.4 | POST /api/payments/create-checkout-session | 200 | 1,801 ms; Stripe checkout opened 18:01:28 |
| 18:01:33.4 | GET /app (back from Stripe) | 200 | 2,210 ms |
| 18:01:39.4 | GET /app/pack/fidrec | 200 | 215 ms |
| 18:01:41.9 | POST /api/cases/pack-first (FIDReC) | 500 | 864 ms; empty reply, no content type |

No further case or payment request until the test timed out at 18:03:46: no PUT, no payment status request, no checkout request.

**Staging web log, 18:01 to 18:04 UTC.** One error, at 18:01:42.720: "Failed to load product readiness", thrown from `loadProductReadiness` inside POST /api/cases/pack-first. The route does not catch it, so the reply was an empty 500 and not its JSON error. No refusal line (no `case_start`, no limits). The Stripe check for the unfinished bank checkout did not run on that page load: pack-first does not call Stripe, and the page never reached the checkout request.

**The hidden record.** The account had the case the bank step opened (`94ef4491`: opened for a pack, no story, answers saved, checkout created). Reuse by the FIDReC step is inferred, not shown: the error comes after the case was opened, `open_pack_case_v1` returns the account's oldest case still waiting for its story, and no limit check ran.

**Staging database log, 18:01 to 18:06 UTC (Elena, 8 Dec).** `open_pack_case_v1` at 18:01:42 answered 200. No `get_case_product_readiness_v1` call followed for that request. 417 successes and no 5xx in the window. So the readiness read never reached Supabase: a connection failure from the web app, not a database error and not something that depends on the case.

**Not known.** Why the connection from the web app failed at that moment: the app's error replaced the original one, so nothing records it. Whether it happens again is not known either. Fix on a branch from `72d6811` (not deployed): the readiness read logs which kind of failure it was, pack-first returns its JSON error, and one second attempt covers a failed connection. No manual reproduction, because the database log shows nothing that depends on the case.

**The fix (Elena approved, 8 Dec).** Branch `fix/readiness-read-failure`, merged into `release/part-b-fixes` as `a6697a4`; each commit has its failing test first (`tests/contracts/product-readiness-read.test.ts`).
- `b5e534a`: a failed readiness read is logged before it throws. The line gives the kind of failure, the case ID, the product, and the error's code and scrubbed message through `safeErrorText`; nothing from the error's details. The kind is "connection" when supabase-js reports status 0, or when there is no SQLSTATE or PGRST code. Otherwise it is "database".
- `a9810d8`: POST /api/cases/pack-first returns `pack_case_failed` with 500 when the read fails, not an empty reply. The page shows the same message as before; no new wording.
- `88ad47c`: one second attempt when the read fails, a failed connection included, then it throws as before. Each failed attempt is logged with its kind and number. A second read is safe in every caller: the pack step, the pack page, the capabilities API, and checkout before its reservation. The read only reads.

Contract and release tests: 913 passed, 0 failed at `a6697a4`; typecheck and lint clean. Staging: web and worker deployed on `a6697a4`. No migration, no function and no settings change. To go back: `72d6811`.

**Gate runs on `a6697a4` (Elena, 8 Dec).** Go given after the fix: staging web and worker on `a6697a4`; one hand check on staging, then three clean gate runs, one after the other, with fresh test cases and a key check before each. At most six attempts; a failure not void under 12.65 is a real failure: stop, no rerun.

Hand check on staging, `a6697a4`, once (8 Dec, between 05:40 and 05:43 UTC). A new account clicks the bank button on `/pricing`, leaves Stripe, sees "No saved cases yet" on My cases, then clicks the FIDReC button on `/pricing`. Case `2f95ddd8`: passed. The FIDReC offer appeared, and both pack-first calls answered 200 with the same case. The account was deleted afterwards.

| Attempt | Run | Before the run | Result |
|---|---|---|---|
| 1 | 47996559549, started 05:44 UTC 8 Dec | Both OpenAI keys HTTP 200; 38 test cases recreated, other records unchanged; the two fixture secrets updated 05:44 UTC; branch at `a6697a4` | **Void under 12.65.** 152 passed, 1 failed, 111 skipped. Failed: `paid-pack-journeys.spec.ts:127` "the free evaluation, then the FIDReC pack", chromium-1440. The click timed out with "element is outside of the viewport". The test's own record: `viewport` 0, scroll 7280, page 7280, button at -662: the same as run 47781300635. Log and encrypted evidence kept outside the repository. Counts as neither a pass nor a retry. |
| 2 | 48003985502, started 06:39 UTC 8 Dec | Both OpenAI keys HTTP 200; 38 test cases recreated, other records unchanged; the two fixture secrets updated 06:39 UTC; branch and staging at `a6697a4` | **Real failure: series stopped.** 152 passed, 1 failed, 111 skipped (the same 111 as attempt 1). Failed: `free-evaluation-edge-cases.spec.ts:43` "session expiry, two tabs, double-click, refresh mid-generation, changed answers and a removed document", chromium-1440. `page.waitForResponse` timed out after 120 s waiting for GET /api/cases/[id]/facts?stage=… after "Save answer" (`helpers/fresh-account.ts:213`, `resolveOpenFindings`). Not the 0 px window and not the buffer fault, so not void under 12.65. "The free evaluation, then the FIDReC pack" passed in this run (3.6 min), so attempt 1 meets (a) and (b) and counts. Log and encrypted evidence kept outside the repository. No rerun. |

**Attempt 2: what the run's recording shows (unlocked by Elena, read 8 Dec).** The window was 1440 x 900 in all 144 page snapshots, so this is not the 0 px fault. The screen at the failure: the fact check, "2 facts left to check", the payments question with its button on "Saving…". From 07:01:27 UTC no request the page sent to staging received an answer: `POST /api/edge/extract` (07:01:27.3), the save `POST /api/cases/[id]/facts/findings/[id]` (07:01:31.6) and a status request (07:01:31.8). None has any send or wait timing. The page's status polling, every 2.6 s until then, stopped there. The save before it, at 07:00:05.9, answered 200 in 1.7 s. The staging web log has no line at all from 07:01:20 to 07:04:00. **Not known:** whether the requests reached the server, and why they got no answer. Nothing recorded it.

**Attempt 2: the failing step in detail (agent, 8 Dec).** Case `f57b54be-96c6-4349-ae30-b60660cebf34`, finding `5bafa1f7-efce-4283-ab44-86c34941fb8d`. "Save answer" was clicked at 07:01:31.538 UTC (15:01:31 SGT). The test timed out at about 07:03:31. Just before, the test's session-expiry step sent the page through sign-in (07:01:21 to 07:01:24); the case page then reloaded at 07:01:24.6.

| UTC | Request (staging web app) | Status | Duration |
|---|---|---|---|
| 07:01:26.540 | GET /api/cases/`f57b54be`/capabilities | 200 | 1,428 ms |
| 07:01:26.540 | GET /api/cases/`f57b54be`/job-status | 200 | 658 ms |
| 07:01:27.312 | GET /api/cases/`f57b54be`/facts/payment-limit | 200 | 1,453 ms |
| 07:01:27.312 | GET /api/cases/`f57b54be`/facts?stage=free | 200 | 4,044 ms |
| 07:01:27.314 | POST /api/edge/extract | no answer | none recorded |
| 07:01:29.202 | GET /api/cases/`f57b54be`/job-status | 200 | 629 ms |
| 07:01:31.582 | POST /api/cases/`f57b54be`/facts/findings/`5bafa1f7` (the save) | no answer | none recorded |
| 07:01:31.835 | GET /api/cases/`f57b54be`/job-status | no answer | none recorded |

GET /api/cases/`f57b54be`/facts was not sent after the click: the page reloads the facts only once the save settles (`onSettled` in `hooks/state-machine/facts/use-case-facts.ts`). Requests to Clerk kept being answered (07:02:08 and 07:02:51, 200), so the page was running. The test's request routing passed both requests on within 1 ms. The screen did not change after 07:01:31.7 ("Saving…", 2 facts left to check).

**Staging web log, 06:58 to 07:05 UTC.** One instance (`-vc4ng`). For this case: `[facts]` at 07:00:01.231, then an AI call (`facts_answer`) started at 07:00:01.937; the reloads at 07:00:07 (3.2 s) and 07:01:27 (4.0 s) answered 200. No line at all from 07:00:02 to 07:04:44, when the next test's case (`05f9ba16`) starts its fact check. No error. No fact check or AI call during the 120 s. The save route writes no line when it succeeds.

**Render, staging web, 06:55 to 07:10 UTC.** No event between the deploy ending at 05:39:40 and 09:00: no restart, deploy, health-check failure or replaced instance. Instance `-vc4ng` throughout; plan `0.5c-512mb` (0.5 CPU, 512 MB), one instance, as production web. Per minute, 07:01 / 07:02 / 07:03 / 07:04: CPU 0.018 / 0.014 / 0.001 / 0.013 of 0.5; memory 435 MB of 512 MB in each; 200 answers 115 / 64 / 27 / 22; no 500. The signed-in job runs one worker, and no other job or workflow run was active, so these answers were to other clients, not other tests.

**Staging worker, same minutes.** Instance `-kvb5m`, no event, CPU about 0.002, memory about 251 MB. This case's document job `5a403018` (document `106caf18`) ran 06:59:48 to 06:59:55, completed. No job from 07:00 to 07:04:30; the next test's job `7dff9ca1` ran 07:04:30 to 07:04:38.

**Silent log gaps, last seven days.** Gaps of 3 min or more in the staging web log during the signed-in job of each gate run: 48003985502, 2 (283 s, 221 s); 47996559549, 2 (270 s at 06:04:22, the same stage, where this test passed; 216 s); 47874868074, 4 (1,209 s, 275 s, 273 s, 252 s); 47781300635, 2 (272 s, 221 s); 47685389763, 2 (618 s, 208 s). A 4 to 5 min silence at this stage is ordinary for this suite; the log's silence alone does not show a stall.

**Scout run 46021403378 (27 Nov) is not the same symptom.** It used the same helper, `resolveOpenFindings`, in another test ("the free evaluation, then the FIDReC pack"). There the "Save answer" button stayed disabled for 30 s, so the click never happened.

**Rule change (Elena, 8 Dec, during the series on `a6697a4`), in her words.** A run whose only failure is the 0 px window (12.65, second kind) counts as a clean run, provided (a) the interrupted test passes in another run of this series on the same commit, and (b) every test that did not run because of that failure also passes in another run of the series. A run void for the network buffer fault still does not count. Any other failure is real: stop, no rerun. Three counted runs, at most six attempts. "Two void runs in a row, stop" no longer applies to the 0 px kind.

**Attempt 1 under the changed rule.** Its only failure is the 0 px window (`paid-pack-journeys.spec.ts:127`, "the free evaluation, then the FIDReC pack", chromium-1440). No test went unrun because of it: the run lists the same 264 tests as the full run 47874868074, with the same 111 skipped by design. The skipped tests are other projects' copies of chromium-1440-only tests, stage 1 tests while paid stages are on, and handshakes not run in this lane. The next test in the same file ran and passed. A fully clean run reads 153 passed, 0 failed, 111 skipped; attempt 1 reads 152 passed, 1 failed, 111 skipped. Condition (b) is met. Condition (a) is met when "the free evaluation, then the FIDReC pack" passes on chromium-1440 in another run of this series on `a6697a4`; attempt 1 then counts.

**Attempt 2: what the staging database log shows (Elena, 8 Dec).** For case `f57b54be`: at 07:01:32 UTC the case was read, finding `5bafa1f7` read and updated, and the confirmation event inserted, so the save completed. The job-status reads completed at 07:01:31 to 07:01:32. The extract committed at 07:01:33. After 07:01:35 the web app made no database call until the next test at 07:03:39. The server finished all three requests; the answers never reached the browser.

**Attempt 2: the connection, from the recording (agent, 8 Dec).** Every staging request answered between 07:01:21 and 07:01:31 went over HTTP/3 to one server address. The three unanswered requests (extract 07:01:27.314, save 07:01:31.582, job-status 07:01:31.835) have no answer, no server address, no timing and no error: the recording shows no connection closed or reset; they simply never ended. The facts reload sent at 07:01:27.312 was answered at about 07:01:31.35, so the connection worked until then. The recording does not name the connection a request used, so that all three were on one connection is likely but not shown. Requests to Clerk (HTTP/2, another address) were answered at 07:02:08 and 07:02:51.

**Attempt 2: Render, staging web, 07:00 to 07:05 UTC.** No restart, replaced instance, failed health check or deploy (no event between the deploy ending at 05:39:40 and 09:00).

| UTC minute | CPU (of 0.5) | Memory (of 512 MB) | 200 answers | 500 answers | Instance |
|---|---|---|---|---|---|
| 07:01 | 0.018 | 435 MB | 115 | 0 | `-vc4ng` |
| 07:02 | 0.014 | 435 MB | 64 | 0 | `-vc4ng` |
| 07:03 | 0.001 | 435 MB | 27 | 0 | `-vc4ng` |
| 07:04 | 0.013 | 435 MB | 22 | 0 | `-vc4ng` |

Plan `0.5c-512mb`, one instance, for staging web and production web.

**Decision (Elena, 8 Dec): release, then fix.** Render shows no restart or freeze, and the staging database log shows the server completed all three requests, so attempt 2 was a lost connection between the browser and staging.

**Rule change (Elena, 8 Dec, after attempt 2 on `a6697a4`), in her words.** A run whose only failure is a lost connection counts as a clean run where the evidence shows all of: (i) the staging database log shows the server completed every request the browser was waiting for; (ii) Render shows no restart, failed health check or replaced instance in those minutes; (iii) the interrupted test passes in another run of the series on the same commit; (iv) every test that did not run because of it also passes in another run. Any other failure is real: stop, no rerun. Three counted runs, at most six attempts.

**Attempt 2 under the rule.** (i) Met: the database log shows the save, the job-status reads and the extract completed. (ii) Met: no restart, failed health check or replaced instance (table above). (iii) Met: "session expiry, two tabs, double-click, refresh mid-generation, changed answers and a removed document" passed on chromium-1440 in attempt 1 (run 47996559549). (iv) Met: no test went unrun; attempt 2 lists the same 264 tests, with the same 111 skipped by design. Attempt 2 counts.

**Attempt 1, condition (a), now met.** "The free evaluation, then the FIDReC pack" passed on chromium-1440 in attempt 2 (run 48003985502). Attempt 1 counts.

**Count after attempt 2: two counted runs (attempts 1 and 2); two of six attempts used, so four left; one more counted run needed.** (Elena agreed the count on 8 Dec: four attempts were left before attempt 3.)

| Attempt | Run | Before the run | Result |
|---|---|---|---|
| 3 | 48017213579, started 08:11 UTC 8 Dec (Elena's go, 8 Dec) | Both OpenAI keys HTTP 200; 38 test cases recreated, other records unchanged; the two fixture secrets updated 08:11 UTC; branch and staging web and worker at `a6697a4` | **Counts under the 0 px rule (12.65, 8 Dec).** Finished 09:01 UTC. 152 passed, 1 failed, 111 skipped: the same 264 tests and the same 111 skipped by design as attempt 2. Failed: `paid-pack-journeys.spec.ts:127` "the free evaluation, then the FIDReC pack", chromium-1440. The click timed out with "element is outside of the viewport". The test's own record: `viewport` 0, scroll 7192, page 7192, button at -662, the same as attempt 1 and run 47781300635. (a) Met: the test passed on chromium-1440 in attempt 2 (48003985502). (b) Met: no test went unrun; the next test in the file ran and passed. Log and encrypted evidence kept outside the repository. |

**Series on `a6697a4` complete (8 Dec, 09:01 UTC): three counted runs (attempts 1, 2 and 3) in three of six attempts.** Attempts 1 and 3 count under the 0 px rule; attempt 2 counts under the lost-connection rule. No real failure. The 0 px window has now appeared in this test on chromium-1440 in attempts 1 and 3 and in run 47781300635 (L-33, L-34).

**Runbook step 1 on production, read only (Elena's go, 8 Dec; agent, 09:05 to 09:20 UTC).** Database read in a read-only transaction through the session pooler; stored files read in memory only. Nothing changed.
- Migrations: 43, newest `20261121120000_fidrec_pack`, as the runbook expects.
- `case_documents.complainant_item` and `cases.pack_first_at`: absent. `open_pack_case_v1` and `fill_pack_case_v1`: absent. `get_case_product_readiness_v1(uuid, text)`: present, executable by `service_role` only; its definition is saved for the undo.
- The eight Edge functions on production:

  | Function | Version | Deployed |
  |---|---|---|
  | `bright-function` | v4 | 23 Nov |
  | `evidence_processed_v2` | v2 | 23 Nov |
  | `run_bank_pack_v1` | v1 | 23 Nov |
  | `run_case_extract_v4` | v3 | 23 Nov |
  | `run_fidrec_pack_v1` | v1 | 23 Nov |
  | `run_case_decision_v1` | v3 | 23 Nov |
  | `run_report_selfserve_v1` | v2 | 19 Nov |
  | `backfill_embeddings_v1` | v1 | 11 Nov |

  All eight were downloaded, each into its own folder, and every file of each matches `59f5420`. So undoing step 6 means deploying `59f5420`'s functions, and the downloads are the same files. Not in the release: `ai_model_health_v1` v3 (23 Nov) and `url_catalogue` v1 (11 Nov).
- **Found:** `verify_jwt` differs by function, and is the same on production and staging. It is on for `run_bank_pack_v1`, `run_fidrec_pack_v1` and `ai_model_health_v1`, and off for the rest. The repository sets none, and the CLI deploys with it on by default. Runbook step 6 now keeps each function's setting.
- **Found:** staging's deployed functions are not exactly `a6697a4`.
  - `bright-function`, `run_bank_pack_v1` and `run_fidrec_pack_v1` lack the two L-27 wording entries that `ce53061` (7 Dec) added to `_shared/facts/approved-wording.ts`. No Edge function reads them, so the functions behave the same.
  - Staging's `backfill_embeddings_v1` (8 Nov) has an older `_shared/safe-error.ts`. The other seven run `a6697a4`'s `safe-error.ts` on staging.
  - Every other file matches `a6697a4`.
- Step 1(b), counts only:
  - Rule: a PDF of 3 pages or more with under 500 characters of stored text per page.
  - Production holds 9 ready documents, all PDF; all 9 opened.
  - **1 short document, in 1 case.** None between 500 and 1,000 characters per page.
  - Step 11: closed by Elena on 8 Dec; the only short document is on her own account and needs no repair.
- Records, fingerprints, the downloaded functions and the undo SQL for steps 3 to 5 (not applied): `C:\guidebuoy-backups\release-2026-12-08\`, outside the repository.

**Production release of #121, 8 Dec (runbook steps, each on Elena's go).**
- **Step 2 (09:29 UTC):** #121 marked ready and merged into main with a merge commit, `b5a93f3` (parents `0994bc5` and `a6697a4`). The three required checks passed; the public UI check was still running. Main's tree is `7a8cc74`, the same as `a6697a4`. The gate run that the merge starts on main is being watched.
- **Step 2a (Elena):** the latest production backup is from 7 Dec, 23:14 UTC (07:14 SGT, 8 Dec).
- **Step 3:** migration `20261124120000_document_complainant_item` applied alone, in one transaction, through the session pooler, with its version recorded.
  - Production now has 44 migrations, the newest `20261124120000`.
  - `case_documents.complainant_item` exists: text, optional, with its check constraint and comment; no row has a value.
  - `guidebuoyai.sg`, its `/pricing` page and `/api/health/live` answer 200.
  - Undo: `undo-3-20261124120000.sql` in the release folder (not applied).
- **Step 4:** migration `20261127120000_pack_first_cases` applied alone, in one transaction, with its version recorded.
  - Production now has 45 migrations, the newest `20261127120000`.
  - `cases.pack_first_at` exists (optional; no case has it set).
  - `open_pack_case_v1(uuid, boolean)` exists, executable by `service_role` only. `fill_pack_case_v1(text × 5)` exists, executable by `authenticated` and `service_role`.
  - `get_case_product_readiness_v1` is replaced: its md5 changed from `80a3c022…` to `21181f2f…`.
  - Called as the old web app calls it, read only, on Elena's own case, it answers `{ready, reason}` for both packs.
  - `/api/health/live`, the home page and `/pricing` answer 200. `/app`, opened as a page while signed out, goes to sign-in (307).
  - A signed-in case page was not checked: that needs a sign-in, which would create a session on production.
  - Undo: `undo-4-20261127120000.sql` (not applied; it runs after the step 5 undo).
- **Main gate run after the merge (run 48029918198, `b5a93f3`, push):** failed. Frozen install, migration apply, synthetic provider, TypeScript/build and public UI passed. Preview handshakes failed at the release identity check ("Deployed preview commit SHA does not match HARBOR_RELEASE_SHA"): staging still runs `a6697a4`, whose tree is the same as `b5a93f3`'s (`7a8cc74`); no test ran against the code. The authenticated and provider-delivered job was skipped because of it. Elena decides whether it needs a staging deploy and a rerun.
- **Before step 5, Elena's case `7bddc3e0` (one read-only read on her go):** the facts check shows "We couldn't check your facts just now". The case has 10 fact-check runs, all `failed` / `reconcile_failed`: 6 on 3 Dec (07:06 to 07:14 UTC) and 4 on 8 Dec (09:37:21 to 09:38:13 UTC). The web log gives "Model output is not valid JSON for facts_document" for each of the 4: the document's answer is cut off at the old app's 1,100-token limit (L-11). Not a database error and not an AI key, quota or spending limit; steps 3 and 4 do not touch the old facts path. The fix (`b8c632f`) is in `b5a93f3`. Elena: another free evaluation on production completed normally after steps 3 and 4.
- **Step 5 (09:42 UTC):** migration `20261128120000_fidrec_sold_upfront` applied alone, in one transaction, with its version recorded.
  - Production now has 46 migrations, the newest `20261128120000`.
  - `get_case_product_readiness_v1` is replaced: its md5 changed from `21181f2f…` to `40604e18…`; still executable by `service_role` only.
  - Called as the old web app calls it, read only, on Elena's own case, it answers `{ready, reason}` with `ready: true` for both packs.
  - `/api/health/live`, the home page and `/pricing` answer 200. `/app`, opened as a page while signed out, goes to sign-in (307).
  - Undo: `undo-5-20261128120000.sql` (not applied).
- **Step 6 (09:50:53 to 09:51:28 UTC):** the seven Edge functions deployed to production from a clean checkout of `b5a93f3` (`--use-api`), one at a time.
  - New versions: bright-function v5, evidence_processed_v2 v3, run_case_extract_v4 v4, run_case_decision_v1 v4, run_report_selfserve_v1 v3 (these five without sign-in check, as before); run_bank_pack_v1 v2, run_fidrec_pack_v1 v2 (sign-in check on, as before). Each one's updated time is between 09:50:57 and 09:51:28 UTC.
  - Unchanged: backfill_embeddings_v1 v1 (11 Nov), url_catalogue v1 (11 Nov), ai_model_health_v1 v3 (23 Nov), each with its sign-in setting.
  - Each deployed function, downloaded back, matches `b5a93f3` file for file, its shared files included.
  - Function log: not read. The Supabase connector has no permission on production, and the other way in is the CLI's stored sign-in, which is not copied. A function starts on its first call, so a start-up error shows on the first call after the deploy.
  - Records: `step6-functions-before.json`, `step6-functions-after.json`, `step6-deploy.log` and `functions-after\` in the release folder. Undo: redeploy the copies in `functions-before\` (59f5420) with the same sign-in settings.
- **Step 7 (09:55 UTC):** `b5a93f3` deployed to the production web app and worker (both on `59f5420` before). Worker live at 09:56:36 UTC, web at 09:58:21 UTC.
  - `/api/health/live` answers 200 `{"ok":true}`; the home page and `/pricing` answer 200; `/app`, opened as a page while signed out, goes to sign-in (307).
  - Web log since 09:55:30 UTC: 205 lines, worker 19; no error line at start.
  - The pages show the packs on sale, not "Coming shortly": production reads `PAID_STAGES_ENABLED` as on. Elena: packs open is the intended state.
- **Before step 9 (one read-only read on Elena's go):** production has no row in `case_purchases`, ever: no purchase and no checkout session since 7 Dec 00:00 UTC, from anyone. The production web log is watched for checkout, webhook and pack failures while Elena makes her two test purchases.
- **Step 9 (Elena, 10:04 to about 10:30 UTC):** the first checkouts failed: 10:04:44, 10:06:34, 10:10:50 and 10:11:33 UTC, Stripe refusing the session ("the `price` parameter should be the ID of a price object"). The web app sent the amount, `18`: `STRIPE_PRICE_ID_SELF_SERVE_REPORT_SGD` held the number, not a `price_…` ID. No session opened, so nothing was charged. Elena set both price settings to the live price IDs and redeployed the web service (build from `b5a93f3` at 10:14 UTC). After that, Elena: both test purchases, bank pack and FIDReC pack, worked and were delivered. The web log from 10:15:46 UTC to the end of the tests has no checkout, webhook or pack failure.
  - On 7bddc3e0, the facts page shows the general failure message without starting a check: the case has more failed readings than the automatic restart limit, so only Try again starts one (L-49).
- **Step 10 (10:30 UTC):** IndexNow accepted the 10 public pages the release changes (HTTP 200); the key file is served and matches. Cloudflare: the HTML pages are not cached (`DYNAMIC`); `/llms.txt`, `/robots.txt`, `/sitemap.xml` and `/pricing.md` match an uncached copy. No page shows "Coming shortly". Nothing stale, so no purge was needed for the check; a purge stays Elena's (no Cloudflare access here).
- **Release complete (Elena, 8 Dec).** Production is on `b5a93f3`. Step 11 is closed (the only short document is Elena's own). Staging deployed to `b5a93f3` on Elena's go (web and worker live by 10:36 UTC; health, home page and `/pricing` answer 200), so the gate run on main can be repeated on 9 Dec.
- **Elena, 8 Dec: L-48's check moves up.** Before any future release, both Stripe price settings must start with `price_`. Added to the release runbook (`docs/runbooks/web-release-and-cloudflare.md`) and to the step 8 checklist of this release's runbook. The code change in L-48 stays on the later list. L-49: the wording is proposed for Elena's approval when it is reached, not tonight.
- **FIDReC pack, empty duties section: why "No duty could be set out" did not print (for the FIDReC update, Elena, 8 Dec).** Seen on Elena's production test pack (case `860fbe3d`, phone-call phishing, bank account and card payments): the heading "The institution's duties and what the records show", the PB-23 note ("This payment is likely not covered by the SRF … The duties below are listed because …") and nothing under it. Cause: the PDF (`lib/server/facts/fidrec-pack-pdf.ts`, line 46) and the pack page (`components/state-machine/layer3/fidrec-pack-view.tsx`, line 81) print the approved sentence only when there are no duties **and** no note (`!institution_duties.length && !duties_note`). The PB-23 note is set whenever every payment is likely outside the SRF (`srfDutiesNote`), so for such a case with no duties the note replaces the sentence, and its own words point at duties that are not there. This is a defect against 4.5 (1) and item 16: the section must say plainly when no duty could be set out. Both are drawn from the stored pack each time, so a fix in the printing also corrects packs already sold. Elena's decision: no fix in #121; the FIDReC update, brought forward, fixes the empty duties section.

**Production runbook (8 Dec).** The steps of 12.64 as a numbered runbook, with what Elena approves, the check and the undo for each: `docs/release/part-b-production-runbook-2026-12-08.md`. Merging #121 into main gives the same files as `a6697a4` (same tree, `7a8cc74`). Nothing is applied to production until Elena gives the go for each step.

**Attempt 2: the Clerk "session not found" lines after 07:06 UTC (agent, 8 Dec).** The staging web log shows `[auth] Supabase token could not be minted` (Clerk 404, session not found) at 07:06:37.7, 07:06:45.8 and 07:06:54.1. It also shows an unhandled Clerk 404 error ("Session not found") in GET /api/cases/[id]/facts at 07:08:16.3, and the same error again at 07:24:23.1. Each line falls in the second the test before it ended (job log): the three runs of `new-account-onboarding.spec.ts:29` "a new account starts its case on the first attempt straight after sign-up" (07:06:37, 07:06:45, 07:06:53); `pack-first.spec.ts:49` "a new account starting at /pricing buys the bank pack" (07:08:16); and `remove-document.spec.ts:23` (07:24:23). Each test deletes its Clerk account in its `finally` block while its page is still open. Deleting the account ends its sessions, so a request the page still has in flight finds no session.
- What the server answered, from the code: where the first token call fails (`getCurrentUser`), the request gets 401 "Unauthorized". Where the first call succeeded and the account was deleted before the second (`createUserClient`, inside `factsCaseAccess`), the error is not caught, and the facts route answers 500 with no body. The browser's side is not recorded: passing tests keep no recording.
- The tests do not expect it, and do not see it either. Every check had passed before the account was deleted, and nothing waits for these requests.
- **It did not happen at 07:01:27 to 07:01:31 in the failing test.** That test revoked its session (not the account) at about 07:00, then signed in again with a new session at 07:01:24. Its answered requests (07:01:26 to 07:01:29) and its Clerk calls at 07:02:08 and 07:02:51 used that new session. The database log shows the save, the job-status reads and the extract completed, which needs both token calls to have succeeded. The web log has no `[auth]` line and no error from 07:00:02 to 07:04:44. A failed token call is answered with 401 or 500; the three requests received no answer at all. Its own account was deleted only in its `finally` block, after the 120 s timeout.
- The unhandled error writes Clerk's trace ID and the session ID ("No session was found with id …") to the log.

**Elena, 8 Dec: order after the release, and the runbook.** Order after #121 is in production: L-37 (agent 2), then L-39 (agent 1), then the guides. The runbook adds: (a) before the migrations, Elena confirms production's latest backup and its time; (b) in the settings step, Elena confirms in Stripe's live mode that the production webhook endpoint exists and is enabled, and that `STRIPE_WEBHOOK_SECRET` is that endpoint's secret; (c) how the code names Stripe prices, and the settings that differ between staging and production, names only; (d) the migrations, the functions, and web and worker are done back to back in one sitting. Step 1 (read only) runs on her go, after attempt 3 counts; nothing before that. Step 9 uses her own account and the made-up document set. The two section 2 items left out of the first version are settled in the runbook: the short-text count stays as step 1(b), and re-reading those documents is step 11, outside the release sitting; the count of unconfirmed differences is dropped, because no confirmed snapshot on production can hold one. Later the same day: step 1(b), the short-document count, is approved as part of step 1 when Elena gives that go; step 11 waits for the counts. Step 8 now has a checklist Elena ticks: the live prices, the webhook endpoint and its five events, the Stripe settings, and the four checkout return settings with the values the code requires (`production` and `https://guidebuoyai.sg`, without `www`). Added to the later list: L-46.

## 13. What one real case needs (counts only, 29 Nov)

A former client's document set, used with her consent, was measured by the reviewer outside the repository. Nothing from the documents is recorded here except counts and layout types: no names, file names, amounts, dates or references. The set is the case this release and the update have to be able to process on production.

### 13.1 The set

| Measure | Count |
|---|---|
| Files | 11, all PDF, 6.3 MB together; the largest is 4.6 MB |
| Pages | 63 |
| Files with their own text | 4: an account statement (17 pages), a card statement (4 pages), a police report (3 pages), a device and login log (1 page) |
| Files that are images only | 7, 38 pages together; one of them is 29 pages of payment alerts |
| Files protected by the bank (the PDF opens with no password but is marked encrypted) | 2: both statements |
| Lines with a date and an amount, by the product's rule (`paymentRows`) | 171: account statement 146, card statement 8, device and login log 17 |
| Payment alerts in the 29-page image file (reviewer's OCR estimate) | about 143, five to a page |
| Text in the four text files, as the product's library reads it | about 48,000 characters |

All 146 account rows fall in one month. The account statement has titled columns for money out, money in and balance. The card statement's rows carry a day and month with no year.

### 13.2 What stops this set today (fix branch at `063c597`)

| No. | Fault or limit | Evidence | Needed |
|---|---|---|---|
| C-1 | **Both statements cannot be read.** `filesOfParts` in `evidence_processed_v2` opens every PDF with `PDFDocument.load(bytes)`. For a protected PDF that call throws, and nothing catches it there | Run with the same library version (`pdf-lib` 1.17.1): both statements throw "is encrypted"; the other nine open. With `ignoreEncryption: true` the file opens, but a part cut from it holds no readable text. `unpdf` reads the text of both. Main and `release/part-b-fixes` do not cut PDFs into parts, so this arrives with the fix branch | A protected PDF that opens with no password is read like any other. The protection has to be removed before the file is cut, not ignored. A made-up protected PDF is added to the tests. **This belongs to #121**, because bank e-statements are commonly protected |
| C-2 | Two files are over 15 pages (17 and 29) | Upload limit `MAX_PDF_PAGES = 15` | Elena decides: a higher page limit, or a way to add a long file in pieces. A customer cannot easily split a protected statement |
| C-3 | 11 files against a limit of 10 | `MAX_DOCUMENTS = 10` | Elena decides the limit for packs |
| C-4 | The set is over the 150-line limit before any reading starts: 171 lines counted | 12.13 | The code reader in use, so rows it reads do not count (12.16) |
| C-5 | 17 of the 171 lines are not payments. A login log line with a date and an IP address is counted, because part of an IP address matches the amount pattern (`\d\.\d{2}`) | `paymentRows` on the log file gives 17 | The count does not take an IP address for an amount |
| C-6 | Even counted correctly, the two statements hold 154 rows, and the person may dispute about 143 to 146 of them | 13.1 | Elena decides whether 150 disputed payments is enough headroom |
| C-7 | The same payments appear twice: as rows in the account statement and as about 143 alerts in the image file | 13.1 | A payment shown by a statement and by an alert appears once, with both documents named as showing it (9.3). This is what the tick list of 12.3 has to handle at this size |
| C-8 | About 143 payments sit in images, where the code reader cannot work and the AI reading has the empty-part fault (12.2) | 13.1 | Reading of image files is proven at this size, or the alerts serve as supporting documents for statement rows and are not a second list |
| C-9 | The tick list would hold about 150 rows | 13.1 | A way to tick all rows of a statement, or all rows in a date range, in one action |
| C-10 | Two files are named as one kind of statement and hold the other | Headings of the two statements | The kind is taken from the content. Where the person's mark and the content differ, the confirm screen asks (PB-22 reads a marked document as marked) |
| C-11 | Card rows have no year | 13.1 | The year comes from the statement date, with a test for a statement that runs across a year end |
| C-12 | A FIDReC pack has never been timed at this size | Test 6 was not measured (12.17 D) | A made-up set of the same shape (13.1) is run through every step, a FIDReC pack included, before the real set is used |

### 13.3 For the update (`feat/fidrec-update`)

- Document kinds beyond statements, bank letters and police reports: a bank alert or notification, a device or login log, the scam message. In this set seven of the 11 files are of these kinds, and they are the records that bear on a bank's duties.
- C-2, C-3, C-6 to C-12 where Elena does not move them into #121.

### 13.4 Rules for using the real set

- The files stay outside the repository and outside OneDrive. Reports give IDs, counts and timings only.
- Consent is held in writing before any run. The case is deleted from staging afterwards.
- Runs are by hand or from Elena's machine, never through the public gate.

### 13.5 A made-up set of the same shape (reviewer, 29 Nov)

Built for C-12 and for testing C-1, C-5 and the limits without real documents. Every name, number, date and amount is invented; the bank does not exist; none of its values comes from the real set. It was handed to Elena as `synthetic-real-shape-set.zip` to keep with the other test files outside the repository.

| File | What it is | Expected |
|---|---|---|
| `01-payment-alerts-screenshots.pdf` | 29 pages, images only | 143 payment alerts: 140 match money-out rows of the account statement, 3 match none |
| `02-device-and-login-log.pdf` | 1 page of text | 17 sign-in lines with a date and an IP address; no payments |
| `03-device-id-screenshot.pdf` | 1 page, image only | |
| `04-police-report.pdf` | 3 pages of text | Report number `TEST-0000-2026` |
| `05-savings-account-statement.pdf` | Protected, 4 pages; holds the card statement | 8 rows with no year: 6 charges, 2 credits, 5 in a foreign currency |
| `06-credit-card-statement.pdf` | Protected, 17 pages; holds the account statement | 146 rows in one month: 140 money out, 6 money in, 133 on one day |
| `07` to `11` | Image-only emails and notices | 1 or 2 pages each |

Totals and the other expected values are in `expected-values.json` inside the zip. The two statements are named as one kind and hold the other, on purpose. Checked with the product's library versions: `pdf-lib` 1.17.1 refuses both protected files and opens the other nine; `unpdf` reads the text of both. By the line rule the set has 172 lines with a date and an amount (146, 9 and 17).

## 14. Later: after #121 and the update (Elena, 29 Nov)

Requirements recorded now and built after both releases. Not to be built in #121 or `feat/fidrec-update` unless Elena moves them.

| No. | Requirement | From |
|---|---|---|
| L-1 | **One source for each payment.** Where a bank statement and payment alerts (SMS or screenshots) show the same payments, the two are compared with each other. The bank statement is the primary source. An alert is used as the source only where the statement is missing. A payment is listed once, and the outputs name the documents that show it | 13.2 C-7 |
| L-2 | **Payments read from images at scale.** A file of alerts holding over 100 payments is read reliably by the AI, with the same proof as a statement (12.2), or serves only as a supporting document for statement rows | 13.2 C-8 |
| L-3 | **A file whose name or mark does not match its content.** The kind is taken from the content. Where the person's mark or the file name says another kind, the person is told and asked on the confirm screen | 13.2 C-10 |
| L-4 | **Adding and editing payments.** A person can add a payment no statement shows, or correct one, on the confirm screen. A new screen: it needs wording, building and browser testing. Until then a difference from the amount lost is confirmed with the tick box, and statement payments are ticked | 12.46 (Elena, 30 Nov) |
| L-5 | **Type-of-scam gap** (Elena, 1 Dec). A person who paid a seller by bank transfer has a bank involved, so passes the institution question on `fix/out-of-scope-story` and is not told that this kind of scam is outside what GuideBuoy supports. It needs a view on the type of scam. | Elena, 1 Dec |
| L-6 | **Step 3 chooses the institution from the institutions list, with "Other".** Today any text except a blank or a placeholder is accepted as a name. | Elena, 1 Dec |
| L-7 | **At the release of `fix/out-of-scope-story`:** run the signed-in tests, including the one changed on that branch, and deploy the two older report functions `run_case_extract_v4` and `run_report_selfserve_v1`. | Elena, 1 Dec |
| L-8 | **Before `fix/out-of-scope-story` goes to a gate:** the signed-in tests run with the branch on staging, including `pack-first.spec.ts`, after the FIDReC update and its migrations are on staging (see 12.62). | Elena, 2 Dec |
| L-9 | **The confirm screen shows the same "please confirm the dates" message up to three times** (not urgent, optimisation; Elena, 3 Dec, from her walkthrough of `b8c632f`). When the dates of finding out, telling the bank and reporting to the police each sit against the same payment dates, the screen shows one date check for each, and each repeats the payment range and the same request. Staging case `8010b3fe`. Look at showing one combined check. Any new wording needs her approval. Nothing is changed now. | Elena, 3 Dec |
| L-10 | **Items to clean up after the release** (not before; each deletion needs Elena's go). **Staging:** case `09f9804c` and its test account `user_3MsHGPM…` (paid check, 2 Dec); demo cases `f08e0b49`, `8da8dc6b`, `d405b516` (free evaluation, 3 Dec, each with its own demo account, address `gb.demo.<time>+clerk_test@example.com`); demo case `8751f9a2` with its demo account (FIDReC pack bought on staging with the Stripe test card, S$188). **Production (Elena's own account, made-up story, 3 Dec):** demo cases `896453f7`, `7bddc3e0`, `860fbe3d` and their uploaded files (counts only: 2 documents each). | Elena, 3 Dec |
| L-11 | **Production: a document the AI reads as malformed JSON leaves the person on "Checking your story against your answers and documents" with no end and no message.** Seen 3 Dec on production (`59f5420`): the fact check failed on every retry ("Model output is not valid JSON for facts_document"), the screen kept saying it takes under two minutes. Also, on staging, a document whose amounts the AI does not repeat as in its text is rejected with `document_readings_differ` and the checklist keeps saying "1 document is still being read". Both need an end state with words. Wording needs Elena's approval; nothing is changed now. | Agent, 3 Dec |
| L-12 | **Production reads a statement of over about 14 payments as its first and last rows only** (a statement of 112 identical transfers gave two rows; PR #121 offers the rest under "Tick all"). Recorded so the Charline-size case is a test for the #121 release. | Agent, 3 Dec |
| L-13 | **How far each case got after sign-up, on the Analytics page.** A third section beside Analytics 1 and 2 (whose journey steps end at "case created"): for each case, started, questions answered, fact check done (or failed), items answered, free evaluation finished, paid; the number of items still open and how many of them stop the free result; Elena's own and test accounts hidden by default. Computed from the tables only, as Analytics 1 is: no new tracking, no database change, no privacy change. Until it is built, a read-only script outside the repository gives the same table: `C:\guidebuoy-backups\ops\case-funnel.cjs`. Its list of facts the free result needs copies `FREE_REQUIRED` in `supabase/functions/_shared/facts/keys.ts`; the page should use that list, not a copy. Found on 6 Dec: production case `f4ffbfe8` stopped after the fact check with 13 open items (5 of them blocking the free result), and nothing showed it. | Elena, 6 Dec |
| L-14 | **All the main FIDReC complaint types, starting with the three most common: mis-sold investment products, rejected insurance claims, and scams and fraud.** Today (production, 6 Dec) `cases.claim_type` allows `phishing_scam`, `mis_sold_product` and `denied_insurance`, but every case is created as `phishing_scam` (the bootstrap default), and the questions, the fact model (`scam_type` lists scam kinds only), the facts the free result needs and the packs are all built for bank scams. Each type needs its own story check, questions, facts, free evaluation and packs, and the case type must be decided from the story rather than defaulted. Includes L-5 (scams GuideBuoy does not support). The order of further types to be checked against FIDReC's published complaint figures. Production case `f4ffbfe8` (6 Dec, counts only) is probably such a case handled as a bank scam. | Elena, 6 Dec |
| L-15 | **The case type is read from the story after sign-up, and a person whose case is not a scam is told before any questions.** The story and sign-up stay as they are. Straight after sign-up, before the person reaches "My cases" or the first question, the AI reads the story and sorts it into one of the three types `cases.claim_type` allows: `phishing_scam`, `mis_sold_product`, `denied_insurance`; the case is saved with that type instead of the `phishing_scam` default. For `mis_sold_product` or `denied_insurance`, a message appears before any question, so the person does not spend time on questions that do not fit. **Decided and wording approved by Elena on 6 Dec: see 14.1.** The old router's classifier (`/api/router/classify`, Gemini) exists, but only the old `/router` pages use it. A part of L-14; L-13's funnel shows how many cases it stops. | Elena, 6 Dec |
| L-16 | **Each card on "My cases" shows how far that case has got.** Today every card looks the same: "Scam and fraud case", the bank's name and the date it was last updated (`app/(case)/app/page.tsx`), so a person with several cases has to open each one to find it. Found in the walkthrough on 6 Dec (step M2, "choose a case whose free evaluation is unfinished"). Each card gets a small status label in a bottom corner, one line per stage the case has reached: **Free evaluation:** not finished / finished. **Bank pack:** not finished / finished (shown once bought). **FIDReC pack:** not finished / finished (shown once bought). Free evaluation finished = a `case_fact_snapshots` row with stage `free` (as L-13's funnel counts it). "Finished" for a pack means the pack has been made, not only paid for; which record proves that is to be confirmed when it is built. Read from the tables the page can already read, no new tracking. The labels must not rely on colour alone. Exact wording needs Elena's approval. | Elena, 6 Dec |
| L-17 | **First priority for the update: a tick must not start a full fact check.** Each tick of a payment saves a new answer; a new answer changes the fact check's input, so the next read of the screen runs a whole new fact check with an AI call. The box shows the saved state and is locked until both finish, so it turns on, off and on again over about 10 s and seems to freeze. Staging case `b6c9a8b8`: 7 AI calls and 16 fact-check runs in 40 s while ticking. A tick changes only what is compared, never what is read. 12.63, A7. | Elena, 7 Dec |
| L-18 | **Count payment lines only after every file is read, and before any fact-check call.** Today the count takes only the files already read, so a case over 180 lines starts a fact check, shows payment lines, then switches to "Too many payment lines" (12.63, F1 to F3: 136 AI calls in one case). Whether files over the limit should be read at all is part of this. | Elena, 7 Dec |
| L-19 | **The Bank dispute pack button on the free evaluation says "Get Bank dispute pack"; the home page says "Prepare my Bank Complaint".** One wording, approved by Elena. 12.63, A7. | Elena, 7 Dec |
| L-20 | **Stripe checkout for the bank pack took 10 to 15 s to load** (B1; the FIDReC checkout in B2 loaded at once). Cause not traced: no timing is recorded for creating the checkout. 12.63. | Elena, 7 Dec |
| L-21 | **Back on the confirm screen of a case whose facts are confirmed, there is no documents section to change the files** (H2). Cause not traced. 12.63. | Elena, 7 Dec |
| L-22 | **Choosing the disputed payments from a full bank statement:** review the process of loading whole statements and marking which payments are disputed, as not all of them will be. Works today; needs polish and stricter logic. With L-4. 12.63, K2. | Elena, 7 Dec |
| L-23 | **"Payment cancelled" always returns to "My cases", with one message.** Today, after a cancelled bank pack the only way back is "Back to free draft"; after a cancelled FIDReC pack there is no way back, only "Try again" (`dashboard-client.tsx` offers the way back for `self_serve_report` only). From the home page the person already returns to "My cases" with "Payment cancelled. You have not been charged." 12.63, M3, M4, N1. | Elena, 7 Dec |
| L-24 | **The FIDReC pack flow shows "Where are you with your bank?" twice:** a short version first, then after the story a fuller one. Review the flow (see also PB-19). 12.63, N3. | Elena, 7 Dec |
| L-25 | **A switch for the FIDReC pack alone,** as `BANK_PACK_ENABLED` is for the bank pack, so either pack can be sold or held on its own. Today `PAID_STAGES_ENABLED` turns both on. 12.64. | Elena, 7 Dec |
| L-26 | **A way to make a pack again** (for example a FIDReC pack whose duties section is empty), recorded and approved, without removing the stored pack by hand on production. The customer keeps the first pack until the new one exists ("a pack is never reduced"). 12.64. | Agent, 7 Dec |
| L-27 | **Say when the AI spend limit is reached.** OpenAI's `organization_spend_limit_exceeded` (6 Dec) showed as "Please try again in a moment", which cannot help; it should read as the daily pause does, and alert Elena. 12.63, 12.64. | Agent, 7 Dec |
| L-28 | **After three failed automatic readings during an AI outage, the page shows the general message,** not the "service unavailable" one (L-27): once the automatic restarts are used up, the next answer is "Facts are not available right now". 12.68. | Elena, 7 Dec |
| L-29 | **The FIDReC button reads "Prepare my FIDReC Complaint",** in line with "Prepare my Bank Complaint" (L-19). Today it reads "Prepare my FIDReC case". Button only, as L-19. Recheck of 72d6811. | Elena, 7 Dec |
| L-30 | **A line on screen when the confirm step reopens because a document was removed or added.** Today the only sign is a fact card marked To check, and when no value changes nothing is shown at all. Wording approved by Elena on 7 Dec, both lines: removed, "You removed a document after confirming your facts. Please check them again before we continue."; added, "We've read the document you added. Please check your facts again before we continue." Recheck of 72d6811, case 0293dd15. | Elena, 7 Dec |
| L-31 | **A payment tick is lost when the same file is uploaded again.** The tick names the payment by the document's content key; a new upload of the same statement gets a new key, so the earlier tick no longer counts and the person must tick again, with no message saying why. Recheck of 72d6811, case 0293dd15 (ticked 15:43, A1 removed and uploaded again, ticked again before 15:47:27). | Elena, 7 Dec |
| L-32 | **The confirm screen can show an older state than the server.** The screen said "Everything is confirmed" while the server refused with "Some facts still need an answer"; the Confirm button is greyed out only when the screen itself knows a payment is unticked, so the screen was showing an earlier fact check. Not reproduced yet; Render keeps no request logs and the server does not record refusals. Recheck of 72d6811, case 0293dd15. Also seen by the agent on 7 Dec (case 5c4e699a, bank step): for about 5 to 10 seconds after "Remove", the screen showed "Your facts haven't changed" with Continue greyed out and "Checking your facts…", before the facts reopened; the server refused the old facts throughout (HTTP 409). Elena, 7 Dec: recorded here, not a fail of item 1. | Elena, 7 Dec |
| L-33 | **The paid-pack test checks the browser window after Back.** `paid-pack-journeys.spec.ts` ("the free evaluation, then the FIDReC pack"): after Stripe and Back, check that the window is not 0 px and fail with a clear message naming it, instead of a 30 s "outside of the viewport". For the FIDReC update. 12.71. | Elena, 8 Dec |
| L-34 | **Find what in the real flow sets off the 0 px window.** 1 in 10 Backs from Stripe in Chromium on staging, 0 in 100 on a bare page, 0 in 10 in iPhone Safari; the window stays 0 for the tab and the browser stops drawing (12.71). For the FIDReC update. | Elena, 8 Dec |
| L-35 | **Other read-only database calls have no second attempt on a lost connection.** Gate run 47874868074 (12.72): one readiness read never reached the database. That read now gets one second attempt (`a6697a4`); the app's other read-only database calls still fail on the first lost connection. | Elena, 8 Dec |
| L-36 | **A pack already made is never marked out of date when the facts behind it change.** The case page shows a finished pack by its status alone, and the PDF and Word downloads read only the stored pack (`dashboard-client.tsx`; `fidrec-pack` and `bank-pack` download routes). Only the free evaluation carries the "Your facts changed since this evaluation" mark. Found while checking what the update's switch does to packs already made (`check/switch-readiness`, `switch-readiness.test.ts` (b)). Any new wording needs Elena's approval. With L-26. | Elena, 8 Dec |
| L-37 | **Public page wording, shipped straight after #121 reaches production and before the ads are expanded** (Elena, 8 Dec; 14.3). Wording only: the FIDReC time-limit line and the fourth step of the route strip | A review of the homepage copy, 8 Dec |
| L-38 | **Search and AI search indexing is verified on the live site, not only in the code** (Elena, 8 Dec; 14.4). The code already serves robots.txt, a sitemap and named rules for AI crawlers; nothing shows that the live site, Cloudflare, Google and Bing agree with it | An outside review of the homepage, 8 Dec |
| L-39 | **First change after #121 is in production (1 of 5, in this order): a time limit in the browser on the save.** When it runs out, the page re-reads the facts. It continues if the answer is there, and otherwise shows the existing "Something went wrong. Please try again." Check first that repeating a save is safe. From gate attempt 2 (12.72): the server completed the save, the answer never reached the browser, and the screen stayed on "Saving…". | Elena, 8 Dec |
| L-40 | **2 of 5: a start line for every API request in the middleware, and an end line on capabilities, job-status, facts, payment-limit, the save and extract.** Today a successful request writes nothing, so the log cannot show whether a request arrived or when it finished (12.72). | Elena, 8 Dec |
| L-41 | **3 of 5: server-side time limits, sized from what L-40 measures.** The Clerk token call, the Supabase calls and the Edge proxy fetch have no limit of ours; Node's defaults allow up to 300 s (12.72). | Elena, 8 Dec |
| L-42 | **4 of 5: the two sign-in token calls per facts request.** `getCurrentUser` and then `createUserClient` each ask Clerk for a token, so each facts request makes two Clerk calls (12.72). | Elena, 8 Dec |
| L-43 | **5 of 5: staging and production web run at about 85% of a 512 MB limit.** Raise production's plan before the ads are expanded. | Elena, 8 Dec |
| L-44 | **The facts route answers "not signed in" when the session no longer exists.** Today, when the account or session is gone between the two token calls, `createUserClient` throws Clerk's 404 and the route answers 500 with no body (12.72, 07:08:16 and 07:24:23). | Elena, 8 Dec |
| L-45 | **The log scrub covers session and trace identifiers in that error.** The unhandled Clerk error writes Clerk's trace ID and the session ID to the staging log (12.72). | Elena, 8 Dec |
| L-46 | **Checkout refuses to start when the Stripe price's amount or currency differs from the catalogue**, so a wrong price can never take money without a pack. Today the price is read from a setting and checked only at fulfilment (amount 1800 or 18800 cents, currency `sgd`). A wrong live price takes the money and makes no pack. | Elena, 8 Dec |
| L-48 | **A checkout Stripe refuses outright is shown as "Checkout setup is pending reconciliation" with a Try again that cannot work.** Seen 8 Dec on production: a price setting held the amount (`18`) instead of a price ID; every try got the same message. A refusal (a 4xx from Stripe, not a timeout) should end the reservation and say the pack cannot be bought just now, and the log should say "refused", not "ambiguous". The release checklist should also check that both price settings start with `price_`. | Agent, 8 Dec |
| L-49 | **A case over the automatic restart limit shows the general "We couldn't check your facts just now" without starting a check.** Seen 8 Dec on 7bddc3e0 (10 failed readings from the old app): the page's own request is refused with no log line; only Try again starts a check. Wording that says to press Try again, and a log line for the refusal. Wording needs Elena's approval. | Agent, 8 Dec |
| L-50 | **For the FIDReC update: the AI sets out no duties for card, mixed and "other" payments.** Staging, 73 FIDReC packs (20 Nov to 8 Dec), read 8 Dec, counts only. 18 have no duties. By payment kind: bank account transfers only, 2 empty of 53 (both written with the fixed wording, which has no duties); account and card together, 7 of 9; payments of kind "other", 8 of 9; no confirmed payments, 1 of 1. By SRF: 3 empty packs are outside the SRF (2 printed the PB-23 note with nothing under it); 6 are SRF cases that should have had duties (all SMS phishing, account and card payments, written by the AI); 9 cannot be assessed ("other" payments, or none confirmed). In 8 of the 18 the AI's first answer already had no duties with 12 clauses given; no check removed any. Scam type does not decide it. Production example: Elena's test pack, case `860fbe3d` (phone-call phishing, account and card payments). | Agent, 8 Dec |
| L-51 | **The confirm screen's "Save answer" stayed disabled in a paid-pack journey.** Real failure of gate run 48076455242 (8 Dec, `df12d90`): `paid-pack-journeys.spec.ts:90`, "the Bank dispute pack bought first, without the free evaluation", chromium-1440. The first "To check" card's "Save answer" stayed disabled for 30 s and was not saving; the button is disabled when the card holds no answer. **From the recording (Elena decrypted it, 8 Dec):** no request was pending. The second answer was saved (POST 200 in 1.55 s) and the facts reload answered 200 in 2.49 s; the test read the next card 0.1 s after that answer, before the page had redrawn. It saw a ticked box (the card it had just answered, still drawn as "To check"), so it ticked nothing. The page then redrew: the first open card became "The payments you dispute", nothing ticked, so "Save answer" stayed disabled. For the next 30 s the page made only its usual status checks (all 200, about 0.6 s each). A timing fault in the test helper (`resolveOpenFindings`), not seen as a fault of the page; to be proven by the failing test. Production carries the same code (`b5a93f3`). After the guides: failing test first, then the fix, one commit. **Fixed in PR #178 (`8a2648e`, Elena's go 9 Dec; test files only, no staging):** a stand-in confirm screen in the public lane (Playwright routes; save, facts reload, redraw 400 ms later) failed before the fix exactly as the gate run did ("Save answer" disabled, 30 s); the helper now waits until the answered card no longer shows "To check"; the test passes in all four browser projects; contracts 920 (919 passed, 1 skipped), type check and lint clean. PR checks passed (run 48299321241: the new test ran in all four browser projects; public lane 596 passed, 8 skipped). **Merged into main 9 Dec as `1cbaf198` (Elena's go)**; the commit number given to the update lane. Its signed-in callers first run at the next full gate run. | Elena, 8 Dec |
| L-52 | **The guides say the FIDReC pack sets the bank's records against "the bank's own terms"; at the first release of the update that is true for DBS only.** OCBC's and UOB's terms are set aside for the first release (15.11, accepted defect 3), so a pack against either cites no terms of its own. Two sentences say it of the pack: `content/guides/fidrec-adjudication-what-to-expect.md` line 67 ("…the bank's technical records set against the SRF, the EUPG and the bank's own terms…") and `content/guides/learnings-from-real-cases-stolen-digital-token.md` line 118 ("…a side-by-side comparison… with the SRF, EUPG, ABS code, MAS notices and the bank's own terms…"). Closes when OCBC's and UOB's terms are held, or when the sentences change; Elena chooses. To fix the week of 14 Dec. | Elena, 9 Dec (14.3, `b33706a9`) |
| L-53 | **The signed-in FIDReC timeline messages still say "the bank has answered"; same wording fix as L-37.** `lib/journey/fidrec-timeline.ts`: "FIDReC takes a complaint after you have complained to your bank, and the bank has answered or four weeks have passed. …" (before payment) and "FIDReC takes a complaint once your bank has answered and the matter is not resolved, or four weeks after your written complaint (Rule 13(1)(i)). …" (new-case screen). An acknowledgement is an answer; the public sentence now says "final reply" (14.3). They stay as they are for now; new wording needs Elena's approval, then failing test first (`tests/contracts/cr2-fidrec-timeline.test.ts`). | Elena, 9 Dec |
| L-54 | **The public lane's reference screenshots show both paid packs as "Coming shortly"; production has sold both since 8 Dec.** The public lane never sets `PAID_STAGES_ENABLED`, so home and pricing are drawn with the packs off, a look customers no longer see (every current home and pricing baseline carries the badge; it came in on 17 Nov, `d650a649`). The lane draws home and pricing with both packs on, to match production, and the baselines are re-taken from CI renders; Elena looks at the new images. Not in the L-37 release: gate run 48271920832 on `fee7dcbe` stands as it is. | Elena, 9 Dec |
| L-55 | **The upload check sends `gemini-3.8-flash` `thinking_budget: 1024` and `temperature: 0.1`; both are deprecated for that model.** Google's docs (read 9 Dec): Gemini 3 and later models take `thinking_level` (for `gemini-3.8-flash`: low, medium (the default) or high; no off setting, and `minimal` returns an error), and temperature is deprecated and ignored from Gemini 3.6. The docs do not say what this model does with a budget. `evidence_processed_v2`, `readPart`. No change in the release commit. In the U-27 release (15.13) the request moves to `thinking_level`, with a check that uploads read the same before and after. | Elena, 9 Dec |
| L-56 | **An institution's report with an SMS table is read in part with no flag.** The report's text goes through the same reading as the alert screenshots (the GPT fact reading that failed the U-12 proof of 9 Dec: 141 of 143 timed lines kept), but the whole-or-nothing rule (`lib/server/facts/document-parts.ts`, `completeAlertsOnly`) applies only to files the upload check classed as `PAYMENT_ALERT_SCREENSHOTS`. Read as `bank_access_record`, each SMS line becomes an entry of the institution's own record (`supabase/functions/_shared/facts/extraction.ts`, document types); read as `bank_correspondence`, the table gives nothing. In both cases nothing compares the table's timed lines with the entries, so a partial reading is used as the institution's record, or dropped, and nobody is told. The fix: the same count of timed lines against entries for an institution's record, and a flag where they differ; wording needs Elena's approval. Found by the agent, 9 Dec, answering U-27.7's first question (15.13). No change to the release commit. First after the release, with U-27. | Elena, 9 Dec |
| L-57 | **Full card numbers and identity numbers in an upload are kept and sent on.** The upload reading is told to transcribe "preserving numbers exactly" (`supabase/functions/evidence_processed_v2/index.ts`, `TRANSCRIBE`), and nothing on the upload path masks them. Kept: the stored file; `case_documents_content` (`text_content`, `content_json.raw_text`); `case_document_chunks.chunk_text`; quotes in `case_document_extractions`; quoted lines and saved model answers in `case_fact_candidates`. Sent: to Gemini (the file) and OpenAI (the text) for reading, and, for a document that is not a technical record (an investigation report, a letter), its excerpts to the pack's writing model unmasked (`update/model-guard.ts` strips only device, token and IP values). Masking exists only in the triage routes (`app/api/router/classify`, `questions`) and in one executive-summary line ("card ending NNNN"). The fix follows U-27.7's redaction rule (a code as `[code]`, a card number as its last four digits, an identity number as `[id]`) at the point the text is stored, with a check that refuses text where one is left; what happens to text already stored is Elena's decision. Found by the agent, 9 Dec, answering U-27.7's second question (15.13). No change to the release commit. First after the release, with U-27. | Elena, 9 Dec |
| L-47 | **Closed (Elena, 8 Dec): the case is hers; no repair needed.** ~~The one production case with a short document is repaired by a fresh upload after the release, on Elena's decision.** Runbook step 1(b): 1 document under 500 characters a page, in 1 case, 5 days old on 8 Dec, with no finished free evaluation. The case is on one of Elena's own accounts (checked read only, 8 Dec), so no customer received anything built on the short text and no customer message is needed. Nothing is done on release night; step 11 (re-reading stored files) is not used for it.~~ | Elena, 8 Dec |

### 14.1 L-15: Elena's decisions and approved wording (6 Dec)

Elena approved the text below in full on 6 Dec. It replaces the first wording recorded in L-15, including the date "Q1 2027", which is not shown.

**Where and when.** Built on `fix/out-of-scope-story`, which already asks before sign-up whether a bank, card company, e-wallet or insurer is involved. A person with a mis-sold investment or a rejected insurance claim answers "Yes" to that question, signs up and reaches this check; only a story with no institution is stopped earlier. Both changes the same first step, so they are released together, after the FIDReC update is on production. Nothing merged or deployed without Elena's go. Failing tests first.

**Decisions.**

1. **Options on the message:** a tick box "Email me when GuideBuoy can prepare this type of case, and keep my story until then" (unticked by default; the tick and its time are recorded), "Save and finish", and "My case is a scam or fraud, continue" (for when the AI is wrong). Without the tick, no later email may be sent: the story was given for an evaluation, not for marketing.
2. **AI unsure:** the person picks the type. Never default to scam.
3. **Model:** the same provider and settings as the fact check, storage off, so the privacy notice does not change. The check runs only after sign-up, when the terms have been accepted.
4. **Pay-first customers are checked too**, as soon as they submit their story: someone who paid for a case GuideBuoy cannot prepare is told at once, not after the questions. The agent proposes what a paid person sees; no screen offers a refund, so it points them to info@guidebuoyai.sg to put it right (Terms 6.4). That wording needs Elena's approval.
5. **No date on screen.** Any further wording needs Elena's approval.
6. **The message says that FIDReC's time limits still apply while they wait**, so no one loses the right to file by waiting for GuideBuoy. This is procedural information, not advice.
7. **Report before release:** where the consent is stored, how long a parked story is kept, and whether the privacy notice needs a line for the later email. No email is sent by this change.

**Approved wording** (the bracket shows the type the AI found, one of the two):

> **We can't prepare this type of case yet**
> Your story looks like a [mis-sold investment product / rejected insurance claim]. GuideBuoy currently prepares scam and fraud cases. We are building support for this type next.
>
> FIDReC's time limits still apply while you wait. Don't delay filing because of us.
>
> ☐ Email me when GuideBuoy can prepare this type of case, and keep my story until then.
>
> [Save and finish]  [My case is a scam or fraud, continue]

**Also recorded.**

- **The later email** (a separate change, sent only to those who ticked) must not repeat the story: email is not private. It is personalised by the type of case and the name, and links back to sign in, where the story is waiting.
- **No outcome claims in customer wording**, such as "improve your chances" in mediation or adjudication. Say what a pack does: it sets the person's records beside the rules that apply.
- **Google Ads:** check which search terms bring people with case types GuideBuoy cannot yet prepare (such as production case `f4ffbfe8`, 6 Dec; whether it came from a paid click is not known, as the journey record is not linked to cases), and decide on purpose whether those clicks build the waiting list or are spend to stop.

### 12.33 Reviewer's check of the proposed fix for protected PDFs (29 Nov, 19:25)

The agent proposes `@cantoo/pdf-lib` 2.11.1 for C-1 (12.32). Checked outside the repository, on the made-up set and on the real set:

- Opened with no option, it refuses both protected statements, as `pdf-lib` 1.17.1 does. Opened with `{ password: "" }`, it opens both, in both sets.
- A three-page part cut from the account statement that way is not encrypted and holds its text: 30 dated rows, ten to a page, in both sets. With `ignoreEncryption` on the old library the same part held no text (13.2).
- Registry facts: MIT licence; source `cantoo-scribe/pdf-lib` on GitHub; first published March 2021; 122 versions; 2.11.1 published 15 Sep 2026. Four dependencies with open version ranges (`tslib`, `culori`, `fflate`, `node-html-better-parser`), so they are fixed only by a lock file.

**Conditions the reviewer suggests, for Elena's decision:**
1. The exact version is pinned wherever it is imported. The document reading runs in the Edge function `evidence_processed_v2`, which names its libraries itself (`npm:` lines); a development dependency of the web project does not reach it.
2. It is used only where a customer's PDF is opened to be cut into parts. The code that writes pack PDFs keeps the present library.
3. A test with a made-up protected PDF checks that each part holds the same text as the same pages of the original.
4. A PDF that needs a real password is still refused, with the approved "We couldn't read this file" sentence.

### 13.6 Rows that repeat: what the first made-up set did not test (reviewer, 29 Nov, 21:45)

**Found by counting in the real account statement** (counts only). Of its 146 rows:

| Measure | Count |
|---|---|
| Rows that share their date and amount with another row | 131 |
| Largest group with one date and one amount | 116 |
| Distinct pairs of date and amount | 20 |
| Rows in that largest group with the same first description line | 116, all the same |
| Rows in that largest group told apart by the lines under the row | 116: two reference lines differ in every row |

Each of the 146 rows is a separate payment. The first made-up set (13.5) had 144 distinct pairs of date and amount, so it could not show a fault here.

**C-13, requirement (wording corrected 30 Nov, after 12.40).** Rows with the same date and amount are separate payments. Within one document nothing is ever merged. Across two documents a row counts once only where everything that identifies it is the same: date, amount, currency, card digits and the description with its reference lines. That is one transaction seen in two documents, such as a monthly statement and a transaction history, and counting it twice would overstate the loss. Rows that agree on date and amount but differ in any of the rest stay separate. This is what `e6ca815` does; the earlier wording, "unless they are the same row of the same document", was too narrow.
1. The code reader keeps the reference lines under a row as part of that row, so the rows stay distinct.
2. No step merges or drops payments because their date, amount and first description line are equal: not the joining of a document's parts, not the adding together of two statements (12.39, fault 5), not the confirm screen. The comparison across documents uses the whole description with its references; if it is shortened for comparing, the shortened text must still hold the references.
3. Matching a payment to the document that shows it is one to one: a document row supports one payment, and 116 equal rows support 116 payments (12.39, fault 1).
4. The tick list shows enough of each row, the reference included, for a person to tell equal rows apart.
5. Every output lists all 146 rows and the total is their sum.

**Version 2 of the made-up set** has this shape and is on Elena's machine at `C:\guidebuoy-backups\page-limit-test\real-shape-v2\`, with a README and `expected-values.json`: 116 rows of one date and one amount, groups of 9 and 6, 131 rows sharing date and amount, each row with two reference lines of its own; 140 money out and 6 money in; the alerts file mirrors the 140 with a time of its own on each alert. Version 1 stays in `real-shape` for the results already recorded.

**Asked of the agent:** run version 2 through every step and report, for each step, how many payments are listed and their total. State what makes two rows "the same row" in the fix for fault 5, and whether any step compares payments by date and amount alone.

### 14.2 The FIDReC update list (Elena, 7 Dec)

Items Elena has put on the FIDReC update, in order. Nothing here is built before her go; failing tests first.

| # | Item | Raised |
|---|---|---|
| F-1 | **Payment date rule.** When sources agree on a payment and one has no date, the version with the date is kept, and a statement's version is preferred over the story's. Today a missing date matches any date and the merged payment keeps the first source's version, so a story read without the date wins (recheck of 72d6811, case 9af1c675: "Not known" / "Date not given" while the statement shows 3 Oct 2026). On staging, 22 Nov to 7 Dec: of the outputs made from such facts, 5 of 23 free evaluations, 8 of 9 bank packs and 7 of 11 FIDReC packs print the date as not known (the other 18 evaluations store no payments table). About half a day; `supabase/functions/_shared/facts/reconcile.ts` and `tests/contracts/facts-reconcile.test.ts`; web service only, no migration. **Risks:** (1) a payment that gains a date changes the confirmed facts, so any existing case read again after the deploy shows its evaluation as out of date and asks for the facts to be confirmed again before a pack (on production, customers with such cases); (2) a payment that now has a date can raise a date check ("Tick the box above to continue") that the gate helpers do not tick, so the free-evaluation and paid-pack tests are run against staging before any gate. | Elena, 7 Dec |

### 14.3 L-37: public page wording approved by Elena (8 Dec, 14:19)

Not in #121: a change there restarts the gate count. One wording-only change after #121 is in production.

**Why.** Today's line, "Go within 6 months of your bank's final reply, or 4 weeks after a written complaint the bank hasn't resolved.", reads as two windows. Four weeks is the earliest point a person can go to FIDReC without an answer (Rule 13(1)(i)); six months after the final reply is the latest (Rule 13(1)(ii)). The fourth route step promised preparation for mediation and adjudication, which the pack does not give.

| Where | Today | Approved |
|---|---|---|
| `FIDREC_TIME_LIMIT` in `lib/harbor/packs.ts`: the small text under route step 3 on the homepage, and the "What is FIDReC?" box on the homepage and pricing cards | "Go within 6 months of your bank’s final reply, or 4 weeks after a written complaint the bank hasn’t resolved." | "Go to FIDReC once your bank has answered, or after 4 weeks without a resolution. File within 6 months of your bank’s final reply." |
| Route step 3, title and line | "Bank gave its final reply" / "If you disagree, you can take it to FIDReC. Time limits apply." | Unchanged, confirmed |
| Route step 4, title | "At FIDReC" | "Filing with FIDReC" |
| Route step 4, line | "Prepare for mediation and adjudication with a complete case pack." | "Set out your timeline, key facts and evidence in one case pack for your FIDReC complaint." |

- The link under steps 3 and 4 stays "FIDReC escalation pack".
- The refunds line on the pricing page stays as it is for #121; it is replaced with the update (W-14).
- Any test that holds the old sentences word for word is updated in the same change.


**Taken over by agent 1 (Elena, 9 Dec).** `fix/l37-public-wording` (`91f5a0d`) brought up to main: merge `4e8bbc5` of `8e1fbf2`; the branch differs from main only in `lib/harbor/packs.ts` and `tests/contracts/home-pricing.test.ts`. Contracts and release tests 918 (917 passed, 1 skipped), type check and lint clean, production build passes (100 pages, 12 guide pages). The new time-limit sentence is on the home page, /pricing, /faq (and its FAQ structured data) and /resources, and in their markdown copies; route step 4 is on the home page only. The guides agree with the time limits. Points for Elena, nothing changed: the adjudication and mediation guides describe the FIDReC pack in terms of those stages; the guides page groups guides under the heading "At FIDReC"; "once your bank has answered" is broader than the guides' "once the bank's internal process has not resolved your complaint". Pull request and staging deploy wait for Elena's go.

**Changed and approved by Elena, 9 Dec, 13:13.** `FIDREC_TIME_LIMIT` now reads: "Go to FIDReC once your bank has given its final reply, or after 4 weeks without a resolution. File within 6 months of your bank's final reply." Elena: "this change in language is approved". It replaces "once your bank has answered" in the table above: an acknowledgement is an answer, and the sentence that follows already says "final reply".

- **The two guide sentences stay** (adjudication guide, "GuideBuoy's FIDReC pack is written for adjudication: …"; mediation guide, "Before mediation, GuideBuoy's FIDReC pack gives you …"). They describe what is in the pack.
- **The "At FIDReC" heading on the guides page stays.**
- **Defect to log, for next week** (Elena: "let him agent 2 to log this as a defect ticket and we can fix it next week"): the adjudication guide says the pack sets the bank's records against "the bank's own terms". At the first release of the update that is true for DBS only; OCBC's and UOB's terms are set aside (15.11, accepted defect 3). It closes when those terms are held, or the sentence changes. Logged as **L-52** (section 14).

**Code changed (agent 1, 9 Dec).** `defdf6c` on `fix/l37-public-wording`: the test was changed first and failed (1 of 5 in `home-pricing.test.ts`), then `lib/harbor/packs.ts`. Contracts and release tests 918 (917 passed, 1 skipped), type check and lint clean, production build passes in 78 s (100 pages, 12 guide pages). The new sentence is on the home page, /pricing, /faq and /resources and in their markdown copies; no public page keeps "once your bank has answered". Still in the app, not changed, for Elena: the two FIDReC timeline messages in `lib/journey/fidrec-timeline.ts` ("the bank has answered or four weeks have passed"; "once your bank has answered and the matter is not resolved"), shown to a signed-in customer before payment and on the new-case screen.

**One release, PR #172 (Elena, 9 Dec).** Elena: "can you add these new articles to the release as well?" Guide 13 (#170, `feat/guide-13-legal-action`, with her two reviews applied) and the Emotional support page (#171, `feat/resources-support`) are merged into `fix/l37-public-wording` (`64d3165`, `169801e`); #170 and #171 are closed in favour of #172. The one conflict, the end of `docs/guides/review-checklist.md`, keeps both entries. With the Bing file (14.4) the release is content only, under 4.7.
- Checks on `339dc2e`: contracts and release tests 920 (919 passed, 1 skipped), with and without CI's placeholder Clerk key; type check and lint clean. Production build passes on `169801e`: 103 pages, 13 guide pages, `/resources/support` built, no "2027" in guide 13.
- Public browser lane at 390 px against that build: 146 passed, 2 failed: the visual baselines of home (route steps 3 and 4) and /resources (the FIDReC entry and the new Emotional support section). Both are this release's changes; the baselines are re-taken from CI renders, as before.
- CI run 48248617727 (`f3921bc`) failed one test: the new Bing middleware test reached the Clerk step, and Clerk refuses CI's placeholder key. Fixed in `339dc2e`, reproduced first with that key.
- **Open before production:** the S$99 call paragraph in guide 13 stays; the legal reviewer has not answered whether GuideBuoy may charge for the call. Elena reads guide 13, the support page and guide 12's new line on staging before the merge.

**Guide 13 out again (Elena, 9 Dec): "Guide 13 stays out of this release."** Elena chose: L-37, the Bing file and the Emotional support page. `fix/l37-public-wording` rebuilt from `f3921bc`: the test fix (`d5f179e`), then #171 merged (`ab7a8b8`); #170 reopened. Contracts and release tests 920 (919 passed, 1 skipped) with CI's placeholder Clerk key; type check and lint clean; production build passes (12 guide pages, `/resources/support` built).
- **Staging deployed (Elena's go, 9 Dec):** web and worker on `ab7a8b8`, live at 08:31:36 and 08:30:05 UTC; both were idle on `8e1fbf2` before. Checked after the minute: home, /pricing, /faq and /resources carry the new time limit and answer 200; /resources/support answers 200 and is linked from the header, /resources and guide 12; guide 13 answers 404.
- Gate run 48261738486 from `release/l37-2026-12-09` at `ab7a8b8`. Expected to fail only the home and /resources visual baselines (390, 768, 1440, WebKit), which this release changes.

**Guide 13 back in (Elena, 9 Dec): "Go to deploy 339dc2e to staging"; "Keep the S$99 paragraph in the guide 13. I approve its contents."** `fix/l37-public-wording` back on `339dc2e` (L-37, the Bing file, guide 13, the Emotional support page); #170 closed again in favour of #172. Gate run 48261738486 on `ab7a8b8` is void (staging left that commit); for the record it failed only visual baselines: home and /resources at 390, 768, 1440 and WebKit 390, and **/faq at 768** (28 px taller: the L-37 "What is FIDReC?" answer wraps one more line).
- **Elena's terms for the screenshots:** the first run may fail only on the screenshots of home and Resources; anything else is a real failure and the agent stops. Elena sees the new images, gives her go to redeploy staging on the commit that holds them, and the run on that commit is the one that counts. The /faq 768 screenshot is put to Elena before the run.
- **Staging deployed:** web and worker on `339dc2e`, live at 08:45:24 and 08:43:51 UTC; both idle on `ab7a8b8` before. Checked after the minute: home, /pricing, /faq and /resources carry the new time limit; /guides lists guide 13; guide 13 and its markdown copy answer 200, carry the S$99 paragraph and no "2027"; /resources/support and `/resources-support.md` answer 200; `/BingSiteAuth.xml` answers 200, identical to Bing's file.
- **Support page phone links:** every number is a `tel:` link; the four 1800 numbers are written `tel:+651800…`, the same form as the 1800 bank hotlines on /resources in production. Whether a phone in Singapore connects a +65 1800 call is checked by Elena on her phone; the agent cannot dial.
- **First gate run on `339dc2e`, 48264923766 (Elena: "may fail on the saved screenshots of home, /resources and /faq at 768 px, and on nothing else"):** failed on those 9 screenshots only (home and /resources at 390, 768, 1440 and WebKit 390; /faq at 768); 583 passed, 8 skipped; contracts, build, migrations and the synthetic lane passed; preview handshakes and signed-in jobs did not start (they wait for the public lane). The 9 baselines re-taken from that run's renders: `fee7dcbe`. The desktop header differs only by the Resources menu's dropdown arrow. Next: Elena sees the images, gives her go to redeploy staging on `fee7dcbe`; the run on `fee7dcbe` is the one that counts: full, signed-in tests included, no failure.
- **Counting gate run 48271920832 on `fee7dcbe` (Elena's go, 9 Dec): passed, no rerun.** Staging web and worker on `fee7dcbe` (live 09:32:54 and 09:31:29 UTC; both idle on `339dc2e` before). All 7 jobs passed: contracts and release 920 (919 passed, 1 skipped); migrations 3 of 3; synthetic 24 passed; public 592 passed, 8 skipped; preview handshakes 3 passed, 6 skipped; signed-in 153 passed, 111 skipped, and 5 passed in the provider-delivered part; no failed or flaky test. Elena's phone test on staging: the 1800 link and the WhatsApp link both work. Production is a separate go.
- **Released 9 Dec (Elena's go).** Elena read guide 13 and the support page on staging: right; guide 13 goes out with the S$99 paragraph as reworded. Step 0 confirmed by Elena (both Stripe price settings on production start with `price_`; the agent's read was refused). #172 merged into main as `af196a3`, the same files as `fee7dcbe`. Production worker live on `af196a3` at 10:32:51 UTC, web at 10:34:25 UTC. Live checks from 10:35:30 UTC (Elena's go for these reads, this release only): home, /pricing, /faq and /resources 200 with the new time limit and no "once your bank has answered"; home has "Filing with FIDReC"; /resources/support and its text copy 200, linked from the header, /resources and guide 12; /guides 200; guide 13 and its text copy 200, with the S$99 paragraph and no "2027" line; no "Coming shortly" on any of them; `llms.txt` and `sitemap.xml` 200, not cached (`DYNAMIC`), 13 guides and the support page each; `/BingSiteAuth.xml` 200, `application/xml`, identical to Bing's file, not cached. IndexNow at 10:39:30 UTC, five minutes after live: 25 pages (every public page, since the header changed), HTTP 200. `release/l37-2026-12-09` deleted. Elena verifies the site in Bing Webmaster Tools.

### 14.4 L-38: indexing verified on the live site (Elena, 8 Dec, 14:34)

**What the code on production already has** (`main`, read by the reviewer on 8 Dec):

| Item | State in the code |
|---|---|
| `/robots.txt` | Served (`app/robots.txt/route.ts`, built in `lib/seo/indexing.ts`). Public pages allowed; `/app`, `/onboarding`, `/sign-in`, `/sign-up` and `/api` closed to every crawler |
| AI crawlers | Sixteen named, OAI-SearchBot, ChatGPT-User and GPTBot among them, each with the same rules: public pages only (decision D1 of 13 Nov: search, AI answers and AI training allowed) |
| `/sitemap.xml` | Served, listing the indexable public pages only, and named in robots.txt |
| Pages outside the list | `noindex` by default; a page must opt in to be indexed |
| IndexNow (Bing and others) | A key file in `public/` and `scripts/indexnow-submit.ts` |
| `llms.txt`, `llms-full.txt`, markdown copies of public pages | Served |

**What is not shown anywhere, and is the requirement**
1. The live site answers `/robots.txt` and `/sitemap.xml` with what the code builds, with HTTP 200, from outside. The reviewer could not fetch the site from its session.
2. Cloudflare does not override it: no managed robots.txt, no "block AI bots" setting and no firewall rule or challenge that stops Googlebot, Bingbot or OAI-SearchBot on public pages. A robots.txt that allows a crawler is no use if the edge blocks it.
3. Google Search Console: the site is a verified property, the sitemap is submitted and read without errors, and the public pages are indexed. The code holds no Google verification tag, so verification is by DNS or has not been done.
4. Bing Webmaster Tools: the same.
5. IndexNow is run for each production release. It becomes a line of the production checklist.
6. `/start-pack` is added to the paths closed to crawlers. It only redirects and is already `noindex`.

Items 2 to 4 are in Elena's own accounts. Item 1 is checked by the agent from its machine, items 5 and 6 are built by it. No customer wording.


**Checked on the live site by the agent, 8 Dec (from its own machine):**
- Item 1: done. robots.txt is served byte for byte as built; sitemap.xml lists the 10 public pages of the code.
- Item 2, in part: Cloudflare does not replace the robots file, and requests naming themselves Googlebot, Bingbot, OAI-SearchBot, GPTBot, ClaudeBot and PerplexityBot got 200 on the public pages. Requests from the crawlers' own networks show only in Cloudflare's security events: Elena.
- Item 3, in part: the domain carries a Google verification record in DNS. Sitemap submitted and pages indexed: Elena, in Search Console.
- Item 4: **no sign of Bing verification from outside.** Elena, in Bing Webmaster Tools.
- Item 6 waits for #121: `/start-pack` does not exist on production yet.
- New: Cloudflare caches robots.txt for 4 hours. After a release that changes it, the Cloudflare cache is purged; a line for the production checklist.

**Item 4, Bing verification file (Elena, 9 Dec).** Elena gave the file Bing issued; it goes in the L-37 pull request. Agent 1, `f3921bc` on `fix/l37-public-wording`:
- `public/BingSiteAuth.xml`, 85 bytes, stored as issued: `.gitattributes` marks it `-text`, so no line-ending conversion.
- Test first, `tests/contracts/bing-site-auth.test.ts`: the file check failed while the file was missing. A second test runs the middleware for `/BingSiteAuth.xml` with Bing's crawler user agent: it is not a scanner probe, the middleware hands it on (200), and `/wlwmanifest.xml` in the same test still gets the 404. `.xml` is not in the middleware's static-file exclusion, so every rule runs for it.
- Served: `tests/e2e/public/search-indexing.spec.ts`, "/BingSiteAuth.xml answers 200 with the file Bing issued" (status, XML content type, exact body). Passed against the production build served locally; the gate's public lane runs it.
- Contracts and release tests 920 (919 passed, 1 skipped), type check and lint clean, production build passes (100 pages).
- **Open:** the check on staging after Elena's go for the staging deploy; on production after the release, then Elena verifies in Bing Webmaster Tools. Cloudflare may cache the file: check one minute after live.
- **Staging, 9 Dec, `ab7a8b8`:** `/BingSiteAuth.xml` with Bing's crawler user agent answers 200, `application/xml`, 85 bytes, identical to the file Bing issued.
- **Production, 9 Dec, `af196a3`:** `/BingSiteAuth.xml` answers 200, `application/xml`, 85 bytes, identical, `cf-cache-status: DYNAMIC`. Next: Elena verifies in Bing Webmaster Tools.


## 15. For the update: Elena's decisions of 30 Nov after comparing a manual FIDReC report with the pack

The reviewer compared a FIDReC report Elena wrote by hand for a client with what `feat/fidrec-update` is built to produce. Nothing from that report is recorded here. These are requirements for the update branch, not for #121.

| No. | Requirement | Elena's words or decision |
|---|---|---|
| U-1 | **A case already filed with FIDReC.** The questions ask first whether the complaint has already been filed with FIDReC, with the date and reference. Where it has, "Filing with FIDReC" states the filing date and reference beside the date of the final reply, and does not print that the six months have ended (`fidrecRouteText` uses only the final reply today). Most cases will not be filed yet; nothing changes for them | "can ask already filed or not yet as first question" |
| U-2 | **"Remedy sought" in every paid report**, both packs. It states a full refund of all unauthorised payments: the total, and how much left the bank account and how much the card. Any finance charge or bank fee charged on top is stated and included. The Bank dispute pack's "Requested resolution" becomes this section | "Every paid report should have a section called remedy sought" |
| U-3 | **Credit limit against charges.** From a card statement: the authorised credit limit, the total of the disputed charges, and whether the charges took the card over the limit. Stated neutrally | "a check in the credit or debit card statement" |
| U-4 | **Records asked for and refused.** A question on whether the person asked the institution for records and what it answered, printed as a neutral statement of the answer | "can be just a question and neutral statement based on response" |
| U-5 | A request under the PDPA is not a section of its own | "PDPA request can skip" |
| U-6 | **How a card payment was approved.** The pack states what the records show for each card payment: 3DS approved by the cardholder, or a digital token, and on which device. It does not treat a payment approved with a token that was bound by someone else as 3DS approved by the cardholder | "she did not authenticate 3DS. she authenticated the token. these are two different things" |

**Still open before the update's sections can print for a customer**
1. The rule rows held back (6, 8, 11, 18 to 21) are recorded once their wording is on the branch; the SRF, EUPG, Response to Consultation, ABS card code and FIDReC Terms of Reference versions wait on them.
2. Card scheme versions (8) and bank versions (41): Elena marked them Verified in the workbook, but they are not recorded, because the seed step does not load card scheme statements or bank term requests. A loading design comes first.
3. The corpus is loaded into a hosted database only with Elena's OK. It is on no hosted database today.
4. The switch `FIDREC_UPDATE_SECTIONS_ENABLED` is off everywhere until Elena decides.
5. Wording marked "awaiting Elena's approval" in the update's code.
6. Whether a file of alert screenshots can supply the times of payments at the size of section 13 is untested.

### 15.1 More for the update, and where to look (30 Nov)

| No. | Requirement |
|---|---|
| U-7 | **The loader loads card scheme statements and bank term requests,** so their versions can be recorded as verified. Today `scripts/standards/seed.ts` leaves out `supabase/standards/seeds/statements/schemes/` (each statement needs a check per edition) and no review of a bank term request can be recorded; see "Not covered yet" in `supabase/standards/confirmations/README.md`. Design first, for Elena's approval: how a statement is tied to an edition, and how a term request is reviewed. A verified version is locked, so nothing is recorded as verified before this works |
| U-8 | Option A (12.30) applies to every line the update prints in a pack: "the Complainant", capital C; the Bank dispute pack's own lines stay in "I" |
| U-9 | The wording in `docs/release/fidrec-update-approvals-2026-11-30.md` is built only as Elena approves it |

**Where each requirement lands in the code (update branch)**

| Requirement | Start here |
|---|---|
| U-1 already filed | `fidrecRouteText` and `finalReplyBasis` in `supabase/functions/_shared/facts/fidrec-pack.ts`; the fact `fidrec_filed` in `facts/keys.ts` and `facts/answers.ts` (`journey_fidrec_filed`, date and reference); the route question in `components/state-machine/layer3/fidrec-offer.tsx` |
| U-2 remedy sought | The pack schema and prompt in `facts/fidrec-pack.ts` and `facts/bank-pack.ts` ("requested resolution"); the PDFs in `lib/server/facts/fidrec-pack-pdf.ts` and `bank-pack-pdf.ts`; the fee facts read by `facts/rules/dispute-charges-checks.ts` |
| U-3 credit limit | The statement row reader of #121 (12.12) for the limit printed in a card statement's heading; a new line in `facts/update/registry.ts` beside `card_authentication_records` |
| U-4 records refused | A new question beside the bank reply questions; printed with `RECORD_REQUESTS` in `facts/update/bank-pack-update.ts` |
| U-6 token or 3DS | `CARD_AUTH_METHOD` in `facts/rules/account-access-sequence.ts`; `card-dispute-checks.ts`; the words in `AUTHENTICATION_RESULT_WORDS` and `WALLET_AUTHENTICATION_WORDS` (`facts/update/registry.ts`) |
| U-7 loader | `scripts/standards/seed.ts`, `confirmations.ts`, `confirm.ts`; `tests/contracts/standards-confirmations.test.ts` |
| Section order and headings | `SECTION_IDS` in `facts/update/contract.ts`; `SECTION_HEADINGS` in `facts/update/render.ts` |

### 15.2 Order of the FIDReC pack with the update (approved by Elena, 30 Nov, 11:42)

Requirement U-10. Today's order is in `lib/server/facts/fidrec-pack-pdf.ts`; the update's sections follow `SECTION_IDS` in `facts/update/contract.ts`. Elena asked for sections that repeat each other to be merged and for the ask and both sides' cases to come first.

| # | Section | Made from |
|---|---|---|
| | Title, date generated, the automated-output notice | As today |
| 1 | Executive summary | As today |
| 2 | Remedy sought | New (U-2) |
| 3 | The Complainant's position | "The complainant's position" and "Points for the complainant", merged |
| 4 | The institution's position | "The institution's position" and "Points for the institution", merged |
| 5 | Filing with FIDReC | As today, with U-1 |
| 6 | Chronology | "Chronology" and "The sequence the records show", merged into one dated list |
| 7 | Disputed transactions, then "Amount lost" | As today |
| 8 | The institution's record of logins, devices and alerts | Update |
| 9 | The institution's record of how the card payments were approved | Update |
| 10 | Where the IP addresses in the records are registered | Update |
| 11 | The institution's duties and what the records show | "Time-stamped points in the SRF Guidelines and the EUPG", "The institution's duties and what the records show" and "How the rules may apply", merged |
| 12 | Charges and credit records while a transaction is disputed | Update |
| 13 | MAS notices | Update |
| 14 | Industry codes, announced measures and MAS's stated positions | Update |
| 15 | Card scheme rules on disputing the card payments | Update |
| 16 | What each framework says about customer fault | Update |
| 17 | The conduct the records show, and what each document refers to | Update |
| 18 | Police investigation | Update |
| 19 | Evidence index: A. The Complainant's documents. B. Documents cited in the sections above | "Evidence index" and "Documents cited in the sections above", merged |

**Leaves the pack:** the evidence checklist. It is for the Complainant only, so it stays on the screen and is not printed in the pack. "Other standards" prints nothing until it has content.

**Two points the reviewer read one way, for Elena to confirm**
1. The institution's position, merged with the points for the institution, sits at 4, beside the Complainant's. She also said the points for the institution could come at the end.
2. Merging in section 11 keeps every comparison line and every clause reference; only the three headings become one.

The Bank dispute pack takes "Remedy sought" in place of "Requested resolution" and is otherwise unchanged by this list.

**Approved as listed, 30 Nov, 11:42.** The institution's position stays at 4, beside the Complainant's. "Charges and credit records while a transaction is disputed" and "Police investigation" keep their places among the comparison sections, and the technical records (8 to 10) stay ahead of the duties section, which refers to them.

**Comparison labels (W-2), Elena's wording:** "Factual Record" in place of "Record"; "Regulator Expected" in place of "Expected"; "Side by side" unchanged. Open point from the reviewer: some lines compare with a document that is not a regulator's, namely the ABS code, the industry's announced measures and the card scheme rules. "Regulator Expected" would be wrong on those lines; Elena to say what they carry.

**Comparison labels, final (Elena, 30 Nov, 11:46):** "Factual Record", "Applicable Standard", "Side by side". "Applicable Standard" replaces "Regulator Expected" and closes the open point above: it is used on every line, whether the source is MAS, an industry code or a card scheme. The source and paragraph are printed under the label, as the update already does. The four endings say "the document expects" today; versions that say "the standard sets out" are to be proposed for Elena's approval.

**The four endings, approved (Elena, 30 Nov, 11:53):** as listed under W-3 in `fidrec-update-approvals-2026-11-30.md`. "Differs" reads "The record differs from what [paragraph] sets out." Requirement U-11: where the SRF Guidelines and the EUPG both cover a point, the same fact is set against both, one comparison for each standard.

### 15.3 Alert screenshots as a record of times and events (U-12; Elena, 30 Nov, 12:02)

**Decision.** A file of payment alerts (SMS or app screenshots) is read in the update for times and events only. Section 14's L-1 and L-2 stay postponed: alerts are not a source of payments and are not matched to statement rows.

**Requirement U-12**
1. A file of alert screenshots is treated as a record of events, not as a statement. Its entries go to "The institution's record of logins, devices and alerts" under the existing entry types (alert sent, digital token activated, transaction limit changed, login recorded as from a new device, and the rest of `ACCESS_EVENT_WORDS`).
2. From it the pack takes the time of each such event, the time of the first and of the last payment alert, and the number of payment alerts. Nothing matches one alert to one payment.
3. Payments, their amounts and their total still come only from statements (12.44).
4. Lines read from such a file do not count toward the 180 payment lines.
5. Where the times are available this way, the sentences that need them use them: the 12 hours after a token was activated, the chronology, and the fraud surveillance comparisons (U-11).
6. If the file cannot be read in full, the pack says the times are not shown. It does not print part of a sequence as if it were whole.

**Proof before it is used on a real case:** the made-up alerts file in `C:\guidebuoy-backups\page-limit-test\real-shape-v2\` (29 image pages, 143 alerts, each with its own time) is read ten times with the same first time, last time and count. Images are read by the AI, and an empty part still occurs (12.41), so this is the unproven step.

**Fallbacks, in order:** the institution's own technical disclosure, where it gives times as text; then a question to the person for the time of the first and last disputed payment, printed as stated by the Complainant.

**Start here:** access events in `facts/extraction.ts` and `facts/update/registry.ts` (`access_records`); `paymentTime` and `fraudSurveillance` in `facts/rules/duty-time-checks.ts`; the line count `paymentRows` in `lib/server/facts/document-parts.ts`.

### 15.4 No gap in the corpus reaches a customer (U-13; Elena, 30 Nov, 12:08)

**Approved wording** for the two lines that print when the corpus has a gap (`CLAUSE_NOT_HELD_LINE` and `STATEMENT_UNDER_REVIEW_LINE` in `facts/update/render.ts`): "The text of [paragraph] in force on [date] is not available in this pack." and "A summary of this point is not yet available." They stay as a safety net.

**Requirement U-13.** A check lists every clause and every statement that any section of the update can cite, for every date it can be read for, and fails if one is missing from the verified corpus. It runs in the tests against the seeded corpus, and before the switch is turned on in any environment against that environment's database. While it fails, the switch stays off there. A pack is never reduced (4.5), so a gap is ours to close before release, not the customer's to read.

### 15.5 Devices in the institution's record (U-14 to U-16; Elena, 30 Nov, 12:41)

| No. | Requirement |
|---|---|
| U-14 | "The institution's record of logins, devices and alerts" counts the distinct device IDs and IP addresses in the record and states the count and the period. Where the record gives no device type, it says so |
| U-15 | The same section sets the token activations the record shows beside the device IDs: how many activations, when, and for how many device IDs the record shows none |
| U-16 | For the first login of each device ID, the section says whether the record shows an alert or approval request sent to the Complainant, or shows none |
| U-17 | The Bank dispute pack's request for records also asks what each device ID identifies |

The sentences are D-1 to D-5 in Part 7 of `fidrec-update-approvals-2026-11-30.md`, awaiting approval. The pack does not infer a device's type from the form of its ID; only the institution can say what an ID identifies.

**U-18, read together and stated as fact (Elena, 30 Nov, 13:01).** The institution's technical record and the alert messages are considered alongside each other. The section states only what they show: the number of device IDs and IP addresses; the device type only where a record gives it, and otherwise that it is not given; the number of token activations the records show, taking the alerts into account, and the number of device IDs with none shown. Where the institution later gives device types, or the alerts show more activations, the section states that. Nothing is inferred.

### 15.6 The 2024 releases on logins and token setup (U-19; Elena, 30 Nov, 13:42)

**What was found.** The corpus already holds both releases, and Elena's confirmation of 25 Nov covers them: `mas.media_2024_07_otp_login.2024-07-09.json` and `mas.media_2024_09_singpass_face_verification.2024-09-18.json` (six clauses each). Nothing cites them: neither has a statement, and "Industry codes, announced measures and MAS's stated positions" reads only the release of 19 January 2022, paragraph 3(c) (`rules/industry-practice-checks.ts`). So no new document is needed; the section has to use what is held.

**U-19.** Where the records show the event a release speaks of, the industry section sets that release beside the record, in the same form as the 12-hour delay.

| Release | Paragraph | Printed where the records show | Factual Record |
|---|---|---|---|
| MAS and ABS, 9 July 2024 | 2 (digital token users log in with the token, without a one-time password) | a login by the Complainant's account | what the record gives for how each login was authenticated, or that it does not say |
| MAS and ABS, 18 September 2024 | 2 (Singpass Face Verification before a digital token is activated, in higher-risk situations) | a digital token activated | what the record gives for how the activation was verified, or that it does not say |

- **No new wording.** The quotation is introduced by W-6 ("[Title], dated [date]:"), the paragraph's own words print under "Applicable Standard", and the ending is one of the four approved in W-3. Where the record is silent the ending is "Not shown".
- **Both are announcements, not instruments.** Each says the banks will do this over the three months after its date. The pack prints those words and adds no date of its own.
- **Approved by Elena, 30 Nov, 13:47:** the line prints only for events after those three months (after 9 October 2024 and after 18 December 2024). Before that the measure may not have been in place at the institution, and the line is left out.
- The September release speaks of "higher-risk" situations and does not define them. The pack does not say whether the Complainant's case was one.
- The release of 2 June 2022 is also held and uncited. Which of its measures bear on logins, devices and alerts is for the agent to list; none is built until Elena chooses.
- Follows U-18: nothing is inferred about a device or about who activated a token.
- **Bank letter (wording awaiting approval, Part 7 of the approvals document, D-6 and D-7):** the letter also asks how each login was authenticated and how each token activation was verified, so the record can answer what these two releases speak of.

**U-20, a device the record does not describe (Elena, 30 Nov, 14:11).** Where the institution's record gives a device reference and no device type, the pack numbers each distinct reference in the order it first appears and prints under "Device": "Device 1, type not stated in the record", and so on. The number stays with that reference throughout the pack, so the reader can follow one device across logins, token activations and alerts. Approved with it: the record label "Authentication result" in place of "Result", and the "Source" label on every record line ("Institution's record" or "Complainant's screenshot"). Wording is in W-7, W-7a and E-7 of the approvals document.
Changed at 14:14: the neutral form is "type not stated in the record". "Type not disclosed by the institution" prints only where an uploaded document from the institution shows it declined to give the type, and the line cites that document.

**U-21, "attempted" printed with its meaning (Elena, 30 Nov, 14:43).** Where the institution's own record marks a payment's authentication as attempted, the pack prints "attempted (the authentication was requested and not completed)". This applies to card payments and to payments or transfers from a bank account alike. The result comes only from the record's own line; the pack never assigns it. Wording: W-10a of the approvals document.

**U-22, the letter asks for every record the FIDReC pack reads (Elena, 30 Nov, 14:51).** The Bank dispute pack's list of records asked for must cover every point on which the FIDReC pack can print "the record does not show": logins and how each was authenticated, devices and their type, token activations and how each was verified, changes to the account, alerts and codes and where they went, each account payment's time and approval, each card payment's approval and any mobile wallet, holds and blocks, the time of the report, the balance before the first disputed payment, and the meaning of the record's codes. A test lists those points from the code and fails when the letter covers fewer. Wording: W-13b of the approvals document, awaiting approval. With it: the packs say "the institution" throughout; the letter speaks to it as "you".
U-22's wording (W-13b: heading, opening line and eleven requests) was approved by Elena on 30 Nov at 15:25, with the period set at 24 hours before the first disputed payment. W-14's first two lines were approved at the same time. Its refunds line is removed (Elena, 15:28): no screen offers a refund, with no exceptions, and the pricing page line that offers one must be taken out.

### 15.7 The two MAS documents the update cites and the corpus does not hold (U-23; reviewer, 30 Nov, 23:31)

Found on the MAS website and read there by the reviewer. Nothing below is verified until Elena has checked it against the PDF, as for every other document.

**Where the update cites them.** Only `rules/mas-notice-checks.ts` (section "MAS notices"). It routes by the kind of institution: a bank to FSM-N05 and FSM-N06; a card licensee to FSM-N07 and FSM-N08; a payment service provider with an e-wallet payment to `mas.circular.mpi_anti_scam`; any other payment service provider to `mas.fsm-n13` and `mas.fsm-n14`. Only the first notice of each route is compared (its paragraph on protecting customer information). No statement cites either document yet.

**1. MAS Notice FSM-N13, Notice on Technology Risk Management**

| Point | What the MAS pages show |
|---|---|
| Issued, in force | Issued 9 May 2024. Paragraph 10: in force 10 May 2024 for operators and settlement institutions of designated payment systems, and 6 November 2024 for digital payment token service providers |
| Applies to (paragraph 1) | (a) operators and settlement institutions of designated payment systems; (b) holders of a payment services licence that carry on a digital payment token service |
| Structure | Paragraphs 1 to 10. Paragraph 9: IT controls to protect customer information from unauthorised access or disclosure. This is the counterpart of FSM-N05 paragraph 9 and FSM-N07 paragraph 9 |
| Amendments | None shown on the notice page (last updated 9 May 2024). MAS has a 2026 consultation paper on amending the Technology Risk Management notices; not read, to be watched |
| Page | https://www.mas.gov.sg/regulation/notices/notice-fsm-n13 |

**Finding: the route is wider than the notice.** FSM-N13 does not apply to payment service providers in general. An e-wallet provider, a remittance firm or any other licensee that is not a digital payment token provider is outside it. The code sends every payment service provider without an e-wallet payment to FSM-N13, so a pack could set a notice beside an institution it does not bind. The brief of 20 Nov left this open ("whether FSM-N13/N14 reach e-wallet providers in SRF scope"). The answer from the notices' own paragraph 1: FSM-N13 no; FSM-N14 (Cyber Hygiene) yes, since it applies to every holder of a payment services licence.

**2. MAS circular on anti-scam measures for e-wallets**

| Point | What the MAS page shows |
|---|---|
| Title | Circular on Anti-scam measures by Major Payment Institutions Providing Personal Payment Accounts that contain E-money |
| Date | 25 October 2024. No reference number is shown |
| Standing | A circular setting out MAS's supervisory expectations, to be read with the E-Payments User Protection Guidelines. It is not a notice |
| Measures | In Annex A (as summarised by a law firm; the PDF itself could not be opened from the reviewer's session): a 12-hour cooling-off after a login on a new device, extra confirmation for high-risk activities, default limits, alerts for outgoing payments and for new-device logins and high-risk activities, detection and blocking of suspicious transactions, a reporting channel and a kill switch |
| To whom, and when | Not every e-wallet provider at once. A provider that takes up the higher e-wallet caps must have the Annex A measures in place before it does; others are to consider them and bring them in over time. No fixed date |
| Page | https://www.mas.gov.sg/regulation/circulars/circular-on-anti-scam-measures-by-major-payment-institutions |

**Finding: two keys for one document.** The legacy corpus holds this circular as `mas.mpi_ewallet_antiscam` (21 legacy passages, migration `20261201120000_standards_corpus.sql`). The route asks for `mas.circular.mpi_anti_scam`. One key must be chosen and the other removed, or the corpus check (U-13) will never find it.

**U-23, what is to be built**
1. FSM-N13 prints only for an institution that is an operator or settlement institution of a designated payment system or a digital payment token provider. Any other payment service provider gets no technology risk notice comparison. If no such institution is in scope of this release, the route is switched off and the corpus check stops asking for FSM-N13.
2. The circular is loaded under one key. Every line that cites it carries the circular's own words on its standing and on whom it reaches; the pack never says an e-wallet provider was required to have a measure, and never says whether the provider took up the higher caps unless a document shows it.
3. For each document: the agent downloads the PDF from the MAS page into the private source store, builds the manifest (`scripts/standards/manifest.ts`, `extract.ts`), and produces the review sheet (`sheet.ts`). Elena checks the sheet against the PDF and her confirmation is recorded. Nothing is cited before that.

**Decided by Elena, 30 Nov, 23:41**
- **The e-wallet circular: a later release.** The `ewallet_mpi` route is switched off for this release.
- **FSM-N13 is not switched off.** Payment institutions' cases will come, so the corpus must hold the notices that bind them. What follows from that, with the reviewer's finding kept:
  1. FSM-N13 and FSM-N14 are both loaded into the corpus and put to Elena for verification (FSM-N14 has 18 legacy passages and no manifest).
  2. The route is narrowed, not removed. FSM-N13 prints only where the institution is an operator or settlement institution of a designated payment system, or a digital payment token provider. The case must say which kind of payment institution it is; where it does not, no technology risk notice is set beside it.
  3. For every other payment institution, the documents that bind it are the E-Payments User Protection Guidelines, the SRF Guidelines where it is a responsible institution, and FSM-N14 (Cyber Hygiene), which reaches every holder of a payment services licence. The agent reports what "MAS notices" prints for such a case today and what from FSM-N14 a single case can be set against; the brief of 20 Nov found nothing for customer logins in the banks' counterpart (FSM-N06 4.6).
- **D-1, the corpus load to staging: held until #121 is released** (the agent's report of 23:41: it needs seven migrations, the first of which edits rows #121's pack reads).

**U-24, DBS PayLah! is DBS (Elena, 1 Dec, 01:14).** The platform's institutions list called PayLah! a payment service provider. The agent's check of the MAS register and DBS's own account terms shows it is a product of DBS Bank Ltd, a local bank, with no separate payment services licence. A PayLah! case is treated as a case against DBS: the bank notices and the bank's rules apply. The list is corrected, with a failing test first.

### 15.8 A tribunal decision on gross negligence in a phishing case (U-25; Elena, 8 Dec, 01:23)

Elena: the pack must quote, beside the definitions of gross negligence, the Small Claims Tribunals decision that falling victim to phishing is not by itself gross negligence, and cite it.

**The decision the reviewer found** (read on eLitigation through a page reader; not verified until Elena has checked it against the published grounds):

| Point | What the grounds show |
|---|---|
| Citation | *JGX v JGZ* [2026] SGSCT 11, Claim No 20703 of 2025, Small Claims Tribunals, Tribunal Magistrate Joel Tan, grounds dated 12 June 2026. Parties anonymised |
| What it concerned | Unauthorised credit card transactions after a phishing scam; a card added to a mobile wallet. Decided under the card agreement and the ABS Code of Practice for Banks – Credit Cards |
| On phishing | Disclosing card details and a one-time password through a phishing scam does not necessarily amount to gross negligence (paragraph 30); the tribunal declined to hold that falling for phishing is always negligent (paragraph 35) |
| The test | Gross negligence is a significantly higher degree of fault than ordinary negligence; the factors and the fact-specific approach are in paragraphs 32 to 34 |
| What it found to be gross negligence | The cardholder's failure to act on the bank's alerts over several days (paragraphs 37 to 42) |
| Outcome | Claim dismissed; the cardholder bore the full loss (paragraphs 43 to 44) |
| Source | https://www.elitigation.sg/gd/s/2026_SGSCT_11 |

**U-25, what is to be built**
1. The decision is added to the corpus as a new kind of document, a tribunal decision, by the same steps as every other document: the published grounds saved to the private store, cut into paragraphs, and Elena's check of the sheet against the source recorded. Nothing is cited before that.
2. It prints in "What each framework says about customer fault", beside the definitions of gross negligence, for card cases. Whether it also prints for payments from a bank account, with a line saying it was a card case, is Elena's decision.
3. Both halves print together, in the tribunal's own words: what it said about phishing, and what it found to be gross negligence and the outcome. A pack that quoted only the first half would mislead; the pack is neutral (rule of 29 Nov).
4. The pack says what the decision does not: it does not speak of clicking a link, and it does not bind FIDReC. The wording is Elena's to approve.
5. Beside it, the facts the tribunal's reasoning turns on, from the case's own records and stated as fact only: which alerts were sent and when (U-12, U-18), and when the Complainant reported to the institution.

### 15.9 Technical records asked for, and what was given, item by item (U-26; Elena, 8 Dec, 01:23)

Elena: in every FIDReC case the deciding evidence is the institution's technical data, for a bank account (SRF) and for a card or e-wallet (EUPG and the ABS code). The final FIDReC pack must list, by the kind of account affected, what technical records were asked for at the bank stage and again at the FIDReC stage, the institution's answer, and the data it gave, each mapped to the request it answers, so that the adjudicator can see what is still missing after repeated requests.

**What exists already:** the eleven records requests of the bank letter (W-13b, U-22), and one question on whether the institution gave the records, with one answer for all of them (B-9 to B-12). There is no record per request and no second round.

**U-26, what is to be built**
1. **A register of requests per case.** Each of the eleven requests is a row. A row applies or not by the kind of account: a bank account, a card, a card in a mobile wallet, an e-wallet. The mapping is fixed in code and approved by Elena.
2. **Two rounds.** For each row: the date asked in the Bank dispute pack's letter; the date asked again at the FIDReC stage; and, for each round, the institution's answer: provided, provided in part, declined, no record held, or no answer.
3. **What was given, read from the records.** Where the Complainant uploads the institution's records, the platform marks which parts of each request those records contain, from what it reads (U-18): for example, for "Logins", date and time, device ID and IP address present; app or browser, and how the login was authenticated, not present. It states only what the records contain. Nothing is inferred.
4. **A table in the FIDReC pack:** request; asked on (both dates); the institution's answer, with the document that shows it; what the records provided contain; what has not been provided. Its place in the approved order (15.2) is Elena's decision.
5. **Neutral words.** "Not provided" is the default. "Declined" prints only where a document from the institution shows it declined (the rule of W-7a). The pack does not say why a record matters to the outcome; the sections that set records beside the standards do that.
6. **The FIDReC-stage request.** The FIDReC pack carries the list of what is still not provided, worded as a request for the records, for the Complainant to put to the institution through FIDReC.
7. This needs new stored data (a migration), new screens for the answers, and new wording. It is designed and estimated before anything is built.

### 15.10 Elena's decisions on U-25, U-26 and the merge (8 Dec, 12:52)

Approved by Elena as the reviewer set them out.

**Migrations and the merge**
- Migration 7 (`20261205120000_standards_clause_nearest`) is approved to be on the update branch. Applying it anywhere still needs her go. Its header is corrected to say so. The update has eight migrations, not seven.
- Pull request #154 (the merge of #121 at `72d6811` into the update, draft) is merged only after the reviewer's two points are answered and #121 is final: the description's paragraph on reopening is corrected; and a test shows whether a technical record or alert file that produced no fact under the old reader produces one under the new reader, so that the confirm step reopens.
- New item for the later list: a pack already made is never marked out of date when the facts behind it change.

**U-25**
- The decision prints wherever the pack prints a definition of gross negligence, always with T-3 (it was a card case; it does not bind FIDReC).
- Item 5 is a pointer, not a repeat. T-9 approved.
- Before anything is built, the agent reports what eLitigation's terms of use say about reproducing grounds of decision.

**U-26**
- (a) The FIDReC pack itself is the second request. The table shows the bank-stage request and answer; the pack carries the request for what is still missing. Answers that arrive after filing wait for "make a pack again" (L-26).
- (b) The answers are not part of the confirmed facts. The pack reads them when it is made, and the FIDReC confirm step shows them.
- (c) The records reader is extended for the parts it cannot see today (device type, how a token activation was verified, the alert threshold, payments held or declined, when the report was recorded, the balance, the meaning of codes). It goes in the same prompt version as the switch, so cases are read again once.
- (d) The bank letter lists only the requests that apply to the kind of account. The approved sentences are unchanged.
- (e) No digital token row for an e-wallet.
- (f) The table sits after the three technical record sections (8 to 10 of 15.2) and before the duties.
- (g) Mapping approved:

| Request | Bank account | Card | Card in a mobile wallet | E-wallet |
|---|---|---|---|---|
| Logins; Devices; Changes to my account; Alerts and codes; Holds and blocks; My report; The meaning of each column and code | yes | yes | yes | yes |
| Digital token | yes | yes | yes | no |
| Payments from my account | yes | no | no | yes |
| Card payments | no | yes | yes, with its wallet part | no |
| The balance | yes | no | no | yes |

- Screen wording for "Records you asked for" is proposed by the agent for Elena's approval. Nothing is built for U-25 or U-26 yet.

**Order of work on the update:** #121 released; #154 merged; F-1, L-30, L-31, L-29, L-33; U-25; U-26. L-17, L-26 and L-32 wait. L-18 and L-25 wait for Elena's decisions.

### 15.11 The update brought forward: the first release (Elena, 8 Dec, 18:40 to 23:42)

Elena, 18:40: "yes i will just bring fidrec update forward - strip it off of anything else then". This replaces the order of work at the end of 15.10 for the first release of the update. The guides are released first; staging passes to the update when Elena says the guides are out.

**In the first release**

- The update merged with #121 (`feat/fidrec-update`, which holds `main` at `b5a93f3`).
- F-1, the payment date rule.
- The update's pack sections on the documents already verified.
- **The card scheme section (Visa and Mastercard).** Elena, 22:42: "can we then release with cards? … i really do not want to code custom code … card payments must be there". She reviews the 42 card scheme rows (Visa 29, Mastercard 13). No code is built to leave the section out. The section prints her reviewed statements with the rule number and edition, not the schemes' own wording.
- The printing fix: the approved "No duty could be set out" sentence prints whenever the duties section would otherwise be empty, with or without the note; and the approved "Points for the Complainant" line (4.8).
- The retry: where a pack has clauses and no duty, one more attempt with the failure named. If that is also empty the pack is delivered with the approved sentence, and the event is logged. A pack never shows "could not be completed" for this reason.
- The corpus check (U-13). The type errors on the update's Edge functions are not fixed in this release: accepted
  defect 7.
- The DBS terms section only if Elena's review of its rows is saved.

**Not in the first release**

- U-25 and U-26; L-17, L-18, L-25, L-26, L-29 to L-34.
- **Duties drawn from the verified clauses when the AI sets out none** (the agent's option (a)). With the switch on, the duties section already prints the time-stamped points whenever a payment is an account transfer, an e-wallet payment or a Singapore card payment. Later list. No wording is approved for it.
- **Payments of kind "other".** No rule covers them. No change: the retry, then the approved sentence. Later list.

**Accepted defects for the first release** (Elena, 23:42: "yes keep it as defect for now - I am fine - it will be accepted defect for all validation runs - to be released right after")

1. **Card payments before the first editions held.** The oldest editions held start on 13 May 2025 (Mastercard) and 7 June 2025 (Visa). U-13 checks the schemes from those dates. An earlier card payment prints the two lines approved in the approvals file, Part 12. This is a known, labelled exception to 15.4. Earlier editions: right after the first release.
2. **FSM-N13 and FSM-N14.** Out of the first release. FSM-N13 is set aside in U-13 and in the staging runbook's flag check. Where the institution is a payment service provider, the pack prints no MAS notices section, heading included. This is a defect against 4.5, accepted for the validation runs, to be fixed right after: verify the FSM-N13 manifest, choose the paragraph the records are set beside, and hold FSM-N14.
3. **OCBC's and UOB's own terms** (Elena, 9 Dec, 00:15: "yes agree - put it into a defect now"). 42 bank term requests are not confirmed: OCBC 18, UOB 24. They are set aside in U-13 for the first release. A case against either bank prints a plain line saying that the bank's terms in force on the date are not held. That reaches a customer, so it is a second known, labelled exception to 15.4, accepted for the validation runs and to follow right after. Open before it is final: the agent confirms whether the two "not held" lines for bank terms are approved wording. DBS is not set aside: Elena reviews its 6 rows.
4. **Alert screenshots are not read for times (U-12)** (Elena's condition of 9 Dec, 18:29: if the fix is not small, "the release goes without alert reading as an accepted defect"). The ten-read proof of 9 Dec did not pass: 10 of 10 reads gave no times (170 calls, US$0.71 of the US$3 ceiling; made-up file only). One diagnostic read, not a proof run (17 calls, US$0.07), showed where: the image reading took all 29 pages and 143 lines, each with a date, a time and an amount; the text reading returned 145 entries, of which 141 passed the check against the text; the whole-or-nothing rule (15.3, point 6) then used none. Relaxing the rule would not cure it: in 2 of the 7 parts the model gave no time for any entry (45 entries), and only 21 of 141 entries were marked as payment alerts. With the switch on, an uploaded alerts file prints the approved line "The times in the screenshots of payment alerts are not shown: the file could not be read in full." and the fallbacks of 15.3 apply. **First U-12 item after the release:** take each alert's time and the count from the read text by code, not from the model, then a new ten-read proof. That changes how U-12 is built, so it is Elena's design decision. Decided on 9 Dec: see 15.13 (U-27). Alerts as a source of payments stay postponed (Elena, 9 Dec, 17:48: statements remain the source; alerts only where the person cannot get a statement and the bank refuses one).
5. **An institution's report can be read in part and used as if whole (L-56)** (Elena, 9 Dec, 23:32: "release as planned with my walkthrough but then schedule a patch release right up. record this as official known defect"). The SMS table in an institution's investigation report is read by the same second reading that failed the U-12 proof, and the whole-or-nothing rule does not cover it. A table read in part would go into "The institution's record of logins, devices and alerts" with no flag. Control for this release: in the staging walkthrough Elena uploads a made-up investigation report and counts its SMS lines against the pack; for a real case she makes the same count by hand before anything is sent. Fix: a patch release straight after this one, with a count check by code and a sentence Elena approves.
6. **Card numbers and identity numbers in uploads are kept and sent on (L-57)** (Elena, 9 Dec, 23:32: "record it as defect now … address it in the next release after"). Nothing on the upload path masks them: they stay in the stored file, the stored text, the text chunks, the quoted lines and the read facts, and they go to the model providers. Production already works this way; the update did not introduce it. Elena's decisions: covering such numbers before upload is **optional** for the person, never required; GuideBuoy masks them itself when it processes a document, and says so. **The statement that GuideBuoy strips such data is published only once the code does it** (reviewer's note: until then it would not be true). Fix: the next release after this one. It goes to Elena's legal reviewer with the list of places. **Changed by Elena, 10 Dec, 00:33:** the fix waits until her client's case has been generated. The order after this release is: the patch for L-56, then U-27 (alert reading), then U-26 (the records table), then the client's case; L-57 and the trial of the three-agent setup come after it.
7. **Type errors in two Edge functions (`deno check`)** (Elena, 9 Dec: "accepted as a known defect, same as
   production"). At `31340f7d`, `evidence_processed_v2` fails `deno check` with 24 errors and `run_case_decision_v1`
   with 55; `run_fidrec_pack_v1`, `run_bank_pack_v1` and `bright-function` are clean. The counts are the same on main
   (`1cbaf198`, `b5a93f3`), whose functions production runs today, so the release adds none. Deploying a function does
   not type-check it. Control: staging step 6.2 and production step 6 stop on any count other than 0, 0, 0, 24 and 55.
   Fix: on the later list, with a failing check first.

**"Terms not held" lines (accepted defect 3):** approved by Elena on 9 Dec as placeholder wording; see the approvals file, Part 14.

**The production plan for the update** is written by the session that ran the production release of 8 Dec and reviewed by the update's session (Elena, 9 Dec, 23:32: "must be agent 1. agent 2 can review the contents").

**Also for the later list (agent, 8 Dec):** deploying an Edge function does not type-check it; two functions on production fail `deno check` today: `evidence_processed_v2` (24 errors) and
`run_case_decision_v1` (55 errors), the same on main at `b5a93f3`. Both are in the update's deploy list.

**Route R2: the release goes out with the switch off (Elena, 11 Dec).** Staging step 7.1 (10 Dec) found two defects;
the options are in `fidrec-update-fix-options-2026-12-11.md`.
1. **Story-only payments lose their dates with the switch on.** Under `fact-extract-v4` (switch on) the story and typed
   answers gave the made-up case's four payments no dates; `fact-extract-v3` (switch off, production today) dated them
   2 Oct 2026. With no payment date every standard prints "not available" and the customer-fault section does not
   print (7.1: 24 flags). With the statement rows ticked the dates hold (7.1b).
2. **Card payments are dated by the statement's posting date**, not the date the card was charged, under both prompts.
   It causes two extra date questions before confirming. Already the case on production; not new with this release.

Decisions:
- **Production** gets `31340f7d` with steps 0 to 7 of its plan. Step 8, the switch on, waits for the patch. The
  production plan is changed to match.
- **Staging:** 7.1b finishes and is reported. Then the switch goes off in all three places, on Elena's go, before step 9.
  The three counted gate runs and Elena's walkthrough are with the switch off, as production will be. 7.2 and 7.3 move
  to the patch.
- **The patch, first after this release:**
  - why `fact-extract-v4` drops story dates: about half a day, reported to Elena before she chooses between a prompt
    line and Fix A (the discovery date);
  - the card line, in both prompts: use the date the card was charged, not the posting date;
  - a gate test on a story-only case that reads the update's flags;
  - L-56, the count check on an institution's report (accepted defect 5).
  - The patch has its own three-run gate with the switch on, and includes staging checks 7.2 and 7.3.
- The order after this release in point 6 above starts with this patch, which now holds L-56.

### 15.12 U-12 after the release: alert times read by code (agent's proposal, 9 Dec; Elena decides after the release)

The first U-12 item after the release (15.11, accepted defect 4). Nothing here is built or approved.

**Why.** The diagnosis of 9 Dec showed that the image reading is not the weak step: it took all 29 pages and all 143 alerts, each with a date, a time and an amount. The weak step is the second, text reading, which left out times for whole parts and marked only 21 of 141 entries as payment alerts. In the made-up file each alert is a block of the same five or six lines, with the date and time on one line. Code can read that without a model.

**What code would take from the read text**
1. **The time of each alert:** the date and time on the alert's own line, with the offset where the screenshot shows one, and without one where it does not (as now).
2. **First, last and count:** the earliest and latest payment alert and the number of payment alerts, from the times in 1. Same summary as now (`paymentAlertSummary`), so E-1 to E-5 do not change.
3. **The event words:** each alert's kind from words in its own text, from a list Elena approves: a payment (an amount with words such as "debited", "paid", "transferred"); a digital token activation; a login from a new device; a transaction limit change; a change of contact details. An alert whose words match none of these is "alert sent", as now. The kinds are the existing `ACCESS_EVENT_WORDS`.
4. **Whole or nothing stays (15.3, point 6):** every line with a time must give an entry. A line code cannot read, a date without a year, or a format it does not know means the file is not used, and the approved line "The times in the screenshots of payment alerts are not shown: the file could not be read in full." prints.

**What would still need the model**
- The image reading of the screenshots into text (stage 1, Gemini). The new ten-read proof would test only this step's steadiness, plus code that gives the same answer every time for the same text.
- Typing the upload as alert screenshots (as now).
- Nothing else. The text reading would no longer be used for alerts files. Device labels, token references and IP addresses are not taken from alerts.

**What stays out:** alerts as a source of payments, and matching an alert to a statement row (L-1, L-2; Elena, 9 Dec, 17:48).

**Open points for Elena's decision**
- The word list in 3.
- Which alert formats are covered at first: SMS and app notifications of DBS, OCBC and UOB. Each needs a made-up sample file, because real formats differ by bank and code reads only formats it has been written for.
- Screenshots that show "Today" or "Yesterday", or no year. The proposal is that the file is not used (point 4), not that the date is worked out.

**Rough size: about 5 working days**, plus Elena's approvals and one ten-read proof (about US$0.70):
- the reader for date and time lines, and for splitting the text into alerts: 1 day;
- the event words: 1 day;
- wiring it in place of the text reading for alerts files, with tests: 1 to 2 days;
- made-up sample files for each format, and their tests: 1 day;
- the proof script changed to the new steps: half a day.

### 15.13 U-27: alert screenshots read by transcription and code (Elena's decision, 9 Dec, 19:19 and 19:29)

Elena: "I want him to build that code - to take whatever the model read and delivered as text"; "the thinking/reasoning should be switched off completely or set to 0"; "the next item to release after the fidrec-update release". This decides 15.12 and replaces how U-12 (15.3) reads an alerts file. It is built on its own branch and is not in the first release of the update (15.11, accepted defect 4).

**The rule in one line: the model only copies; code decides.**

**U-27.1 The model step transcribes, and does nothing else.**
- One call for each page of the file.
- The answer is a fixed JSON schema, required fields only, one entry for each message on the page:

| Field | Meaning |
|---|---|
| `page` | Page number in the file |
| `order` | Position of the message on the page, from the top |
| `complete` | `true` where the whole message is shown; `false` where it is cut off at the edge of the screenshot |
| `sender` | The sender's name as the screenshot shows it |
| `text` | The message, word for word |

- The model is told to leave out the phone's own clock in the status bar and the phone's own date line above the thread. Neither is the institution's time.
- The model does not classify, summarise, correct, sort or remove anything.

**U-27.2 Reasoning is off.**
- For this step the model's thinking or reasoning is switched off, or its budget set to 0, by the provider's own setting. Temperature is the lowest the model accepts.
- Where a model cannot switch reasoning off, its lowest setting is used and the requirement records which.
- **Recorded, 9 Dec (agent's finding, checked against Google's pages by the reviewer):** `gemini-3.8-flash` has three thinking levels, low, medium (the default) and high. "Minimal" is not supported on it and there is no off setting. Temperature, top_p and top_k are deprecated and ignored. Google names `thinking_level` and a response schema as the way to steady output.
- **First candidate:** `gemini-3.8-flash` at `thinking_level: low`, with the fixed schema, and no temperature sent.
- **Second candidate, only if the ten-read proof fails on the first:** a Flash-Lite model at `minimal`. "Minimal" is close to off, not a guarantee of it. The proof decides, not the setting.
- **The upload check's own settings (L-55):** it sends this model `thinking_budget: 1024` and `temperature: 0.1`, both superseded. No change in the update's release commit. In the U-27 release the request moves to `thinking_level`, with a check that uploads read the same before and after.
- The setting is named in the code beside the model's name, a test checks that the request carries it, and the proof prints the model and the setting it ran with.
- Reason (Elena): this is how GuideBuoy's other document reading was set, and it is what keeps mistakes down when a model reads documents.

**U-27.3 Code fills in the rest from `text`.**

| Field | From |
|---|---|
| `kind` | The pattern that matched: payment alert, transaction limit change, digital token activated, login from a new device, card added to a mobile wallet; otherwise "alert sent" (the existing `ACCESS_EVENT_WORDS`) |
| `channel` | PayNow, card, transfer, or none |
| `amount` | As written in the message |
| `event_date`, `event_time` | The institution's own date and time inside the message, with the time zone where the message gives one |
| `account_ending`, `counterparty`, `counterparty_ref_ending` | As written in the message |
| `template` | Which pattern matched, so a result can be traced |

- A pattern table for each institution. First: DBS SMS, four patterns, written here by their fixed words only:
  1. `Fr DBS: Successful PayNow: S$[amount] from A/C ending [NNNN] to [payee] (UEN ending [XXXX]), [DD Mon HH:MM] SGT. If unauthorised, call DBS hotline.`
  2. `Fr DBS: You've increased your DBS/POSB transfer limit to S$[amount] on [DD Mon HH:MM]. If unauthorised, call DBS hotline.`
  3. `Fr DBS: You've increased your other bank's daily limit to S$[amount] on [DD Mon HH:MM]. If unauthorised, call DBS hotline.`
  4. The DBS card transaction alert: from a made-up sample Elena supplies. The real file read on 9 Dec holds no card alert, so this pattern waits for her sample; the other three do not.
- OCBC and UOB follow, each with its own made-up sample file.
- **General rule:** a complete message that matches no pattern and holds a date and a time is kept as "alert sent" and its time is used.

**U-27.4 Rules the real shape of these files needs.**
1. **Identical messages are both real.** Two alerts can have the same amount, payee and minute. Entries are keyed by `page` and `order`, never by their text, and nothing is removed as a duplicate.
2. **Cut-off messages** (`complete: false`) are counted separately and not used. A message can be cut off at the top of a screenshot as well as at the bottom.
3. **Pages are not in time order.** Code sorts by the institution's time.
4. **No year in the message.** The year comes from the case's statements, as for card rows (C-11). A file is not refused because its messages carry no year. Where no statement gives the year, the file is not used.
5. **A message with no date and time** (a marketing or one-time-code message, for example) is counted as "no time" and left out; it does not stop the file being used.
6. **Whole or nothing (15.3, point 6) stays, with this meaning:** if any page cannot be transcribed, or a complete message holds a time that code cannot read, the file is not used and the approved line prints. Nothing prints part of a sequence as if it were whole.
7. **Overlapping screenshots are stitched (changed 9 Dec, 20:29, after a full read of the shape of a real file; structure only).** A real file can hold both things at once: two screenshots that show the same run of messages, and two real alerts with the same words in the same minute on one screenshot.
   - Pages are put in the order of the institution's times. Where the last complete messages of one screenshot and the first complete messages of the next are the same run, word for word and in the same order, that run is counted once.
   - Two identical messages inside one screenshot are always both counted.
   - Code compares the count with the number of payments on the statement for the same dates and records whether they agree. This is the check on a wrong stitch. It matches no alert to a payment (L-1 and L-2 stay postponed).
   - Known limit: two real identical alerts that fall exactly at the break between two screenshots are counted once. The comparison with the statement shows it.

**U-27.5 What does not change.** Payments, amounts and totals come only from statements (12.44). The summary the pack prints (first time, last time, count) and sentences E-1 to E-7 stay as approved. Alerts are not a source of payments; they are used that way only where the person cannot get a statement and the institution refuses one, which is not built (Elena, 9 Dec, 17:48).

**U-27.6 Proof and tests.**
- Failing tests first, on made-up files only. The made-up alerts file is checked for, and given where missing: identical alerts in the same minute; a cut-off last message; limit-change messages; pages out of time order; a status bar clock and a phone date line; messages with no year; a message with no time; two screenshots that show the same run of messages; a message cut off at the top of a screenshot.
- Then a new ten-read proof, on Elena's go, with new keys she places herself: the same count, first time and last time in all ten reads, and the same `page`, `order` and `text` for every entry. The US$3 ceiling stays.
- No real file is used to build or test this. Real files stay outside the repo.

**What prints (Elena, 9 Dec, 20:10 to 20:29).**
- Nothing new prints for: a count that differs from the statement (recorded only); messages with no time; payee names, account endings and channel (kept by code, not printed). E-1 stays as approved: "The screenshots of payment alerts hold [n] payment alerts …". Payment alerts stay "Alert sent" in the record table. "Card added to a mobile wallet" is not added as a kind until a real alert format for it exists.
- **Two sentences, approved by Elena (9 Dec: "messages are approved"), for the U-27 release:**
  1. Cut-off messages: "[n] messages are cut off at the edge of a screenshot and are not counted."
  2. No statement gives the year (E-2's reason, "could not be read in full", does not fit this case): "The times in the screenshots of payment alerts are not shown: the messages carry no year, and no statement in the case gives one."

**Size (agent, 9 Dec):** about 6 working days for DBS only, plus Elena's approvals and one ten-read proof. Accepted by Elena.

**Order.** The first release after the FIDReC update. U-26 follows it.

#### U-27.7 The schema, widened after reading more real shapes (9 Dec, 22:43; structure only, every value replaced)

Elena supplied three more files of real shapes: screenshots of two emailed alerts, screenshots of SMS about a digital token, and an institution's investigation report that lists the SMS it sent. Nothing from them is in the repo. What they show changes the schema and two rules. Where this section differs from U-27.1 to U-27.4, this section stands.

**What the shapes add**

1. **Alerts also come by email.** A screenshot of an email shows a subject, the sender's address, the date the email was sent (with a year), and a body with labelled lines.
2. **Many alerts carry no time of their own.** The card transaction alert, the card-blocked notices, the "multiple transactions" notice and the mobile wallet notice hold no date and no time in their words.
3. **Card alerts can be in a foreign currency** and name no card ending.
4. **Three date forms:** `DD Mon HH:MM SGT`, `DD Mon HH:MM (SGT)` and `DD/MM HH:MM`.
5. **Sender prefixes vary:** `Fr DBS:`, `DBS:`, `<DBS>`, or none.
6. **A one-time code can be in the message.**
7. **The institution's own report lists its SMS as a table of text:** number, date and time with the year, and the words of each SMS. It also holds full card numbers and an identity number.

**The entry, part 1: what the model copies** (one entry for each message or email; replaces the table in U-27.1)

| Field | Meaning |
|---|---|
| `page`, `order` | Page in the file; position on the page from the top |
| `source_kind` | `sms_screenshot`, `email_screenshot` or `app_notification`, from what the page shows |
| `complete` | `false` where the message is cut off at an edge of the screenshot |
| `sender` | The sender's name or address as shown |
| `subject` | Email only: the subject line as shown |
| `sent_line` | Email only: the sent date as the email's header shows it |
| `phone_time_line` | SMS only: the phone's own date line directly above the message, where the screenshot shows one, word for word. Empty otherwise |
| `text` | The message, word for word, with the redactions below |

The model still leaves out the phone's status bar clock. It now copies the phone's date line into its own field instead of leaving it out; that line is never treated as the institution's time (see "Messages with no time of their own").

**Redaction at the point of copying**
- A one-time code is copied as `[code]`, never as its digits.
- A full card number is copied as its last four digits only; an identity number is copied as `[id]`.
- The entry records `redacted: true` where any of these applied. Code checks the copied text for a run of digits that looks like a code, a card number or an identity number, and refuses the entry if one is left.

**The entry, part 2: what code fills in from `text`** (replaces the table in U-27.3)

| Field | Meaning |
|---|---|
| `kind` | See the list of kinds below |
| `template` | Which pattern matched |
| `channel` | `paynow`, `card`, `transfer`, or none |
| `amount`, `currency` | As written; the currency is kept, not converted |
| `event_date`, `event_time`, `timezone` | The institution's date and time inside the message, in any of the three forms |
| `time_source` | `in_message`, or `none` where the message holds no time |
| `account_ending`, `card_ending` | As written |
| `counterparty`, `counterparty_ref_ending` | As written |
| `limit_scope`, `previous_limit`, `new_limit` | Limit changes: own bank or other banks (also "intrabank" and "interbank"); the limits as written |
| `wallet` | The mobile wallet named, for a card added to a wallet |
| `cooling_hours` | The number of hours the message states, for the digital token notices |
| `reference` | A transaction reference, where the message gives one |

**Kinds**

| `kind` | Meaning | Carries its own time? |
|---|---|---|
| `payment_alert` | An outgoing payment | PayNow: yes. Card: no |
| `transaction_limit_change` | A limit raised or changed | Yes |
| `token_setup_code_sent` | The one-time code for setting up a digital token | Yes |
| `digital_token_activated` | The digital token was set up | Yes |
| `token_cooling_notice` | A reminder of when the token can be used for high-risk transactions | Yes (the set-up time) |
| `card_added_to_wallet` | A card added to a mobile wallet | No |
| `card_multiple_transactions_notice` | A notice that a card was used several times that day | No |
| `card_blocked` | A card blocked by the institution | No |
| `alert_sent` | Any other complete message from the institution | Either |

**The DBS pattern table** (replaces the four patterns in U-27.3; fixed words only; every prefix in point 5 is accepted)

| No. | Kind | Fixed words |
|---|---|---|
| 1 | payment_alert, PayNow | `Successful PayNow: S$[amount] from A/C ending [NNNN] to [payee] (UEN ending [XXXX]), [DD Mon HH:MM] SGT. If unauthorised, call DBS hotline.` |
| 2 | payment_alert, card | `A card txn of [CUR][amount] from DBS/POSB card was completed. If unauthorised, call DBS hotline.` |
| 3 | transaction_limit_change, own bank (SMS) | `You've increased your DBS/POSB transfer limit to S$[amount] on [DD Mon HH:MM]. If unauthorised, call DBS hotline.` |
| 4 | transaction_limit_change, other banks (SMS) | `You've increased your other bank's daily limit to S$[amount] on [DD Mon HH:MM]. If unauthorised, call DBS hotline.` |
| 5 | transaction_limit_change (email) | Subject `digibank Alert - Successful limit update`; body lines `Transaction Ref: [n]`, `You've successfully updated your limit for [Intrabank or Interbank] payments.`, `Date and Time: [DD Mon HH:MM] (SGT)`, `Previous Limit: S$[n]`, `New Limit: S$[n]` |
| 6 | token_setup_code_sent | `ALERT: DO NOT share this OTP with anyone. You're setting up your DBS digital token which can be used to approve online transactions such as payments and transfers, adding a new payee and updating your contact details. If unauthorised, call DBS hotline. To proceed, enter [code]. [DD/MM HH:MM]` |
| 7 | digital_token_activated | `You've set up your digital token on [DD/MM HH:MM]. As a safety precaution, high risk transactions can only be done in [N] hours. If unauthorised, call DBS hotline.` |
| 8 | token_cooling_notice | `As a safety precaution, your digital token set up at [DD/MM HH:MM] can only be used for high risk transactions in [N] hours. If unauthorised, call DBS hotline.` |
| 9 | card_added_to_wallet | `You've successfully added your DBS/POSB card ending [NNNN] to [wallet] to pay using the mobile wallet. If unauthorised, call DBS hotline.` |
| 10 | card_multiple_transactions_notice | `Your DBS/POSB Card ending [NNNN] was used for multiple transactions today. If it is unauthorised, please call DBS hotline.` |
| 11 | card_blocked | `Dear Customer, for security reasons, your card number ending [NNNN] has been blocked from use. Please call DBS hotline immediately.` and `Dear Customer, our attempts to call you were unsuccessful. For security reasons, your card number ending [NNNN] has been blocked. Please call DBS hotline.` |

Pattern 2 settles the card alert that U-27.3 left waiting for a sample.

**Messages with no time of their own** (replaces rule 5 in U-27.4)
- They are kept and counted by kind, with `time_source: none`. They are not left out.
- They take no part in any comparison of times, and no time is worked out for them.
- The phone's date line (`phone_time_line`) is the time the phone shows, not the time the institution sent the message. It is stored and is not used or printed until Elena decides whether and how it may be shown.
- Consequence for the summary: card payment alerts can be counted but have no first and last time from the screenshots. E-1 as approved gives a first and last time, so a count-only form of it needs Elena's approval before it prints.

**A file can hold the same kind more than once.** For example two digital token set-ups on different days. Each is its own entry; code does not keep only the first or the last.

**The institution's own report is a better source of alert times, and is outside U-27.** Its SMS table is text, with the date, the time and the year for every SMS, including the ones that carry no time in their words. Reading that table is the first fallback named in 15.3. Two questions for the update's session before U-27 is built: is that table read today by the same text-reading step that failed the proof of 9 Dec; and does the upload path keep full card numbers or identity numbers from such a report anywhere. Both are reported to Elena before any change.

**The made-up files** gain: a screenshot of an emailed limit alert; SMS with a one-time code; a token set-up, its cooling notice and a second set-up on another day; card alerts in a foreign currency with no time; a card added to a wallet; a card-blocked notice; and all three date forms. Made-up values only.

### 15.14 The update on staging: what staging runs before it (the undo target; agent 1, 10 Dec, read only)

Asked by Elena on 9 Dec. Read through the Render API and the Supabase CLI; nothing on staging was changed.

- **Render.** `guidebuoy-staging-web` (`srv-dabtf78jo6nc738snvh0`, web service) and **`guidebuoy-staging-worker`**
  (`srv-dabunh0n74is738hvofg`, background worker). Both deploy from branch `main` and are live on `fee7dcbe`
  (worker 9 Dec 09:31:29 UTC, web 09:32:54 UTC).
- **Edge functions** (project `yqqkkftfddxuxmpxwbcj`), the five the update deploys: `run_fidrec_pack_v1` v19
  (30 Nov 07:21 UTC, `verify_jwt` on), `run_bank_pack_v1` v18 (30 Nov 07:20 UTC, on), `bright-function` v55
  (30 Nov 07:20 UTC, off), `run_case_decision_v1` v23 (30 Nov 03:03 UTC, off), `evidence_processed_v2` v27
  (29 Nov 17:08 UTC, off). The other five are unchanged by the update.
- **Their commit is not known.** No commit is recorded at deploy, and the copy Supabase serves back has its types
  stripped, so it cannot be matched to a commit by its files; no commit of 24 to 30 Nov matched them. The deploy times
  show they came from more than one commit. **The undo target is the copies themselves:** all five downloaded on
  10 Dec (38 files) to `C:\guidebuoy-backups\fidrec-update-staging\functions-before\`, with the function list in
  `functions-before.json` beside it. Staging runbook 6.1 downloads them again into the same folder before step 6.

### 15.15 U-26: what it takes to build the records table (agent 2's analysis, 10 Dec; nothing built)

Starting point: 15.9, Elena's decisions in 15.10, approvals Part 10 (T-4 to T-9, R-1 to R-13). Read against the release
commit `31340f7d`. Applies what U-27 (15.13) and L-56 showed this week: the model only copies, into a fixed schema, at
its lowest thinking setting; code decides; a count check means nothing read in part is used as if whole.

**The finding that shapes the design.** "Provided" and "Provided in part" are facts about the records. "Declined" and
"no record held" are facts about the reply. So the answer for each request comes from two sources, joined by code:
- the parts the uploaded records contain (step 3 below);
- what the institution's letters say (step 2 below).

The person's screen answer (R-5, R-6) stays as the third source. Who wins where they disagree is decision 1.

#### 1. Reading the requests

| Source | How it is known | Reading needed |
|---|---|---|
| Our Bank dispute pack's letter | Our pack wrote it: the requests listed, the period (`recordsPeriod`) and the date the pack was made are in the pack's stored report (`update_record_requests`). | None. The date it was sent is not known: R-3 asks it. |
| The person's own email or letter to the bank | Read. | Yes, see below. |
| The FIDReC stage | Per 15.10(a) the FIDReC pack is the second request. The pack made is known; the date it was filed is not. | None. A new question asks the filing date (decision 6). |

- **Already known without reading:** the eleven requests (`RECORD_REQUESTS`); which apply to the case (15.10(g)), from the account kinds already read and from whether a card was added to a wallet; and which pack-text gaps each request covers (`RECORD_REQUEST_COVERS`, tested today).
- **Today's gap:** the letter prints all eleven whatever the account (`buildBankPackUpdate`). 15.10(d) changes that and is part of U-26.
- **The person's own letter.** A letter or email is already transcribed and stored at upload (`case_documents_content`).
  - Code reads that stored text sentence by sentence and maps each sentence to a request with a fixed phrase table per request, built like `RECORD_REQUEST_COVERS`. No new model step.
  - A sentence that names no request ("please send me all records") counts for no row (decision 5).
  - The upload reading already gives one fact, `access_record_requested`, with a date and no per-request detail. U-26 keeps that fact and adds the per-request mapping from the stored text.

#### 2. Reading the replies

- **Documents read:** the institution's letters and emails (`bank_correspondence`), including its final reply.
- **Already copied:** their text was copied word for word at upload. The U-12 diagnostic showed the copying step is not the weak one; the second, interpretive reading is.
- **How it is read:** code over the stored text, with fixed phrase tables (rules in the table below). Every row's answer cites the document and the sentence that decided it.

| Answer | Set by code where |
|---|---|
| Declined (E#) | A sentence holds a refusal phrase ("unable to provide", "not able to share", "internal", "confidential", and the like) and names the request or its subject. A refusal that names nothing applies to every request asked in that round (decision 7). Only ever with the document (W-7a, T-6). |
| The institution states it holds no record | A sentence holds a no-record phrase ("no record", "do not hold", "not available") and names the request. |
| Provided / Provided in part | Not from the reply's words. "We enclose the records you requested" does not make a row "Provided". Step 3 decides it. |
| No answer | A reply exists but no sentence applies to the request. |
| Not provided | The default (15.9, point 5). |

- **Count check for a letter:** the upload already refuses a PDF whose pages read differ from its page count (`evidence_processed_v2`, `document_pages_missing`; `page_count` is stored). U-26 uses a letter only where `page_count` is set and its stored text is not empty. Otherwise the letter sets no answer and the screen says it could not be read in full.
- **Second round:** a reply dated after the FIDReC pack was filed waits for "make a pack again" (15.10(a), L-26).

#### 3. Reading what was given

- **Fixed parts.** Each request is split into fixed parts, taken word for word from W-13b. Logins, for example, has five: date and time, device ID, IP address, app or browser, how authenticated. Eleven requests give about 45 parts, approved once (decision 3).
- **What marks a part present today, and the weakness.** Today the records reader (`bank_access_record`, `card_authentication_record`) gives `access_events` and `card_auth_events`. A part is present where at least one line of the institution's record for the period carries that field (`deviceRef`, `ip`, `channel`, `authorisedBy`, …). That reading is the step that failed the U-12 proof and that L-56 names. "Present" is safe on one line read. "Not present" is not: it would be printed against the institution on a reading that may have missed a column.
- **Proposal, by U-27's rule:**
  - A new model step copies only the record's column headings and field labels, word for word, into a fixed schema (`page`, `order`, `text`).
  - It is one call per page, at the lowest thinking setting (as 15.13, U-27.2), with no classification.
  - Code maps the headings to parts with a table per institution. DBS comes first; OCBC and UOB each need their own made-up samples.
  - A part is present where a heading maps to it, or where a line read carries it.
  - A part prints as "Not in the records" only where all three hold:
    - every page's headings were copied;
    - the L-56 count of timed lines against entries agrees;
    - neither shows the part.
  - Otherwise the row says the records could not be read in full (new wording).
  - This takes the place of 15.10(c)'s widening of the records reader (decision 8).
- **Request 10, the balance, and request 11, the meaning of codes:** the balance counts as provided only from the institution's own record or letter, not from the person's statement (decision 4). Request 11 is marked present where the record carries a legend or a line on completeness.
- **The institution's investigation report:** read for parts only after L-56's count check exists, and after L-57's redaction (the report holds full card and identity numbers).
  **Changed by Elena, 12 Dec, 20:21:** the investigation report is **in** U-26 ("bank investigation report is a must"); it does not wait for L-57. L-56's count check is in the patch, which comes first. Until L-57, U-26's own outputs carry the redaction rule of U-27.7: a card number appears only as its last four digits, an identity number as `[id]`, a one-time code as `[code]`, and code refuses any new row or printed line where one is left. L-57 (masking at upload, in storage and in what is sent to the model providers) stays after the client's case.

#### 4. The matching

- **One row per request that applies.** The row's columns follow T-5:
  - Record requested
  - Requested in the complaint to the institution (date)
  - Requested again (FIDReC pack, filing date)
  - The institution's answer
  - What the records provided contain
  - Not provided
- **Code decides every cell:**
  - Applicability and dates: from the pack and the person's answers.
  - The answer:
    - Declined or no record: from the reply's sentence.
    - Provided or in part: from the parts marked.
    - Otherwise No answer or Not provided.
  - The T-7 line under the table: counted from the rows.
  - The T-8 request: the rows marked Not provided or Provided in part.
- **The model copies headings only** (step 3). It does not decide an answer, a part or a match.
- **No part-read data is used:** a document that fails its count check contributes nothing to any row. Its rows show the approved default, and the screen names the document.
- **Stored, not part of the confirmed facts (15.10(b)):** the register and the person's answers. The pack computes the table when it is made, and the FIDReC confirm step shows R-13.

#### 5. Size

**Reused as it is:**
- the eleven requests and their coverage map;
- the records question and its stored answers (B-9 to B-12, `records-asked.ts`, `journey_access_record_*`);
- the stored transcriptions;
- the records reader's events;
- the document types;
- the section writer, renderer and flags;
- the approved wording T-4 to T-9 and R-1 to R-13.

**New:**

| Work | Days |
|---|---|
| One migration: a table of requests per case (request, round, date asked, answer, answer's source: code or person, the document and sentence that decided it). RLS as the other case tables | 1 |
| The register, applicability (15.10(g)) and the letter listing only the requests that apply (15.10(d)) | 1 |
| Reading requests and replies from stored text: phrase tables, the page-count check | 2 |
| Parts: the table of about 45, the heading-copy step, DBS heading map, the presence rules | 3 |
| The matching and the answer rules | 1 |
| Screens "Records you asked for" (R-1 to R-12) and R-13 on the confirm step | 2 |
| The pack table, its place (15.10(f)), T-7, T-8 | 1.5 |
| Made-up files: two bank letters with requests, four replies (declined in part, no record, blanket enclosed, silent), a DBS records export with headings, a records export missing columns | 1 |
| Tests first throughout; a ten-read proof of the heading-copy step on the made-up export (US$3 ceiling); staging check | 1.5 |
| **Total, DBS only** | **about 14 working days** |

**Largest unknowns:**
1. **Records formats:** how institutions lay out their records. Only DBS shapes have been seen. Each new institution needs a made-up export and a heading map.
2. **Reply phrasing:** how varied the institutions' wording of a refusal is. The phrase tables will miss some; a miss falls back to "Not provided", never to a wrong "Declined".
3. **Dependencies:** U-26 depends on L-56's count check and L-57's redaction. Both come first with U-27, so U-26 starts after them.
4. **Older cases:** cases made before the switch hold no request list. Their register would start from the person's answers only (decision 9).

#### 6. What waits on Elena (beyond T-4 to T-9 and R-1 to R-13)

1. **Who wins on a disagreement:** the person's screen answer or the documents. The agent's proposal:
   - Code pre-fills the screen from the documents, and the person may change it.
   - "Declined" needs the document either way (R-7).
   - Where the person says "It gave these records" and the parts show gaps, the pack prints "Provided in part", with the parts.
2. **"Provided" and "Provided in part" come from the parts the records hold,** not from the reply's words.
3. **The list of about 45 parts and their short names,** for R-9 and R-10.
4. **Whether a fact stated in a letter's prose counts as provided:** for example, "the payment was approved with your digital token". Proposal: yes, marked "stated in the institution's letter (E#)", kept apart from the records. New wording.
5. **The person's own request letter:** does a sentence that names a request in part count as asking it? Are requests outside the eleven shown?
6. **The second round's date:** a new screen question, "When did you file with FIDReC?". New wording.
7. **A refusal that names no request:** does it apply to every request asked in that round?
8. **15.10(c):** replace the widened records reader with the heading-copy step of step 3.
9. **Older cases:** no register before the switch, or one from the person's answers only.
10. **New wording:**
    - The row line where records or a letter could not be read in full.
    - The screen line for a pre-filled answer ("From your bank's letter of [date]: …").
    - "Stated in the institution's letter (E#)".
    - The screen line for a reply that arrived after filing.
11. **Order:** after U-27, L-56 and L-57, as 15.13 sets out.

#### 7. Elena's answers (13 Dec, sent to agent 2)

1. **Disagreement:** agreed as proposed. Code pre-fills the screen from the documents and the person may change it; "Declined" only with the document; where the person says the records were given and the parts show gaps, the pack prints "Provided in part" with the parts.
2. **Provided / Provided in part** come only from the parts the records hold, never from the reply's words.
3. **The parts:** agent 2's sheet of 13 Dec lists 51 parts (not about 45). Awaiting Elena's approval, with the reviewer's notes.
4. **A fact stated in a letter's prose** counts, shown apart from the records as "stated in the institution's letter (E#)".
5. **The person's request letter:** a sentence counts where it clearly names that record; a general "all records" counts for nothing. Requests outside the eleven are not shown this release (backlog).
6. **Second round's date:** a new screen question, "When did you file with FIDReC?".
7. **A refusal that names nothing** counts as Declined for every request in that round, quoting the sentence, except where the records show the parts were given.
8. **15.10(c):** the heading-copy step of step 3 replaces the widened records reader.
9. **Older cases** get a register built from the person's screen answers.
10. **New wording:** agent 2's five sentences of 13 Dec. Awaiting Elena's approval.
11. **Order:** as already set (10 and 12 Dec): patch, U-27, U-26, the client's case; L-57 after. U-26 carries the U-27.7 refuse-only rule until L-57 (`8b9a72e5`, widened check `2f203ab1`).

**Estimate (agent 2, 13 Dec):** about 15 working days, DBS only; about 1 day done. Other institutions extra.

**Later on 13 Dec (Elena):** sentence 1 approved as written; the parts are 53 (5.1 split into alerts, one-time codes and approval requests; 9.1 and 9.2 reworded); when a deciding sentence is dropped by the refuse-only check, the row keeps the answer code decided and names the document, and only the quotation goes (built on `feat/u26-records-table` at `347f01fe`).

**Changed by Elena, 13 Dec, 18:16: U-26 moves to the product backlog.** It is not part of this release or the next one. The order is now: this release (`31340f7d`, route R2, switch off), then the patch, then the backlog. Elena's client's case does not wait for U-26: she prepares the comparison of records requested against records provided herself, outside the platform, for the client's adjudication submission. The branch `feat/u26-records-table` is kept as it is; the answers and approvals above stand.

### 15.16 Step 10 walkthrough of `31340f7d`, switch off (Elena, 13 Dec, 20:48)

**Result: pass.** 18 of 19 steps passed, none failed, one blocked (step 3, by W-1 below), none not run. Elena's words: "in general its a pass". The FIDReC packs carry none of the update's sections, as route R2 requires. Cases checked by ID only: `b6086175`, `f74ce979`, `9f0b27dc` (made-up data on staging).

**Defects found, none blocking; to be fixed in the next patch release (Elena):**
- **W-1. No way back from "Upload supporting evidence".** There is no back button in the app, and the browser's back button sends the person to the sign-in page, then to My cases, then back to the upload screen. So the person cannot check their answers once on the upload screen. Fix: a back button in the app, and the browser's back button returns to the last signed-in screen, never to sign-in. (Reviewer's note: being sent to sign-in on back may be a redirect bug; it matters most on phones, PB-011.)
- **W-2. "Check or change your facts" is missing after a paid pack.** The free evaluation has it; the Bank dispute pack and FIDReC pack pages do not, so after the bank pack the person found no way to change or update the facts. Fix: the same button on all three.
- **W-3. The free evaluation has no Word (.docx) download.** The two packs have one. Fix: the same downloads on all three.
- **W-4. The FIDReC pack page also shows the Bank dispute pack section further down,** which invites generating the bank pack again. Fix: remove it from the FIDReC pack page, so it is not generated again. (The agent checks whether it is a new generation or only a link to the pack already made.)
- **Noted, step 8:** a technical records file got the screen line "has lines that look like payments. We did not read them as payments …". With the switch off no document is typed as an access record, so this is expected tonight; to be checked again when the switch goes on.

All four fixes need Elena's approval of any new screen wording; W-2 to W-4 align the three result pages to one standard.

**Next release (Elena, 13 Dec, 20:52): "U-27 goes out next in the patch release after this".** The patch release after `31340f7d` carries the patch, U-27 (from `feat/u27-alert-transcription`, which holds the whole patch) and W-1 to W-4. It needs its own staging gate. U-26 stays in the backlog (PB-012).

### 15.17 Production release of `31340f7d`, route R2, switch off (13 Dec; record by agent 2, counts and IDs only)

**Decision (Elena, 13 Dec):** "release 31340f7d alone tonight, route R2, switch off; not the combined release. I sign off step 10 (the staging walkthrough). Restore point: today's backup plus point-in-time recovery is accepted." Runbook: `docs/release/fidrec-update-production-runbook-2026-12-09.md`. Agent 1 ran every production step, each on Elena's go given at the time in agent 1's session; agent 2 checked each result from the saved files. Step files: `C:\guidebuoy-backups\release-2026-12-13\` (outside the repo). Times are SGT.

**Result: released.** Production web and worker run merge commit `0b6c61c7422cdfa13e006d5f4bbf99f98afd78bc`; the five functions run `31340f7d`; `FIDREC_UPDATE_SECTIONS_ENABLED` is off everywhere. No purchase was made for this release (Elena, 10 Dec). Step 8 (the switch on) did not run: it waits for the patch (route R2).

| Step | Time | Result |
|---|---|---|
| 0 | 20:58 to 20:59 | `check:env-set`: 0 failed, 0 pending, 7 known warnings. Elena: both price settings start `price_`; the switch missing or `false` on `guidebuoy-prod-web` and `guidebuoy-prod-worker`. |
| 1 (read only) | 21:04 to 21:06 | 46 migrations, newest `20261128120000`; corpus tables as the runbook (10 documents, 175 clauses); functions as on 8 Dec, copies of the five kept; 13 Edge secrets, switch absent; web and worker live on `af196a3`; 0 packs in progress, 0 sold in 24 hours. Edge settings recorded by name and short hash only. |
| 2 | 21:28 | PR #180 merged as a merge commit: `0b6c61c7`, parents `1cbaf198` and `31340f7d`, tree equal to `31340f7d`. Run 49115063968: all eight checks passed (the two public UI runs finished after the merge). No deploy. |
| 2a | 22:02 | Latest scheduled backup 13 Dec 07:13:59; point-in-time recovery on (Elena; earliest restore time not stated). |
| 3 | 22:02 | The eight migrations, hashes equal to staging's both ways, dry run listing exactly the eight, one push, no error. 54 migrations, newest `20261206120000`; health 200. |
| 4 | 22:08 to 22:09 | 44 corpus files, each hash-checked against staging's list first, 45 runs, each its own transaction, all exit 0. 42 verified versions, 45 approved statements, 6 confirmed term requests, 0 legacy not draft, 0 FSM-N13/N14 verified; 27 rows by document, equal to staging's list; check 4a `{12}`. |
| 5 | 22:47 | U-13 coverage, read only, rolled back: `(0 rows)`. File generated from `check-coverage.ts` at `31340f7d` on 13 Dec (sha256 `447cec47…4123`); it differs from staging's 10 Dec file only in the run date. |
| 6 | 23:04 to 23:07 | `deno check` (`denoland/deno:2.1.4`) at `31340f7d`: 0, 0, 0, 24, 55 errors, the accepted counts. 0 packs being made. Deployed one at a time, `verify_jwt` kept: `run_fidrec_pack_v1` v3 (on), `run_bank_pack_v1` v3 (on), `evidence_processed_v2` v4 (off), `bright-function` v6 (off), `run_case_decision_v1` v5 (off). The other five unchanged; all ACTIVE. Start-up logs read by Elena in the dashboard: her line left the time and the choice "no entries yet / no errors" unfilled; either means no start-up error. |
| 7 | 23:14 to 23:19 | Both live on `af196a3` before each deploy. Worker `dep-dcfbchegekts73ahe6sg` live 23:15:10; web `dep-dcfbd2lg1s2s73a2mt00` live 23:18:16. One minute after: `/api/health/live` 200; home, `/pricing`, `/faq` 200; `/pricing` and `/faq` show `PACK_PROBLEMS_LINE`, the old refunds line absent; both packs offered at unchanged prices; crawl files fresh, no purge needed. Render logs: 0 error lines (worker 19 lines, web 100). Checked separately by agents 1 and 2. |
| 9 (read only) | 23:26 to 23:27 | 9a as step 4, the 27 rows identical; 9b `(0 rows)`; 9c switch absent from Edge secrets, `check:env-set` identical to step 0, Elena: unset on both Render services at 23:26; 9d the function list identical to step 6's. |
| 10 | 23:48 to 23:58 | IndexNow for `/faq` and `/pricing` only: hash checked, repeat dry run listing the same two pages, sent once at 23:58:18, HTTP 200. |

**Differences from the runbook, each reported to Elena at the time:**
- **Step 2, the run the merge started on `main`:** run 49115472286 (push to `main` at `0b6c61c7`, 21:28 to 21:37) failed
  at one step only: "Verify authenticated preview release SHA" in the job "Playwright preview handshakes" ("Deployed
  preview commit SHA does not match HARBOR_RELEASE_SHA"). That step checks that staging serves the commit under test;
  staging then ran `31340f7d`, whose tree is the same as `0b6c61c7`'s (`7f94e490`), so no code differed. The other six
  jobs passed. The preview tests after that step and the job "Playwright authenticated and provider-delivered" depend
  on it and were skipped, not failed. The release's gate was run on `31340f7d` on staging (10 Dec, three counted runs).
  (Added 14 Dec on Elena's request; checked by agent 2 from the run's jobs and log.)
- **Step 6 `deno check`:** two attempts ran no check (the container was given `check` without `deno`, then a read-only mount where Deno could not write its lock file; `31340f7d` holds no `deno.lock`). The third, on a writable scratch checkout, is the check counted.
- **Step 9c, Render:** the Render API key is refused (403) on env-vars, so the switch on Render rests on Elena's dashboard reading. Agent 1's check script printed "unset" on the 403; fixed (Elena, 13 Dec) to print "NOT READ" on any refused or failed read (`C:\guidebuoy-backups\ops\render-switch-check.cjs`, outside the repo).
- **Step 10, IndexNow:** the release's `scripts/indexnow-submit.ts --from af196a3 --to 0b6c61c7` lists 25 pages, because it counts any change under `lib/` or `components/` as touching every public page. Only `/faq` and `/pricing` changed wording. A one-off script using the release's own `submission()` and `indexNowKey()` lists those two (sha256 `46503d0d…69c1`, kept with the step files). Sent on Elena's go: HTTP 200.
- **Step 10, Cloudflare purge:** not needed; step 7 found the pages and crawl files current.

**Follow-ups (none blocks this release):**
- `robots.txt` is served with `max-age=14400` by Cloudflare, even on a cache miss, against the 14 Nov rule (1 hour). The app sets 1 hour for it as for `sitemap.xml` and `llms.txt`, which arrive with 1 hour; unchanged between `af196a3` and `0b6c61c7`, so older than this release. To check in Cloudflare's settings (Elena).
- The Render API key cannot read env-vars; a second reading of the switch needs read access (Elena's decision).
- `scripts/indexnow-submit.ts`: a way to submit named pages, or a narrower rule for shared code, before the next release.

**Next:** the patch release carries the patch, U-27 and W-1 to W-4 (15.16), from `release/u27-w14-<date>`, which agent 1 cuts after this release; it needs its own staging gate. Step 8 runs with it.

### 15.18 Next release: U-27 with W-2 to W-4; W-1 moves later (Elena, 14 Dec, 00:03)

- **Changed by Elena:** W-1 (the back button, and the browser's back going to sign-in) moves to a later release: "push return button to another release i dont want to wait. it is not critical". The next release carries the patch, U-27 and W-2 to W-4 only (W-2 to W-4 built on `fix/walkthrough-w1-w4` at `3af4ce2b`).
- **Elena's aim:** release as soon as possible, then generate the FIDReC pack for her client's case on production, with the client's own documents, to check that the pack is generated correctly. That needs the switch on in production (step 8 of the production runbook), so this release's staging gate and walkthrough run with the switch on.
- The rules stand: a staging gate of three counted runs, no retry; Elena's walkthrough on staging; Elena's go for each production step.

### 15.19 The type check of the U-27 release (Elena, 14 Dec)

`deno check` (Docker, `denoland/deno:2.1.4`, `--node-modules-dir=none`) at `a8579559`, run by agent 1 and again by
agent 2 with the same results: `run_fidrec_pack_v1` 0, `run_bank_pack_v1` 0, `bright-function` 0,
`run_case_decision_v1` 55 (accepted defect 7), `evidence_processed_v2` **27**. Its 24 accepted errors are unchanged;
the three new ones are in U-27's code (`index.ts` lines 623 and 624, TS2339; the `onAttempt` callback type, TS2322).
`run_case_extract_v4` has **104** errors, the same 104 lines at `31340f7d` and at `a8579559`. It is not deployed by
this release: the only change it sees, two new exports in `_shared/model-usage.ts`, is code it does not import.

**Decided (Elena, 14 Dec):**
- Fix the three new errors only if the fix is type-only and changes no behaviour. Agent 2 confirms that from the diff;
  all tests must pass, and the ten saved run-3 readings are replayed. Then a new frozen release branch from the fixed
  commit, and staging and the gate run on it. If they cannot be fixed without a behaviour change, 27 is accepted and
  staging runs on `a8579559`.
- **`run_case_extract_v4`'s 104 errors are accepted** as its known count. Follow-up: clear them, or check them, when
  that function is next changed.
- Replay baseline at `a8579559` (agent 2): the ten run-3 readings give 10 of 10 the same as saved, verdict pass.
- **Result (14 Dec):** fixed. `d8805324` on `feat/u27-alert-transcription`, two lines of `evidence_processed_v2/index.ts`:
  a parameter type narrowed to what is passed, and an `as` assertion on the same object; both are removed before the
  code runs, so nothing runs differently (agent 2, from the diff). At `d8805324` (agent 2's own run): `deno check` 0, 0,
  0, 24 (the same 24 lines), 55; `tsc` 0; contracts 1661, 1652 pass, 0 fail, 9 skipped; the ten run-3 readings 10 of 10
  as saved, verdict pass. New release branch `release/u27-w24-2026-12-14-b` at `d35fbbcb` (`d8805324` with `3af4ce2b`
  merged), locked; it differs from `a8579559` only by the fix. `a8579559` is not used.

### 15.20 U-27 with W-2 to W-4 on staging, switch on (14 Dec; agent 1 ran each step, agent 2 checked each)

On Elena's overnight go and her type-check decision (15.19). Release `release/u27-w24-2026-12-14-b` at `d35fbbcb`,
locked. Step files: `C:\guidebuoy-backups\release-2026-12-14-staging\` (outside the repo). Times UTC, 13 Dec.

| Step | Result |
|---|---|
| Functions | Undo copies of the five kept. `run_bank_pack_v1` v22, `run_fidrec_pack_v1` v23 (`verify_jwt` on), `bright-function` v59, `evidence_processed_v2` v31 (off), each one up; `run_case_decision_v1` stays v26: "No change found", because its only changed file since `31340f7d` (`update/contract.ts`, three optional interface fields) is types only (agent 2, from its module graph). The other functions unchanged. |
| Web and worker | Both from `31340f7d` to `d35fbbcb`, by commit: worker 17:13:17, web 17:16:15. Health 200. |
| U-13 | Coverage file from `d35fbbcb`, dated 14 Dec SGT (sha256 `c7672ca4…94876`): `(0 rows)`, read only, rolled back, 17:22, before the switch. |
| The switch | Render refused agent 1's key (403) on the staging worker, nothing set. Elena set both Render services to `true` (live again on `d35fbbcb` 17:34:42 and 17:34:51); the Edge secret set at 17:35:09 (digest of `true`). On in all three places. |
| Fixtures | 38 made-up cases for userA, userB and deletionUser, dry run then apply, before each attempt; the two fixture secrets set each time. |
| Gate attempt 1 | Run 49141543908: **clean**, 8 of 8 jobs. Counted run 1. |
| Gate attempt 2 | Run 49147169727: one failure, `paid-pack-journeys.spec.ts:130` "the free evaluation, then the FIDReC pack", chromium-1440, "outside of the viewport", the test's record `viewport` 0, button at -662. **Counted run 2 under 12.65** (the 0 px window, Elena's change of 8 Dec): the test passed in attempt 1; the five-service handshake step it cut off passed in attempt 1; the same 268 tests otherwise. Classified separately by agents 1 and 2. |
| Gate attempt 3 | Run 49153000677: **clean**, 8 of 8 jobs. Counted run 3. |

**Result: the gate passed, three counted runs in three of six attempts.** Staging is ready for Elena's walkthrough
(`u27-w24-staging-walkthrough-2026-12-14.md`). The 0 px window appeared this time on the free evaluation page, which
W-3 changed; it was seen on this test before W-3 (8 Dec) and passed in attempts 1 and 3, so noted only (L-33, L-34).

### 15.21 Walkthrough of `d35fbbcb`, switch on: stopped at step 2, then restarted (Elena, 14 Dec; reviewer's record)

- **What Elena saw (11:54):** staging case `37b9922e` (userA). After uploading the made-up statement and the made-up alerts file, the facts listed no payments and the free evaluation said "No document supports a confirmed fact yet".
- **Agent 1's finding (read only, staging):** only the alerts file reached the server (`d45d3c03`, read as payment alert screenshots, no error). The statement left no stored file, no record and no processing job. The fact run completed and set the alerts file aside with reason `no_year`, as built: no statement in the case gives the year. No model call failed.
- **W-5 (new defect, existing code, not brought in by this release).** `components/state-machine/layer1/evidence-upload-panel.tsx`, `handleFiles`: `if (!fileList || isUploading) return`. A file added while another upload is running is dropped with no message and no log. The reviewer read the line at `d35fbbcb`; the upload code is unchanged since `31340f7d`, so production behaves the same today. Candidate cause of the missing statement; to be confirmed by how Elena added the files. Fix and its release: Elena to decide. Any message shown needs her approval.
- **Gate gap (agent 1):** the gate uploads real files through `evidence_processed_v2` with the real provider (40 documents in the three runs), but never an alerts file. The walkthrough is so far the only end-to-end test of U-27 with the real provider. To add to the gate.
- **Also found by the reviewer, from the files Elena downloaded:** two PDF downloads of that case's free evaluation carry differently worded summaries, and the Word file matches only the first (agent 2 to find out whether a download rewrites the summary); the made-up statement and the made-up alerts disagree on payee, method and time for the same two amounts (agent 2 to correct the files).
- **Walkthrough:** restarts on a new case, one file at a time, each waited for until ready. Production stays on hold.
- **W-5, decided by Elena (14 Dec, 12:36):** fixed in the next release, with W-1, not in this one. Until then files are uploaded one at a time, each waited for until ready; Elena instructs her client to do the same.

**Step 6 failed, twice (Elena, 14 Dec, 12:38 and 13:12; reviewer's reading of the downloaded packs).** Made-up file `made-up-dbs-alerts-u27.pdf`, with the made-up statement in the case. Expected (agent 2's sheet): 4 payment alerts, 3 timed, first 10:02 and last 10:05 on 2 October 2026, and the line for 2 cut-off messages.
- Case `4ebcc6b5` (alerts file put in the checklist slot for the scam message): the FIDReC pack prints "The screenshots of payment alerts hold 1 payment alert(s). They carry no time of their own, so no first or last time is shown." No cut-off line. The evidence index lists the file as "a document identified by the Complainant as the scam message".
- Case `a29a6bb5` (alerts file put in the general upload): the same sentence, no cut-off line; the evidence index lists "screenshots of payment alerts (uploaded)". So the slot is not the cause of the count.
- In both packs the record section holds no row from the screenshots, and the chronology says the records do not show a digital token activated, though the screenshots show token, limit, payee and wallet messages with times.
- **Reviewer's note, from the code at `d35fbbcb`, not confirmed:** the count of 1 comes from the alerts file marker (`payment_alerts_no_time`), so the file was read and used; the timed events (`access_events` from `payment_alerts`, `fromAlerts`) did not reach the pack's input, or the staging transcription held no message time. Agent 1 to establish from the case's records, read only.
- The sentence printed is untrue for this file. Steps 5, 7, 8 and 11 passed on both cases. **Production stays on hold** until the cause is known and Elena decides.

**Accepted for this release by Elena (14 Dec, 13:24):** "we will have to accept this bug in PROD. and record the fixing for the next patch release". The release of `d35fbbcb` goes ahead once she finishes the walkthrough. Parked for the next patch release, none built into this one:
- **U-27 defect (step 6):** the timed alert events from screenshots do not reach the pack; the pack prints the count-only sentence for the untimed alerts alone, and no cut-off line. Cause not yet settled between the "context" label and another document's account being chosen (agents 1 and 2).
- **W-5:** the upload panel drops a file added during another upload.
- **The Complainant's points name "the sequence section"**, a heading that is never printed. Approved wording for the fix (Elena, 14 Dec): the points refer to "the Chronology" and "What each framework says about customer fault".
- **The gate** gets a test that uploads an alerts file with a statement through the real provider.
- W-1 as before.
- **Step 13 (Fix A), failed (Elena, 14 Dec):** staging case `987c0093`, userB, the story with no payment date that names only the discovery date (5 October 2026). The FIDReC pack dates both payments 5 October 2026, so Fix A's line does not print. **Read by agent 1 (read only, staging):** the fact runs used `fact-extract-v4` (switch on), not v3.1. The intake answer "incident summary" (revision `516eec82`) holds the same 166 characters as the story, and the two are read separately. The story reading gives the S$1,200 and S$900 payments no date, in every run. The answer reading gives them 5 October 2026, from the first run (`b8abc139`) on. The confirmed facts take the answer's dates (label `claimant_only`, in all three snapshots), so the payments are dated and Fix A does not apply. So the discovery date is taken as the payment date when the text is read as an answer, not as the story. Not yet settled: which prompt reads answers and why the same text gives a different date (agent 2). Also seen: the case holds three documents, uploaded after the first fact run (police report, a bank email marked as payment proof, the bank's reply), though the sheet says to upload nothing; the snapshots keep only the story's two payments. Parked for the next patch release; nothing built.
Until the fix, a FIDReC pack made with the switch on from a case holding DBS alert screenshots can state that the alerts carry no time when they do. Elena prepares the alert times for her client's case herself, outside the platform, as an addendum, together with the records comparison (15.15).
- **The production switch stays on after the client's pack (Elena, 14 Dec, 13:34):** "i will keep it on - no new customers or too many visitors yet to worry too much". The reviewer had recommended turning it off again until the fix. Agent 1 watches each sale as from 13 Dec; a FIDReC pack sold before the fix for a case holding alert screenshots is reported to Elena by case ID.
- **Cause of the step 6 defect, as agent 1 read it on both cases (14 Dec, read only; not yet checked by agent 2):** the alert events were written in every fact run, and neither case holds an alert-events fact afterwards. That fits the "context" label set in `alerts/facts.ts` keeping them out of the facts, and rules out another document's account being chosen. Left open by agent 2 when the fix stopped: inside reconcile, dropping the label would merge the alert events into the institution's own record without a question to the person, and add no device question; the other readers of those events (the bank pack, the free evaluation, the decision function, the facts screen) are not yet checked. The fix starts from these points.
- **Step 13 failed (Elena, 14 Dec, 14:06; case `987c0093`, userB).** Story with no payment date, naming only the discovery date, 5 October 2026. Both payments print dated 5 Oct 2026, so Fix A's line does not print. Elena had uploaded the made-up bank and card statements and removed them, because the FIDReC pack's checklist asks for a statement; she then put other files in those slots. The removed statements cannot be the source of the date: they date their payments 2 and 3 October, for other amounts. The story-date reading appears to take the discovery date as a payment date. Parked with the other items for the next patch. Also noted: the FIDReC checklist asking for a statement means a story-only FIDReC case (the one Fix A is for) needs other files in that slot.

### 15.22 Walkthrough of `d35fbbcb` signed off with accepted defects; the fix list for the next patch (Elena, 14 Dec, 14:20)

**Result:** 13 of 18 steps passed, 3 failed (6, 12, 13), 0 blocked, 2 not run (17, switch-off, not needed since the switch stays on; 18). Cases by ID only: `37b9922e`, `4ebcc6b5`, `a29a6bb5`, `987c0093`. Elena accepts the failures for this release and signs the walkthrough off; production follows the runbook, with her go at each step, the switch on at step 8 and kept on.

**Fix list for the next patch release, in the reviewer's order of harm:**

| # | Defect | Found | Effect on a customer |
|---|---|---|---|
| P-1 | U-27: the timed alert events from screenshots do not reach the pack ("context" label, agent 1's reading); the pack prints the count-only line for the untimed alerts alone and no cut-off line | Step 6, `4ebcc6b5`, `a29a6bb5` | The FIDReC pack states the alerts carry no time when they do, and that the records do not show a token activated |
| P-2 | A discovery date is taken as the payment date when the story gives none (v3.1 story-date line) | Step 12, 13, `987c0093` | Payments dated the day the scam was found; Fix A's line never prints |
| P-3 | W-5: the upload panel drops a file added while another upload is running, with no message | Step 1, `37b9922e` | A statement can vanish unseen; the case then has no payments |
| P-4 | The alerts file gets the notice "has lines that look like payments. We did not read them as payments because it does not look like a bank or card statement…" | Step 2 | A customer is told to upload the alerts as a statement |
| P-5 | The FIDReC pack's checklist demands a statement, so a story-only case (the one Fix A is for) needs other files in that slot | Step 13, `987c0093` | Customers without statements cannot reach the pack honestly |
| P-6 | The Complainant's points name "the sequence section", a heading never printed. Approved wording (Elena, 14 Dec): "the Chronology" and "What each framework says about customer fault" | Step 5 | A dangling reference in every FIDReC pack |
| P-7 | The gate never uploads an alerts file through the real provider | Agent 1 | P-1 was not caught before the walkthrough |
| P-8 | W-1: no in-app back from the upload screen; the browser's back goes to sign-in | 13 Dec | |
| P-9 | Two downloads of one free evaluation carry differently worded summaries | 14 Dec, `37b9922e` | The person's copies differ |
| P-10 | The made-up statement and alerts file disagree on payee, method and time | Agent 2 | Test data only |

**Until the fix, for the client's case (Elena's own steps):** upload one file at a time and wait for each to be ready; do not upload the alert screenshots to the case (they go in Elena's own alerts addendum); check every payment date on the confirm screen against the statements; in the Word file, change "the sequence section" to "the Chronology". The records comparison and the alerts table are Elena's own addenda, outside the platform.

**P-2, agent 2's reading (14 Dec, 14:26; code at `d35fbbcb`, not yet confirmed from the database):** the same 166-character text reached the model twice, as the story and as the `incident_summary` answer, both under the v4 prompt with the story-date line (`extraction.ts:380`). The story's reading left the payments undated; the answer's reading (run `b8abc139`) dated them 5 October, though that date is the discovery date and stands in a later sentence, not an earlier one. Each reading is then re-used in later runs (`run-reconcile.ts:400-439`), so these are single readings, not agreeing repeats. The answer won in the snapshot (`claimant_only`). For the fix: confirm the re-used readings from the database; do not read an answer whose text equals the story's; and tighten line 380 so a date of discovery or reporting is never a payment date.

### 15.23 Production release of `d35fbbcb`, U-27 with W-2 to W-4, switch on (14 Dec; record by agent 1, counts and IDs only)

**Decision (Elena, 14 Dec, after the walkthrough sign-off in 15.22):** production follows `docs/release/u27-w24-production-runbook-2026-12-14.md` (commit `7f4c7e34`), with her go at each step, the switch on at step 8 and kept on. Agent 1 ran every production step on Elena's go given at the time; agent 2 checked each result from the saved files. Step files: `C:\guidebuoy-backups\release-2026-12-14\` (outside the repo). Times are SGT.

**Result: released.** Production web and worker run merge commit `cf4fc60e8fa13c239aca0ca2dc54106c5f3ab237`; the five functions changed in this release run `d35fbbcb`; `FIDREC_UPDATE_SECTIONS_ENABLED` is `true` on the Edge and on both Render services. No migration and no data load in this release. No purchase was made (Elena, 14 Dec). Step 9 closed with Elena's 9e reading; the release is complete, the switch on (Elena, 14 Dec).

| Step | Time | Result |
|---|---|---|
| 0 | 14:26 | Elena, in Render: both price settings start `price_`; the switch not set on web or worker. `check:env-set`: 0 failed, 0 pending, 7 known warnings, identical to 13 Dec (attempt 4 counts; Elena accepted the first three as on 13 Dec). |
| 1 (read only) | 14:27 | 54 migrations, newest `20261206120000`; corpus 42 / 45 / 6 / 0 / 0, 27 rows by document, identical to 13 Dec 9a; 10 functions identical to 13 Dec's list, copies of the five kept; 13 Edge secrets, switch absent; web and worker live on `0b6c61c7`, `main`, autoDeploy off; 0 packs in progress, 0 sold in 24 hours. |
| 2 | 14:34 | PR #181 merged as a merge commit: `cf4fc60e`, parents `0b6c61c7` and `d35fbbcb`, tree equal to `d35fbbcb`'s (`9e955af9`). Required checks passed (run 49227545388). No deploy. |
| 2a | | Restore point: point-in-time recovery back to 14 Dec 07:13:58 SGT, accepted by Elena; the latest scheduled backup time not recorded. |
| 6 | 14:41 to 14:43 | `deno check` at `d35fbbcb` (clean checkout): 0, 0, 0, 24, 55 errors, the accepted counts. 0 packs and 0 jobs in progress. Deployed one at a time, `verify_jwt` kept, each with a new update time and bundle hash: `run_bank_pack_v1` v4 (on), `run_fidrec_pack_v1` v4 (on), `bright-function` v7 (off), `evidence_processed_v2` v5 (off). `run_case_decision_v1`: "No change found", time and hash unchanged (v5). The other five unchanged; all ACTIVE. Start-up log check: not stated (Elena, for the record; this replaces an earlier reading). |
| 7 | 14:51 to 14:57 | Both live on `0b6c61c7` before each deploy. Worker `dep-dcfp3pnf3r2c739l152g` live 14:52:12; web `dep-dcfp4t8473hc73dcien0` live 14:56:20. One minute after: `/api/health/live` 200; `/`, `/pricing`, `/faq` 200 with the same byte counts as 13 Dec; Render logs 0 error lines (worker 19, web 215). |
| 7a | 15:06 | U-13 coverage, read only, rolled back: `(0 rows)`. File from agent 2, dated 14 Dec (sha256 `c7672ca4…1194876`), differs from 13 Dec's only in the run date. |
| 8 | 15:07 to 15:14 | Elena set the switch `true` on both Render services first (web saved 15:07:57, live 15:08:47; worker saved 15:08:30, live 15:08:58; both `cf4fc60e`). Packs in progress at 15:12:52: 0 paid and not made, 0 jobs. Edge secret set `true` 15:13:20. One minute after: health 200, the three pages' byte counts as step 7, 14 Edge secrets with the switch's digest of `true`, Render logs 0 error lines (web 22, worker 8). Created between 15:07:57 and 15:14:42: 0 packs, 0 paid purchases, 0 jobs. Step 8 finished 15:14:21. |
| 9 (read only) | 15:20 to 15:22 | 9a corpus identical to step 1 (42 / 45 / 6 / 0 / 0, 27 rows). 9b Edge switch digest of `true`, the other 13 secrets unchanged since step 1; Render as Elena's step 8 reading. 9c every function's update time, bundle hash, `verify_jwt` and status identical to the list saved after step 6; all ten version numbers one higher, with no deploy (supporting evidence only). 9d 0 FIDReC packs made since step 8 (agent 1's summary line; the query output not saved as a file). 9e Elena, in the dashboard: no issue with `evidence_processed_v2` (time not stated). |
| 10 | | No public page changed, so no IndexNow send (Elena). Watching continues: each sale, the flags of each FIDReC pack (9d), the OpenAI limit. |

**Differences from the runbook, each reported to Elena at the time:**
- **Step 0 `check:env-set`:** three attempts ran no check (pnpm not on Git Bash's path; a usage error; `--production-ref` missing, giving one "pending" line). Attempt 4 counts.
- **Step 2, the push run on `main` (49228145358):** six jobs passed; "Playwright preview handshakes" was refused with no steps run (the `harbor-preview` environment's protection rules do not allow `main`), and the authenticated job was skipped. On 13 Dec the same job failed at its preview release SHA step instead. The workflow, the environment rules and the ruleset are unchanged; the cause is not found. Not a runbook check; a follow-up.
- **Step 6, start-up logs:** the check was not stated (no time, no functions). Elena, for the record: this replaces the earlier reading.
- **Step 8, the order:** Elena saved both Render values before agent 1's count of packs in progress, not after. She accepted the late count: no payment in the window, so no pack could be made during the change.
- **Step 9e, Edge logs of `evidence_processed_v2`:** not read by agent 1. The Supabase connector has no permission on the production project, and the CLI's sign-in is not used outside the CLI. Elena read them in the dashboard, as at step 6: no issue.
- **Step 9c, version numbers:** all ten functions' version numbers rose by one between the list saved after step 6 and 9c, with no deploy; update time, bundle hash, `verify_jwt` and status unchanged. The same as on staging between 13 and 14 Dec (runbook step 6); the version is supporting evidence only, so not a stop.
- **Step 9d, the record:** the query output was not saved as a file; the count rests on agent 1's summary line.
- **Render values:** the Render API key is refused (403) on env-vars, so the switch on Render rests on Elena's dashboard reading, as on 13 Dec.

**After the release:** agent 1's daily read-only alerts check runs under Elena's standing go (14 Dec) until the fix release is live, from 15:14:21 on: sales since the last check and, for each FIDReC pack sold, whether its case holds alert screenshots; case IDs and counts only, reported the same day only when there is such a case. The defects accepted in 15.22 (P-1 to P-10) are live with this release and go to the next patch.

### 15.24 First FIDReC pack made on production with the switch on: defects seen (reviewer, 14 Dec; no case content)

Production case `581d74e9`. The reviewer read the pack Elena downloaded. Nothing of the case is recorded here: no names, amounts, dates, references or quotations. Counts only. These add to the fix list in 15.22.

| # | Defect | Effect |
|---|---|---|
| P-11 | The duties section prints one alert-threshold entry per payment and per framework: 268 entries for 136 payments, each quoting the whole paragraph. About 110 of the pack's 131 pages are this one entry repeated | The pack is unreadable as filed. One entry per framework should cover a run of payments ("payments 1 to n") |
| P-12 | The institution's login record prints with no date or time on any row, though the record gives one for every row | The sequence is lost. To check: the record's year differs from the year of the statements |
| P-13 | The alerts file gave E-2 ("could not be read in full") on a file of 29 screenshots, out of order, with messages cut at page edges | One page or message refused loses the whole file (all-or-nothing, 15.13) |
| P-14 | Two loss totals print: the person's typed loss and the sum of the ticked payments, which differ | The summary and the remedy disagree |
| P-15 | A statement's printed warning of a late-payment charge was read as a charge made, and added to the remedy | A wrong remedy total |
| P-16 | "The records do not show that the Complainant asked the institution to dispute these payments" prints beside the institution's own reply to that request | The pack contradicts its own evidence |
| P-17 | A quotation from the institution's letter is cut mid-word at a length limit | A quotation is altered (rule: quotations are never altered) |
| P-18 | The card scheme is "not shown" though the card statement names the card's scheme | No scheme rules are set beside the card payments |
| P-19 | "No login from a device the Complainant states is not theirs" prints for a record with several device IDs | To check: whether the device question was asked and answered on the confirm screen, and whether its answers reach the pack |
| P-20 | "The records provided do not show the balance immediately before the first disputed payment" though the bank statement prints a running balance | The fraud-surveillance entry cannot be read against the framework's threshold |
| P-21 | Image-only uploads (app screenshots, a notice) are indexed as "an uploaded document" and not read | Their facts are missing from the pack |
| P-22 | To verify against the corpus: the conduct section says the E-Payments User Protection Guidelines "do not refer to reporting to the police" | Possible wrong statement about a guideline |
| P-23 | The pack has no place for the stage of the case (mediation done, adjudication) | "Filing with FIDReC" reads as if the case were not yet filed |

P-6 (the "sequence section" wording) and P-1 (alert times) were seen in this pack as well.
