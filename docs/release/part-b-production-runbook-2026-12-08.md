# Part B (#121) on production: runbook

Prepared 8 Dec 2026 from requirements 12.64 and section 2 while gate attempt 3 on `a6697a4` runs. Updated the same day with Elena's additions. Nothing here has been applied. **Every step needs Elena's go in her own words, and each migration needs its own go.** Settings appear by name only; keys and sign-ins are never shown or copied.

**Where production stands:** web and worker on `59f5420`. The newest migration is `20261121120000_fidrec_pack` (Elena's read, 8 Dec). Paid packs show "Coming shortly". Production has never sold anything: paid stages have always been off there.
**What it moves to:** #121 merged into main. The merge gives exactly the files of `a6697a4`: main (`0994bc5`) is an ancestor of `a6697a4`, and a test merge has the same tree, `7a8cc74`.
**Production database access:** only through the session pooler (the direct host is IPv6 only). Supabase project `ottnvtqltxinxasedbjp`.
**Undo files:** `C:\guidebuoy-backups\release-<date>\`, outside the repository. Counts and fingerprints stay there too; only counts go into the requirements.

**Before step 1:** three counted gate runs on `a6697a4` (12.65, 12.72). **Step 1 runs only on Elena's go for it, given after attempt 3 counts.**
**Steps 3 to 7 are done back to back in one sitting** (Elena, 8 Dec): the three migrations, the functions, and web and worker. Production must not stay between them longer than the sitting.

| # | Action | Elena approves | How it is checked | How to undo |
|---|---|---|---|---|
| 1 | **Record production before changing it (read only).** (a) Fingerprints of what the release touches: the migration list; whether `case_documents.complainant_item` and `cases.pack_first_at` exist; whether `open_pack_case_v1` and `fill_pack_case_v1` exist; the definition and hash of `get_case_product_readiness_v1`; the version and updated time of the eight Edge functions, with a downloaded copy of each (`supabase functions download`). Write the undo SQL for steps 3 to 5 from these definitions. (b) **The count from section 2, item 10, counts only:** ready documents whose stored text is far shorter than their page count suggests, and the number of cases they belong to. Production at `59f5420` stores no page count, so the page count is read from the stored file itself (the 9.1 fault: under 2% of the text kept from 5 pages up). The files stay on production; only the two counts leave it. | Her go for step 1, after attempt 3 counts. Read only. Step 1(b) is approved as part of step 1 (Elena, 8 Dec). | The newest migration is `20261121120000_fidrec_pack`; none of the new column or functions exist. If anything differs, stop and report. The two counts are reported to Elena. | Nothing to undo. |
| 2 | **Merge #121 into main** (pull request, merge commit). | The merge. | `git rev-parse origin/main^{tree}` is `7a8cc74`, the tree of `a6697a4`; required checks green. | Production does not change: Render deploys only on request. To take it back out of main, a revert pull request. |
| 2a | **Elena confirms production's latest backup and its time** (Supabase dashboard, project `ottnvtqltxinxasedbjp`, database backups). | This is her check. | She records the backup's time. Steps 3 to 7 start only after it. | Not applicable. The backup is the last resort for steps 3 to 5. |
| 3 | **Migration 1: `20261124120000_document_complainant_item`.** Apply that file alone in one transaction through the session pooler (`psql -v ON_ERROR_STOP=1 --single-transaction -f`), then record its version in `supabase_migrations.schema_migrations`. | This migration. | The column `case_documents.complainant_item` exists and is empty; the newest migration is `20261124120000`. The live site still answers (it does not read the column). | Drop the column, after anything that reads it is back on `59f5420` (steps 7 and 6 undone first). Values written since are lost. |
| 4 | **Migration 2: `20261127120000_pack_first_cases`.** As step 3. | This migration. | `cases.pack_first_at` exists; `open_pack_case_v1` and `fill_pack_case_v1` exist; the hash of `get_case_product_readiness_v1` has changed; the newest migration is `20261127120000`. | From the undo file of step 1: restore the old `get_case_product_readiness_v1`, drop the two functions, drop the column. Cases opened for a pack after the release lose that mark. |
| 5 | **Migration 3: `20261128120000_fidrec_sold_upfront`.** As step 3. | This migration. | The hash of `get_case_product_readiness_v1` has changed again; the newest migration is `20261128120000`. | Restore the definition from `20261127120000_pack_first_cases` (the migration is forward only). |
| 6 | **Seven Edge functions**, deployed from a clean checkout of the merge commit: `bright-function`, `evidence_processed_v2`, `run_bank_pack_v1`, `run_case_extract_v4`, `run_fidrec_pack_v1`, `run_case_decision_v1`, `run_report_selfserve_v1`. `backfill_embeddings_v1`, `ai_model_health_v1` and `url_catalogue` stay unchanged. **Each function keeps its present `verify_jwt` setting** (step 1: the same on production and staging). `supabase/config.toml` sets none, and the CLI deploys with `verify_jwt` on unless told otherwise. So:
- `run_bank_pack_v1` and `run_fidrec_pack_v1` deploy as they are (`verify_jwt` on).
- The other five deploy with `--no-verify-jwt`: `bright-function`, `evidence_processed_v2`, `run_case_extract_v4`, `run_case_decision_v1`, `run_report_selfserve_v1`.

The command for each is `supabase functions deploy <name> --project-ref ottnvtqltxinxasedbjp`, plus `--no-verify-jwt` for those five. | The deploy. | Each of the seven shows a new version and an updated time, with the same `verify_jwt` as before; the other three are unchanged. Edge function log: no start-up error. | Deploy the copies downloaded in step 1 (the same files as `59f5420`). If any could not be downloaded, deploy it from `59f5420`; **not known** whether that matches what ran before. |
| 7 | **Web and worker on the merge commit** (Render: one deploy each, `guidebuoy-prod-web` and `guidebuoy-prod-worker`, by commit). | The deploy. | Both live on the merge commit. `/api/health/live` answers 200 on `guidebuoyai.sg`. One minute after live: the home page and `/pricing` load, still "Coming shortly" (the switches are still off), and the crawl files are fresh (Cloudflare: purge if stale). Web log: no error at start. | Deploy `59f5420` to both. Paid packs stay off, so nothing can be sold in between. |
| 8 | **Stripe and settings, on `guidebuoy-prod-web`**, set and checked by Elena with the checklist below (the Render API key cannot read service settings). The switches come last. Each settings change redeploys the web service. | Each value, and each tick of the checklist. | After the last redeploy, `/pricing` and the home page offer both packs. If the old state still shows, purge Cloudflare. Then step 9 confirms the whole chain. | `PAID_STAGES_ENABLED` off returns both packs to "Coming shortly". `BANK_PACK_ENABLED` off removes the bank pack only. |
| 9 | **One purchase of each pack on production**, with Elena's own account and the made-up document set, live card and live Stripe: the S$18 bank pack first, then the S$188 FIDReC pack. | Each purchase, and whether to refund it. | Stripe shows the payment at the right amount; the payment-confirmation endpoint shows a delivered event; the pack is made; for the FIDReC pack, the duties section is not empty (`C:\guidebuoy-backups\ops\pack-sales.cjs`). | Refund in Stripe. The made-up case stays on her account unless she asks for it to be removed (a data change, her go). |
| 10 | **After release.** Run IndexNow; purge the Cloudflare cache; watch each sale with Stripe's email and the sales script; Elena looks at each FIDReC pack sold (12.64 item 5). | Running IndexNow. | IndexNow accepts the list; the pages show the new state when fetched. | Not applicable. |
| 11 | **Earlier cases whose stored text was cut short are read again from their stored files** (section 2, item 12), only if step 1(b) finds any. Done in a later sitting, not with steps 3 to 7. No tool for it exists at `a6697a4`: it has to be written first, with a failing test first and its own go. Reading a document again changes the case's facts: the fact check runs again, answers the person gave may reopen, and each document costs an AI call. | Whether to do it, after seeing the counts (step 11 waits for them; Elena, 8 Dec); then each batch. | Each document read again has text near its page count; the case's fact check completes. | The previous text stays as the earlier content version; the document points back to it. |

**Step 8 checklist (Elena ticks each; no key or secret is written here or sent to anyone).**

*Stripe, live mode*
- [ ] A one-time price of exactly S$18.00, currency SGD, active. It has no other currency options, is not recurring, and does not let the customer choose the amount.
- [ ] The same for S$188.00.
- [ ] The payment-confirmation endpoint `https://guidebuoyai.sg/api/payments/webhook` exists and is enabled.
- [ ] It is subscribed to exactly the five events the code handles: `checkout.session.completed`, `checkout.session.expired`, `payment_intent.succeeded`, `charge.refunded`, `charge.dispute.created`.
- [ ] The old `guidebuoyaisg.onrender.com` endpoint is disabled, so no event is handled twice.

*Render, `guidebuoy-prod-web`: Stripe*
- [ ] `STRIPE_SECRET_KEY`: the live secret key of the same Stripe account.
- [ ] `STRIPE_WEBHOOK_SECRET`: the signing secret of the live endpoint above.
- [ ] `STRIPE_PRICE_ID_SELF_SERVE_REPORT_SGD`: the live S$18 price's ID.
- [ ] `STRIPE_PRICE_ID_FIDREC_TIER2_PACK_SGD`: the live S$188 price's ID.
- [ ] Both price settings start with `price_`: not the amount, not a `prod_` product ID (8 Dec: `18` was set, and every checkout was refused). Saved with a deploy or restart, so the app reads them.

*Render, `guidebuoy-prod-web`: where checkout sends the customer back* (addresses, not secrets; from `resolveCheckoutRedirectOrigin` in `lib/payments/product-catalogue.ts`)
- [ ] `HARBOR_DEPLOYMENT_ENVIRONMENT` = `production`
- [ ] `CHECKOUT_REDIRECT_ORIGIN` = `https://guidebuoyai.sg`
- [ ] `NEXT_PUBLIC_APP_URL` = `https://guidebuoyai.sg`
- [ ] `HARBOR_PRODUCTION_APP_ORIGIN` = `https://guidebuoyai.sg`

The rules these must meet:
- Without `www`: the site's canonical address is `https://guidebuoyai.sg`.
- `https`, with no path, query or `#`. A trailing `/` is accepted; anything after it is not.
- The first three addresses must be the same origin.

Checkout refuses to start (the page's payment error) when any of these holds:
- `HARBOR_DEPLOYMENT_ENVIRONMENT` is not one of `development`, `preview`, `production`;
- either address is missing;
- `CHECKOUT_REDIRECT_ORIGIN` and `NEXT_PUBLIC_APP_URL` differ;
- in `production`, `CHECKOUT_REDIRECT_ORIGIN` differs from `HARBOR_PRODUCTION_APP_ORIGIN`.

`HARBOR_DEPLOYMENT_ENVIRONMENT` = `production` also turns on the Google tag and requires `LEGAL_EFFECTIVE_DATE_PRIVACY` and `LEGAL_EFFECTIVE_DATE_TERMS`, or the legal pages fail. Production has both today. If `HARBOR_DEPLOYMENT_ENVIRONMENT` was not already `production`, setting it switches those on too.

*Render, `guidebuoy-prod-web`: the switches, last*
- [ ] `PAID_STAGES_AVAILABLE_FROM` decided.
- [ ] `PAID_STAGES_ENABLED` and `BANK_PACK_ENABLED` on.

**What the checkout sets, and what fulfilment compares (from the code).**
- The checkout session is created with:
  - one line, the price from the setting, quantity 1;
  - `mode: payment` and card only;
  - `adaptive_pricing` switched off, so Stripe does not convert to the customer's currency.
- It does not pass `automatic_tax`, `allow_promotion_codes`, `discounts` or tax rates. Each of these is off on a Checkout session unless it is passed, so no tax is added and there is no field for a discount code.
- When a payment is fulfilled, the code compares **both**:
  - Stripe's `amount_total`, which must equal exactly 1800 or 18800 cents;
  - the currency, which must be `sgd`.

  It also checks that the stored purchase is S$18 or S$188 in SGD, for the same case, owner and checkout. Any mismatch: the money is taken and no pack is made.
- **What in Stripe's live settings could still make a correct-looking price give another total or currency:**
  - the price has other currency options, so Checkout can show the customer another currency even with adaptive pricing off;
  - the price lets the customer choose the amount;
  - the price is tiered;
  - the price is a different amount than its name suggests.

  These are all properties of the price itself, so the checklist above checks the price. A recurring price fails when checkout starts; it does not take money. I did not find an account-wide setting that adds tax or a discount to a session that does not ask for one. That is from the code and Stripe's per-session defaults; it has not been tested in live mode. Step 9 proves it.

**Stripe: what the code relies on (for step 8).**
- No Stripe price or product identifier is fixed in the code, and the code does not send an amount. Checkout uses the price named by a setting: `STRIPE_PRICE_ID_SELF_SERVE_REPORT_SGD` (bank pack) and `STRIPE_PRICE_ID_FIDREC_TIER2_PACK_SGD` (FIDReC pack). Test-mode price IDs do not exist in live mode, so production needs the **live** price IDs.
- The amounts S$18 and S$188 are fixed in the code (`lib/payments/product-catalogue.ts`). A paid checkout is fulfilled only if Stripe's total matches them, so a live price at any other amount takes the money but makes no pack.
- `STRIPE_PRICE_ID_HUMAN_CONSULT_30M_SGD` is read too, but that product is not on sale.

**Settings that differ between staging and production for this release (names only).**
- Stripe, live in production and test on staging: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID_SELF_SERVE_REPORT_SGD`, `STRIPE_PRICE_ID_FIDREC_TIER2_PACK_SGD`.
- Checkout return address: `HARBOR_DEPLOYMENT_ENVIRONMENT` (must be `production`), `CHECKOUT_REDIRECT_ORIGIN`, `NEXT_PUBLIC_APP_URL`, `HARBOR_PRODUCTION_APP_ORIGIN`. If any is missing or doesn't match, checkout refuses to start. Production has never used this path, so its values are **not known**.
- The switches: `PAID_STAGES_ENABLED`, `BANK_PACK_ENABLED`, `PAID_STAGES_AVAILABLE_FROM`.
- New since `59f5420`, optional: `FACT_CALL_CEILING_RAISED_CASE_IDS`. It is the only setting the code reads at `a6697a4` that it did not read at `59f5420`. The Edge functions read no new setting.

**Section 2 items not in the first version of this runbook.**
- **Item 10, documents whose stored text is far shorter than their page count:** still applies. Production at `59f5420` reads each document in one go, under the output cap of 9.1. `a6697a4` reads new documents in parts, but its fact check reads the text already stored, so earlier documents stay short. Added as step 1(b).
- **Item 10, cases whose two figures differ with no confirmation:** dropped. At `59f5420`, a case whose figures differ cannot be confirmed at all: the snapshot is refused (`total_differs_from_transactions`). So no confirmed snapshot on production holds an unconfirmed difference. At `a6697a4`, every snapshot is made by the new code, which asks for the tick (12.11). A pack is made only from a bank or FIDReC snapshot, and production has none, because paid stages were never on. Nobody can reach generation with an unconfirmed difference, so there is nothing to count. Cases held at the confirm step by a difference get the tick box after the release.
- **Item 12, earlier cases read again from their stored files:** the reason given in 12.12, so that the code reader has their rows, no longer applies. At `a6697a4`, a document with no stored rows is read by the AI from its text, as before. It still applies to the documents counted in step 1(b), whose text is cut short. Added as step 11, outside the release sitting.

**Why `backfill_embeddings_v1` is not deployed (Elena, 8 Dec).**
- It is an admin-only tool. Nothing in this release calls it: no web, worker, script or workflow code, and the release's only admin call goes to `ai_model_health_v1`.
- It would change only for `_shared/safe-error.ts`, the stricter log scrub. Its other shared file, `_shared/edge-auth.ts`, is unchanged, so the new web app's request signing still matches it.
- No other function depends on its copy.
- Staging's copy also runs the older scrub, so no gate run tested the new one in it.
- Production keeps v1 (11 Nov), the same files as `59f5420`. If someone runs it by hand, its errors are logged with the older scrub.

**Undo order, if the whole release has to come back:** step 8 (switches off), then 7 (web and worker to `59f5420`), then 6 (functions), then 5, 4 and 3 (migrations, in reverse), with the backup of step 2a as the last resort. Do the migrations last, because the newer web and functions read what they add.

**Not known until step 1:** which Edge function versions production runs, and what production's settings hold. The old web (`59f5420`) calls `get_case_product_readiness_v1` with the same name between steps 4 and 7. It has not been tested against the new definition, but paid packs are off during those steps, and they are done back to back.

**Order after the release (Elena, 8 Dec):** L-37 (public page wording, agent 2), then L-39 to L-43 (agent 1; L-43 is Elena's in Render), then the guides (brief W2). L-44 and L-45 follow.
