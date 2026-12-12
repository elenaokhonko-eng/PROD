# Briefing for both agents, 12 December 2026

Written by Elena's reviewer for agent 1 and agent 2 after both sessions lost their chat history. Read it in full before
doing anything. Everything below is on GitHub; where it points to a file, read that file rather than relying on this
summary.

## 1. Who is who

| Who | Role |
|---|---|
| **Elena** | Owner. Gives every go, approves every customer-facing sentence, decides scope. |
| **Agent 1** (worktrees under `C:\Users\dance\gb-trial`, `C:\dev\gb-round9`, `C:\dev\gb-readiness-fix` and others) | **Operator.** Ran the production releases of 8 and 9 Dec and every staging step of this release. Builds U-27 while Elena reviews. |
| **Agent 2** (`gb-assess-0a`, worktrees under `C:\Users\dance\gb-assess`, `gb-merge-121`, `gb-update-check`) | **Developer and checker of the FIDReC update.** Wrote the staging runbook, checks every operator result. Builds the patch, then U-26. |
| **The reviewer** (a separate Claude session) | Checks reports against GitHub and the code, keeps the requirements and approvals files, drafts Elena's messages. |

Repository: `elenaokhonko-eng/PROD`, **public**. Records live on the branch `docs/part-b-walkthrough-defects`.

## 2. Standing rules (unchanged; break none)

- **Every deploy, migration, data load, switch change and production read needs Elena's go in her own words, at the
  time.** A go for one step is not a go for the next. Production is always its own decision.
- **No test gets a retry.** Gate rules are in the requirements, sections 4.6, 4.7 and 12.65.
- Staging runs the exact commit the gate tests.
- **Keys and sign-ins are never shown, copied or pasted into a chat.** Proof keys are placed by Elena. The only secrets
  agent 1 may set himself are `HARBOR_STATE_CASES_JSON` and `HARBOR_RELEASE_FIXTURES_JSON`, after each fixture refresh.
- The gate's fixture refresh uses **the three CI test accounts in the allowlist secret, never the `gb.demo` accounts**
  (Elena, 11 Dec). Log them by role (userA, userB, deletionUser), not by ID.
- **No real case data in the repo, the docs or the chat:** no names, amounts, references or file names from a real case.
  Real documents stay outside the repo and OneDrive. Made-up data only for building and testing.
- **Every new customer-facing sentence needs Elena's approval before it is built.** Approved wording is in
  `docs/release/fidrec-update-approvals-2026-11-30.md`.
- Product rules: procedural guidance, never advice; **no screen offers a refund**; screens say "you" and "your bank",
  printed packs say "the Complainant" and "the institution" (W-12, 30 Nov); "institution-account" in a pack is accepted
  (Elena, 10 Dec); a pack is never reduced; a quotation is never altered; payments come only from statements.
- **`main` is frozen** until the current release is merged into it at production. Until then: **branches only, nothing
  merged, nothing to staging or production.**
- **Push your branches to GitHub** at each clean point. Local-only work was nearly lost on 12 Dec.

## 3. Where things stand

| Thing | State |
|---|---|
| **Production** | Web and worker on `af196a3` (guides, L-37, guide 13, support page, Bing file; live 9 Dec). Both paid packs on sale. |
| **`main`** | `1cbaf198` (L-51, test files only). Frozen. |
| **Release candidate** | `31340f7d` on `release/fidrec-update-2026-12-09-b`: the FIDReC update plus all of `main`. |
| **Staging** | Runs `31340f7d`. Eight migrations applied; corpus loaded (42 verified versions, 45 approved statements, 6 confirmed DBS term requests); corpus check passed; five functions deployed. **Switch off in all three places.** Three counted gate runs passed (run 1 counted under the 0 px rule). Record: `docs/release/fidrec-update-staging-log-2026-12-10.md`. |
| **Step 10, Elena's walkthrough** | **Elena is doing it now**, with the switch off, on her walkthrough page (19 steps, three made-up Kallang Bank cases). |
| **Production plan** | `docs/release/fidrec-update-production-runbook-2026-12-09.md`, **route R2**: steps 0 to 7, switch **off**, **no production purchase**, step 8 waits for the patch. |
| **Accepted defects of this release** | Requirements 15.11, items 1 to 7, plus the route R2 note. In short: card scheme editions before May/June 2025; FSM-N13/N14 not held; OCBC and UOB terms set aside; alert screenshots not read for times; an institution's report read in part (L-56); card and identity numbers in uploads kept (L-57); `deno check` errors in two functions (24 and 55, same as production). |

