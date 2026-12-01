# Agent brief W2 — Guides function: first ten guides

**Owner / approver:** Elena. **Executor:** Claude Code agent. **Branch:** `feat/guides` (from `main` @ 0994bc5).
**Version:** 2026-12-01 v2. Written by Claude (chat session).
**Replaces:** the W2 brief of 25 November 2026 (`.mdx` files, tables, review comments inside the files). That brief was
written before the W1 §O scaffolding was read; do not execute it.
**Read with:** `CLAUDE.md`, `docs/guides/README.md`, `docs/guides/review-checklist.md`, brief W1 §O.

## State of the branch

- `content/guides/` holds ten guides, all `status: draft`. Each parses with `lib/guides/guides.ts`.
- `tests/contracts/guides.test.ts` and `tests/contracts/search-indexing.test.ts` pass unchanged (9 of 9).
- No application code has changed.

**Guide text is Elena's.** You load, check and report. You never write, shorten or reword a guide (W1 §O).

## Steps

Each step is its own commit. Stop for Elena where marked.

1. **Official hosts.** 🔒 Ask Elena to approve adding `abs.org.sg` and `elitigation.sg` to `OFFICIAL_HOSTS` in
   `lib/guides/guides.ts`. Guides 8 and 10 cite the ABS card code and a Small Claims Tribunals decision there.
   *Done when:* she has answered; if yes, `publishProblems` reports nothing but the reviewer fields for all ten, with a
   test for each host.
2. **Every guide file parses.** Add a contract test that runs `loadGuides()` over `content/guides/` and fails on any
   file the reader rejects. Today a draft with a table stops `next build`, and only the build shows it.
   *Done when:* the test passes on the ten and fails on a fixture with a table.
3. **Links between guides.** Add a contract test: in a published guide, every `/guides/<name>` link names a published
   guide, and every other `/…` link names a public route in `lib/seo/public-routes.mjs`.
   *Done when:* the test fails on a fixture that links to a draft, and passes on the ten once published together.
4. **Publishing mechanics.** When Elena publishes the first guides, update the "site ships with zero guides" test to
   assert that the committed `lib/guides/published.mjs` matches `content/guides/`, whatever the count.
   *Done when:* the test passes with ten published guides and with none.
5. **Report.** Post the gate results and the list from step 1.
   *Done when:* the report is posted. Leave every guide's `status` as you found it.

## Proposals — build only what Elena approves

| Proposal | Why |
|---|---|
| Guide pages use the guide's `title` as the search title, without ` · GuideBuoy` | The ten titles are 51 to 59 characters; the suffix takes them past what search results show |
| `FAQPage` data from each guide's "Questions people ask" section | Those sub-headings are worded as searches |
| A "Related guides" block listing the other published guides at the same stage | Keeps the reader moving along the route |
| Tables in the reader | Not needed for these ten (they use lists); only if a later guide needs one |
| When `/tools/fidrec-deadline` and `/tools/is-my-scam-covered` exist, add one sentence linking each from guides 3 and 9 | Both sentences were taken out because the tools are not built; Elena supplies the wording |

## Release

Pull request `feat/guides` → `main`; gates; Elena merges; staging then production by
`docs/runbooks/web-release-and-cloudflare.md`. After production: `/guides`, one guide page, `/sitemap.xml`,
`/llms.txt`, and the menu shows "Guides" after "Resources".
