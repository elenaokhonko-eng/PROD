# Guides — the final list, how a guide is written, and how it is shown

8 December 2026. Branch `feat/guides`. Released right after PR #121, before `feat/fidrec-update` (Elena, 8 Dec).

## Where things live

| Path | What it holds |
|---|---|
| `content/guides/` | One Markdown file per guide. **Guides only**: the site reads every `.md` file in this folder as a guide, so notes and checklists go elsewhere |
| `docs/guides/README.md` | This file |
| `docs/guides/review-checklist.md` | The 16 passages Elena checked, and what she decided (4 Dec) |
| `docs/agent-briefs/2026-12-01-agent-brief-W2-guides-function.md` | What the agent builds on this branch |
| `lib/guides/`, `app/(marketing)/guides/`, `scripts/build-guide-index.mjs`, `tests/contracts/guides.test.ts` | The Guides function, built under brief W1 §O and already on `main` |

## The thirteen guides

All thirteen are `status: published`. Guides 1 to 12 went live together (PR #157); guide 13 follows on its own branch,
`feat/guide-13-legal-action`. Guides 2 to 11 were reviewed by Elena Okhonko on 4 December 2026; guide 12 and the
8 December changes to guide 1 carry 8 December 2026; guide 13 carries 9 December 2026. Guide 11 is Elena's scam.sg
article of 4 December, adapted to the guide format, in her own voice.

| # | File in `content/guides/` | Title | Stage (index group) | Button when packs are on |
|---|---|---|---|---|
| 1 | `bank-rejected-scam-claim-singapore.md` | Bank rejected your scam dispute? What to prepare before FIDReC | final-reply | Prepare my FIDReC case |
| 2 | `how-to-file-fidrec-complaint-scam.md` | How to file a FIDReC complaint for a scam, step by step | final-reply | Prepare my FIDReC case |
| 3 | `fidrec-time-limits-final-reply.md` | FIDReC time limits: 4 weeks, 6 months and the final reply | final-reply | Prepare my FIDReC case |
| 4 | `fidrec-fees-claim-limit-awards.md` | FIDReC fees, the S$150,000 limit and what you can claim | general | Start my free evaluation |
| 5 | `fidrec-early-resolution-mediation.md` | FIDReC mediation and Early Resolution: what to expect | fidrec | Prepare my FIDReC case |
| 6 | `fidrec-adjudication-what-to-expect.md` | FIDReC adjudication: process, submissions and decision | fidrec | Prepare my FIDReC case |
| 7 | `fidrec-portal-status-meanings.md` | FIDReC portal status meanings, from Draft to Closed | fidrec | Prepare my FIDReC case |
| 8 | `after-fidrec-accept-reject-next-steps.md` | After FIDReC: accept, reject, small claims or court | fidrec | Prepare my FIDReC case |
| 9 | `shared-responsibility-framework-is-my-scam-covered.md` | Shared Responsibility Framework: is your scam covered? | reported | Prepare my bank complaint |
| 10 | `unauthorised-card-mobile-wallet-transactions-who-pays.md` | Unauthorised card or mobile wallet payment: who pays? | reported | Prepare my bank complaint |
| 11 | `learnings-from-real-cases-stolen-digital-token.md` | Learnings from real cases: stolen digital token, step by step | general | Start my free evaluation |
| 12 | `scammed-in-singapore-what-to-do-first.md` | Just been scammed in Singapore? What to do first, step by step | just-happened | Start my free evaluation |
| 13 | `legal-action-after-fidrec-cost-effective.md` | Legal action after FIDReC: how to keep the cost down | fidrec | Prepare my FIDReC case |

The file name is the address: `content/guides/<name>.md` is served at `/guides/<name>`.

## How a guide is written

A guide is a `.md` file with a header and a body.

**Header**

```
---
title: "…"            the page heading and the search title
description: "…"      the search description and the line on the index card
question: "…"         the reader's question, in their words
answer: "…"           two or three sentences; shown first on the page
stage: final-reply    just-happened | reported | final-reply | fidrec | general
reviewed_by:          empty until Elena reviews
reviewed_on:          YYYY-MM-DD, set at review
sources:
  - Label | https://…  one per line; official sites only
status: draft         draft | published
---
```

**Body.** The site's reader accepts these and nothing else:

- `## Heading` and `### Sub-heading`, each on its own with a blank line before and after
- paragraphs
- bullet lists (`- `) and numbered lists (`1. `)
- `**bold**` and links: `[text](https://…)`, `[text](/guides/<name>)`, `[text](/guides/<name>#<heading>)` or
  `[text](#<heading>)`, where `<heading>` is the heading in lower case with hyphens for spaces and punctuation
  ("Ask the bank for its technical records" → `ask-the-bank-for-its-technical-records`); the tests refuse a link to a
  heading that does not exist. `/resources` and `/sample/evaluation` are the only other site pages a guide may link to

Tables, italics, images, quotes and comments are not read. A line the reader cannot handle stops the build, **for a
draft as well as a published guide**, so every file in `content/guides/` has to stay inside this list. All thirteen
guides are run through the site's own reader by the contract tests.

**Writing rules the guides follow**

- The `answer` answers the question directly; the body does not repeat it.
- Sub-headings are the reader's steps. The last section is "Questions people ask", with each question as a `###`.
- Every rule is named by its source and paragraph in the text, and the source's link is in `sources`.
- Facts only: no promise of an outcome, no advice on what to choose, no finding against any institution.
- No competitor is named.

## How a guide is shown on the site

A published guide's page is built in this order:

1. The title, as the page heading
2. The `answer`, in larger type
3. The body
4. "Sources": each source as a link that opens in a new tab
5. "Last reviewed {date} by {name}", from `reviewed_on` and `reviewed_by`
6. One button, chosen by `stage`: the free evaluation while the packs are off; otherwise as in the table above
7. The "What GuideBuoy is" block

The page also carries its own search title (`{title} · GuideBuoy`), description and link preview. Every heading has an
anchor (`id`), so an assistant or a search result can link to one section.

**Marked up for search engines and AI assistants (Elena, 8 Dec: everything released in Guides must be).** Each guide
page carries three blocks of structured data, all built from what the page shows:

- `Article`: title, description, the short answer (`abstract`), address, language `en-SG`, free to read, published and
  reviewed date, GuideBuoy as author and publisher, the reviewer, and each official source as a `citation`
- `FAQPage`: each "Questions people ask" question with its answer, word for word (guide 11 has no such section)
- `BreadcrumbList`: Home → Guides → the guide

`/guides` carries `BreadcrumbList` and an `ItemList` of every guide. The contract tests fail if a guide with questions
loses its `FAQPage` data. Published guides appear on `/guides` grouped by stage, in `sitemap.xml`,
in `llms.txt` and as markdown copies. Once one guide is published, "Resources" in the menu becomes a dropdown
with two links: "Help and hotlines" (the Resources page) and "Guides". On phones the menu shows them open, indented
under "Resources". Every guide ends its body with "How GuideBuoy AI can help", before "Questions people ask".

## Publishing a guide (Elena)

1. Settle that guide's items in `docs/guides/review-checklist.md` and edit the file.
2. In the header set `reviewed_by`, `reviewed_on` (YYYY-MM-DD) and `status: published`.
3. Run `node scripts/build-guide-index.mjs` and commit the guide together with `lib/guides/published.mjs`.

The build refuses a published guide that has no reviewer, no review date, or a source that is not on an official
site (`.gov.sg`, `fidrec.com.sg`, `abs.org.sg`, `elitigation.sg` and the banks listed on Resources). A press
article can be linked in the text, but not listed under `sources`. Publish guides together, or in a batch whose `/guides/…` links all point inside the batch: a link to a draft
leads to a not-found page.

## From this branch to the live site

1. `feat/guides` holds the twelve published guides, the Resources dropdown, the two added source sites and the
   structured data.
2. Pull request `feat/guides` → `main`, merged **right after PR #121** reaches production, and before
   `feat/fidrec-update` (Elena, 8 Dec). The release gates run on the pull request.
3. Elena merges.
4. Deploy the merge commit to staging web, check, then production web, following
   `docs/runbooks/web-release-and-cloudflare.md`.
5. After production: check `/guides`, one guide page, `/sitemap.xml` and `/llms.txt`; in Search Console, inspect each
   guide's address and ask for indexing.

Files this branch changes outside `content/guides/` and `docs/`: `lib/guides/guides.ts` (two source sites, heading
anchors, links to headings, questions for `FAQPage`), `lib/seo/structured-data.ts` (`Article` fields, `FAQPage` and
`ItemList` for guides), the two guide pages under `app/(marketing)/guides/`,
`lib/guides/published.mjs`, `lib/navigation.ts`, `components/harbor/public-header.tsx`,
`components/harbor/nav-dropdown.tsx` (new), `scripts/render-og-images.tsx`, two preview images under
`app/(marketing)/guides/`, and two contract tests.
