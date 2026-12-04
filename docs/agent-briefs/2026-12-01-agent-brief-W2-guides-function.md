# Agent brief W2 — Guides function: first eleven guides

**Owner / approver:** Elena. **Executor:** Claude Code agent. **Branch:** `feat/guides`.
**Version:** 2026-12-04 v3. Written by Claude (chat session).
**Replaces:** v2 of 1 December and the W2 brief of 25 November (`.mdx`), which must not be executed.
**Read with:** `CLAUDE.md`, `docs/guides/README.md`, `docs/guides/review-checklist.md`, brief W1 §O.

## State of the branch (4 December)

Done in the chat session; nothing here is left for an agent to build:

- Eleven guides in `content/guides/`, all `status: published`, reviewed by Elena on 4 December 2026.
- `abs.org.sg` and `elitigation.sg` added to the official sources in `lib/guides/guides.ts` (Elena, 4 Dec).
- "Resources" becomes a dropdown (the Resources page and Guides) once a guide is published: `lib/navigation.ts`,
  `components/harbor/public-header.tsx`, new `components/harbor/nav-dropdown.tsx`.
- Link-preview images for `/guides` and for every guide page, rendered by `scripts/render-og-images.tsx`.
- Tests: every guide file parses; the committed index matches `content/guides/`; the eleven have no publish problem and
  link only to published guides; the two hosts; the dropdown; previews.
- Contract and release tests: 555 pass, 1 skipped. Type check and lint clean. `next build` was not run in the chat
  session (no network to Google Fonts); the release gates run it.

## Steps for the agent

1. **Merge order.** Merge `feat/fidrec-update` into `main` first. Then rebase `feat/guides` on `main`, or merge
   `main` into it, and run the gates.
   *Done when:* the pull request `feat/guides` → `main` shows no conflict and the release gates are green.
2. **Check the menu in a browser.** At 1366 × 768: "Resources" opens a dropdown with "Help and hotlines" and
   "Guides"; Escape and a click outside close it; Tab reaches both links. At 375 × 812: the drawer shows "Resources"
   with the two links indented under it.
   *Done when:* screenshots of both are attached to the pull request.
3. **Release.** Staging, then production, by `docs/runbooks/web-release-and-cloudflare.md`. After production:
   `/guides`, two guide pages, `/sitemap.xml` and `/llms.txt` list the eleven guides; Search Console inspection asked
   for each guide address.
   *Done when:* the checks are reported to Elena.

Guide text is Elena's. Change it only on her instruction.

## Proposals — build only what Elena approves

| Proposal | Why |
|---|---|
| Guide pages use the guide's `title` as the search title, without ` · GuideBuoy` | Ten of the titles are 51 to 61 characters; the suffix takes them past what search results show |
| `FAQPage` data from each guide's "Questions people ask" section | Those sub-headings are worded as searches |
| A "Related guides" block listing the other guides at the same stage | Keeps the reader moving along the route |
| Images in the guide reader, starting with the "Stolen digital token" banner | The reader handles text only today |
| When `/tools/fidrec-deadline` and `/tools/is-my-scam-covered` exist, link each from guides 3 and 9 | Elena supplies the wording |