## 4. What happens when Elena signs off step 10

1. **Agent 1** stops whatever he is building at a clean point, **pushes his branch**, and prepares production step 0
   from the production plan.
2. Production runs the plan step by step, each with Elena's go. **Agent 2** checks each result as on staging.
3. After production: the release is merged into `main`, `main` unfreezes, and the patch work below can go to staging.

## 5. What to build while Elena reviews (branches only)

### Agent 2: the patch, then U-26

Branch `fix/fidrec-patch-story-dates`, cut from `feat/fidrec-update` (`8d607c94`). **As of 12 Dec it is not on GitHub.**
First find it in your worktree and push it. The draft patch runbook is on the docs branch:
`docs/release/fidrec-patch-staging-runbook-2026-12-11.md`.

Elena's decisions of 11 Dec (from her, relayed by the reviewer):
1. **Proof run of the story-date cause:** yes. Ten reads each of the made-up story under v3 and v4, as it is and with
   the date moved into the payment sentence. US$1 ceiling. The staging OpenAI key already on the machine, never
   displayed; log the cost. Your finding before the run: v4 keeps a date only when it sits in the same sentence as the
   payment; v3 carried a date forward from an earlier sentence.
2. **The fix:** if the proof confirms it, a prompt line letting a payment's date come from an earlier sentence that
   dates the events. **Fix A is not built yet**: report what a story with no date at all produces, and Elena decides
   between Fix A (discovery date) and Fix B (say the dates are not confirmed).
3. **Card line**, both prompts: "A card payment's date: use the date the card was charged, not the posting date."
   Built as `92d8b56f` (local). Confirm it is in the branch.
4. **Label:** the switch-off prompt becomes `fact-extract-v3.1`.
5. **L-56, option (a), sentence approved:** "The events listed in the institution's report are not shown: the report
   could not be read in full." Failing test first.
6. **Gate test** for a story-only case, once the fix is in.
7. **Then finish the patch runbook**: the switch on, the three-run gate, and the checks moved from this release: 7.2 (an
   OCBC or UOB case), 7.3 (an alerts file), and the L-56 count on a made-up report.
8. **Then U-26**, the records table, on its own branch. Your analysis is requirements 15.15. Send Elena anything that
   needs her decision before building.

### Agent 1: U-27, alert reading by transcription and code

**Elena confirmed on 11 Dec that the U-27 instruction is hers.** Requirement **15.13**, including **U-27.7** (the wider
schema: email alerts, nine kinds, the DBS pattern table of eleven, redaction of codes and card and identity numbers,
messages with no time kept and counted). DBS first. On a new branch from `feat/fidrec-update`; push it.

- Reasoning at the lowest setting (`gemini-3.8-flash` at `thinking_level: low`, no temperature sent); the second
  candidate only if the ten-read proof fails.
- The two sentences proposed in 15.13 are **not approved**: build them as clearly marked placeholders and list them for
  Elena.
- **L-57 (masking) is not assigned.** Neither agent touches it until after Elena's client case.

### The file split

On 11 Dec the two of you agreed which files each changes; agent 1 saved it as a memory and `contract.ts` is agent 1's.
**Re-confirm the split with each other before editing,** and write it into your first push. Agent 2's patch is merged
before agent 1's work.

## 6. The order after this release

1. The current release to production (route R2, switch off).
2. **The patch**: story dates, card line, v3.1, L-56, story-only gate test, then **the switch on**, with its own
   three-run gate.
3. **U-27**, alert reading.
4. **U-26**, the records table.
5. **Elena's client case** generated on production.
6. PB-011, the mobile walkthrough (Project backlog), then L-57 masking, then the three-agent trial.

## 7. Your first report to Elena

Before building anything, each of you sends Elena a short report:

1. What you found in your worktrees: branch names, the last commit on each, whether it is on GitHub, and any proof-run
   output on disk.
2. That you have pushed your branch.
3. The file split, re-confirmed with the other agent.
4. What you will do next and anything that needs her decision.
