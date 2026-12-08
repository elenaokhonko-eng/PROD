# Agent brief W2 — Guides function: twelve guides, release right after PR #121

**Owner / approver:** Elena. **Executor:** agent 2 (the Claude Code session that is not working on `feat/fidrec-update`).
**Branch:** `feat/guides`.
**Version:** 2026-12-08 v4. Written by Claude (chat session).
**Replaces:** v3 of 4 December, v2 of 1 December and the W2 brief of 25 November (`.mdx`), which must not be executed.
**Read with:** `CLAUDE.md`, `docs/guides/README.md`, `docs/guides/review-checklist.md`,
`docs/runbooks/web-release-and-cloudflare.md`, brief W1 §O.

## What changed on 8 December

- **Release order (Elena):** `feat/guides` goes to staging and production **right after PR #121** reaches production,
  before `feat/fidrec-update`. It no longer waits for the FIDReC update.
- **Guide 12**, `scammed-in-singapore-what-to-do-first`, stage "Just happened": the first hours after a scam.
- **Guide 1** retitled "Bank rejected your scam dispute? What to prepare before FIDReC" (same address), with a checklist,
  a timeline template, FIDReC's list of supporting documents and the fictional sample.
- **Structured data on every guide (Elena: everything released in Guides must be marked up for search engines and AI
  crawlers):** `FAQPage` from "Questions people ask", a fuller `Article`, an `ItemList` on `/guides`, and an anchor on
  every heading so a section can be linked and cited.

## State of the branch (8 December)

Done in the chat session; nothing is left for an agent to build:

- Twelve guides in `content/guides/`, all `status: published`; `lib/guides/published.mjs` regenerated.
- Code: `lib/guides/guides.ts` (heading anchors, links to headings, questions for `FAQPage`),
  `lib/seo/structured-data.ts`, `app/(marketing)/guides/page.tsx`, `app/(marketing)/guides/[slug]/page.tsx`.
- Earlier on the branch: the Resources dropdown, `abs.org.sg` and `elitigation.sg` as official sources, link-preview
  images for `/guides` and guide pages.
- Tests: 558 contract and release tests, 557 pass, 1 skipped. Type check and lint clean. `next build` was not run in
  the chat session (no network to Google Fonts); the release gates run it.

Little code changes: one content folder, two page files, two library files, one test file. No migration, no environment
variable, no change to payments, sign-in or case data.

## Steps for agent 2

1. **Wait for PR #121.** Start only once Elena has merged PR #121 into `main` and it is live on production.
   *Done when:* the `main` commit that is live on production is known and written in the pull request below.
2. **Bring `feat/guides` up to date.** Merge `origin/main` into `feat/guides` (do not rewrite the branch's history).
   Resolve any conflict without changing guide text. Run `node scripts/build-guide-index.mjs`, the contract and release
   tests, the type check, lint and `pnpm build`.
   *Done when:* all pass, and `pnpm build` reports 12 guide pages and writes a markdown copy for each.
3. **Pull request.** Open `feat/guides` → `main`, titled "Guides: twelve guides, structured data". Body: what changed
   (link `docs/guides/README.md`), the commit from step 1, the test counts. Do not merge it: Elena merges.
   *Done when:* the release gates are green on the pull request.
4. **Staging.** Deploy the pull request's head commit to staging web by the runbook. Then check on staging and report
   each result:
   - `/guides` lists 12 guides in five groups, with "Just happened" first.
   - The menu: at 1366 × 768 "Resources" opens a dropdown with "Help and hotlines" and "Guides"; Escape and a click
     outside close it; Tab reaches both links. At 375 × 812 the drawer shows both links indented under "Resources".
     Screenshots of both on the pull request.
   - `/guides/scammed-in-singapore-what-to-do-first` and `/guides/bank-rejected-scam-claim-singapore`: every link works;
     "The full list of records to ask for" in guide 12 lands on the "Ask the bank for its technical records" heading of
     guide 1; the checklist links in guide 1 land on their headings; the FIDReC list and `/sample/evaluation` open.
   - Structured data: in the page source of each of the 12 guide pages there are `Article`, `BreadcrumbList` and, for
     every guide except guide 11, `FAQPage` blocks; `/guides` has `ItemList`. Paste guides 1 and 12 into
     validator.schema.org and Google's Rich Results Test (code mode, since staging is not indexed): no errors.
   - AI crawler files: `/llms.txt` and `/llms-full.txt` list the 12 guides with their markdown copies;
     `/guides-scammed-in-singapore-what-to-do-first.md` returns the guide as markdown (copies are named
     `guides-<slug>.md`, `lib/seo/public-routes.mjs`); `/sitemap.xml` has 13 guide addresses (the index and 12 guides); `robots.txt` lets them be
     crawled on production (staging stays noindex).
   *Done when:* every check is reported to Elena, with any failure fixed on the branch and re-checked.
5. **Elena's read.** Ask Elena to read guide 12 in full and the new parts of guide 1 on staging. Change guide text only
   on her instruction.
   *Done when:* Elena says the text is approved.
6. **Production.** After Elena merges, deploy the merge commit to production by the runbook, then repeat the
   structured-data and crawler-file checks of step 4 on `guidebuoyai.sg`, run the Rich Results Test on the live
   addresses of guides 1 and 12, and in Search Console submit `/sitemap.xml` and ask for indexing of `/guides` and each
   guide address, guides 12 and 1 first. Send the IndexNow ping if the release tooling has one.
   *Done when:* the results are reported to Elena.
7. **Then `feat/fidrec-update`.** Tell the agent on `feat/fidrec-update` that `main` now holds the guides, so it merges
   `main` before its own release. One test file (`tests/contracts/about-previews-indexnow.test.ts`) was auto-merged
   cleanly in an earlier trial.

## Proposals — build only what Elena approves

| Proposal | Why |
|---|---|
| Guide pages use the guide's `title` as the search title, without ` · GuideBuoy` | Most titles are 51 to 64 characters; the suffix takes them past what search results show |
| A "Related guides" block listing the other guides at the same stage | Keeps the reader moving along the route |
| Images in the guide reader, starting with the "Stolen digital token" banner | The reader handles text only today |
| Link guide 12 from the Resources page ("What to do next, step by step") | Puts the answer beside the hotlines people already reach |
| When `/tools/fidrec-deadline` and `/tools/is-my-scam-covered` exist, link each from guides 3 and 9 | Elena supplies the wording |
