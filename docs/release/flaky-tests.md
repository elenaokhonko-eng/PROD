# Flaky test notes

A test that fails once and passes on a rerun is recorded here with its evidence. A rerun is never the fix, and no
test is weakened to make it pass.

## 2026-11-30: public UI, "text contrast on / in quiet mode" (chromium-390), one re-run approved by Elena

- **Run:** Harbor release gates 46366754214, attempt 1, commit `ad57e79` (pull request #127 into
  `feat/fidrec-update`). 527 passed, 8 skipped, 1 failed.
- **What failed:** `page.goto("http://127.0.0.1:3000/", { waitUntil: 'networkidle' })`:
  `net::ERR_NO_BUFFER_SPACE`. The page never loaded, so the contrast was not checked.
- **Re-run:** Elena approved one re-run of the failed job (30 Nov), for this reason only: the page never loaded, so the
  test did not run, and this was a merge into `feat/fidrec-update`, not a release gate. **The no-retry rule stays in
  full for every gate run.** Attempt 2 passed: 528 passed, 8 skipped.
- **Seen before:** the same error failed one test on 24 Nov (`main`, two workers) and one on 25 Nov
  (`release/part-b-fixes`, one worker). So one worker did not stop it.
- **What is ruled out:** other tests or browsers sharing the machine. The job runs on a GitHub-hosted `windows-latest`
  runner, a new virtual machine for each job. The three failures overlapped 9, 1 and 3 other browser jobs of this
  repository, while successful runs overlapped 5.2 on average and up to 20.
- **Cause: not yet found.** In each case a single page load failed early (test 46, 130 and 41 of 536) and every later
  test passed, which points to a moment on the runner rather than to something that builds up.
- **Next step, before the update's gate:** record the runner's open connections and free memory when a test fails.

## 2026-11-05: public UI, "resources page enforces unavailable + retry behavior when API is down" (chromium-768)

- **Run:** Harbor release gates 42011991737, attempt 1, commit `256b876`. It passed on the rerun (attempt 2) at
  every viewport in about 2 s, and on the three previous runs (1-7 s).
- **What failed:** `expect(heading 'Official resources are not currently available').toBeVisible()` timed out after
  30 s. The page was still showing the loading state.
- **Immediate cause, from the retained trace:** for about 90 s the local `next start` server on the Windows runner
  was slow to answer every request, static files included. Every JavaScript chunk the page needed took 13-37 s
  (`app/error-*.js` 37 s, `app/layout-*.js` 21 s), so the navigation took 20.5 s and the client code that renders
  the error state had not loaded when the 30 s wait ran out. The test logic is correct; the mocked 503 was
  fulfilled.
- **Coincident:** on the other worker, "/onboarding renders a non-crashing setup shell when unauthenticated" took
  1.5 min instead of its usual 0.4-3.8 s, during the same window. Everything was fast again from 10:41:46.
- **Underlying cause: not yet found.** A slowdown that also delays static files points to the server process
  itself being blocked or starved (CPU, disk or event loop) rather than to one slow request. The open lead is
  whatever the onboarding request does server-side under CI's placeholder Clerk keys.
- **Next step if it recurs:** read the trace for the coincident onboarding test and the web server log for that
  window. Until then this test stays as it is.

## 2026-11-05: database, fact-reconciliation.test.sql test 4 (my test, fixed)

- **Run:** Harbor release gates 42018054197, commit `f05243c`; it had passed on the three runs before.
- **Cause:** the test ordered two answer revisions by `created_at, id`. Inside one test transaction `now()` is
  constant, so both rows had the same `created_at` and the order fell to random UUIDs. In the product each answer
  is saved in its own request, so revision times differ.
- **Fix:** the assertion compares the two revisions as a set (exactly "No" and "Yes", so saving the same value
  added nothing). Same check, no dependence on row order. Passed 5 of 5 runs locally after the fix.

## 2026-11-05: signed-in, "layer1Evidence fixture renders its contract state" (chromium-768), under watch

- **Run:** Harbor release gates 42023839032, commit `c23acf0`; first occurrence.
- **What failed:** the page check found 15 browser errors, all "Failed to fetch", on the seeded evidence-step case.
  The state itself rendered. The other viewports passed in the same run.
- **Cause: not yet known.** The signed-in lane's artifacts are encrypted, so no trace was read. Watching the
  next runs; if it recurs, decrypt the trace and find which request failed.

## 2026-11-05: signed-in, "layer2Ready fixture renders its contract state" (chromium-768), under watch

- **Run:** Harbor release gates 42034171587, commit `2e7c7c5`; first occurrence.
- **What failed:** `page.goto(..., { waitUntil: 'networkidle' })` timed out after 30 s on the seeded report-ready
  case. The other viewports passed in the same run.
- **Pattern to watch:** this is the second different state-fixture test to fail at 768 px in two runs (see
  layer1Evidence above). If either recurs, decrypt the signed-in trace before doing anything else; do not rerun
  as a fix.

## 2026-11-05: the two 768-px state-fixture failures above, root cause found and fixed

- **Root cause:** the state tests opened the dashboard with `waitUntil: 'networkidle'`. Since D7 the dashboard
  polls its case queries every 5 to 10 seconds, so "no requests for 500 ms" happens only by chance between polls.
  Which viewport lost the race varied with timing; CI runs one worker, so it was not browser concurrency. The
  "Failed to fetch" errors fit the same cause: a poll still in flight when the test moved on and closed the page.
  Locally the tests passed 65 of 65 at 768 px, where responses are faster.
- **Fix (D12):** the dashboard sets `data-harbor-ready="true"` on `<main>` once the queries that decide its state
  have settled, and the tests wait for that signal instead of network idle. No timeout was lengthened and nothing
  retries. Both tests have passed at every viewport in the four runs since (42053205624 to 42065053458).

## 2026-11-06: signed-in, fresh free path "confirm facts" step (chromium-1440), my test, fixed

- **Run:** 42065053458, commit `6977ff8`; it passed end to end on the run before (42059997693).
- **Cause:** the uploaded statement finished being read while the test was answering the confirm screen. By design
  (Q2) that re-runs the fact check, and the cards are replaced by "Checking your story…" until it ends; the test
  waited 30 s for a radio that was not on the page.
- **Fix:** before each answer and before confirming, the test waits until no document is still being read and
  the panel shows its "left to check" or "Everything is confirmed" summary, which is what a person waits for. The
  6-minute limit is from the slowest fact check measured on staging (310 s), not a guess.

## 2026-11-06: signed-in, "file exceeds the configured storage limit is rejected before persistence", under watch

- **Run:** 42065053458, commit `6977ff8`; first failure; it passed on every earlier run tonight.
- **What failed:** the 50 MB upload (52,429,269 bytes) did not get a response within the 30 s request timeout.
- **Likely cause, not yet proven:** the body is just under the route's multipart cap (51 MiB), so the server reads
  the whole upload before rejecting the file by size; the time is the upload from the GitHub runner to Render. The
  route and the test are unchanged tonight. Not retried and no timeout changed. If it recurs, the fix to consider
  is rejecting a declared file size above 50 MB before reading the body, not a longer timeout.

## 2026-11-07: signed-in, "layer1FreeDraft fixture renders its contract state" (chromium-768), under watch

- **Run:** 42370131271, commit `c1984ae`; first failure; it passed at 390 and 1440 in the same run and on every
  earlier run. The re-run of the failed job passed.
- **What failed:** the clean-console check. Next.js prefetched `/app` and `/app/settings`; the middleware answered
  with a redirect to the Clerk sign-in page, which the browser blocked (CORS). The page itself rendered correctly,
  and in real use Next falls back to a full navigation.
- **Likely cause, not yet proven:** the test's short-lived Clerk session cookie lapsed between refreshes just as the
  prefetch fired (compare D5/H1 in authenticated-lane-triage-2026-11-03.md). The signed-in screens are unchanged
  since the last two green runs. Nothing retried or relaxed. If it recurs, the fix to consider is turning off
  prefetch for signed-in links (`prefetch={false}`), not ignoring the console error.

## 2026-11-07: public, "resources page renders loading and ready/filter states when API responds" (chromium-1440)

- **Run:** 42370131271, commit `c1984ae`; failed on the first attempt and passed on the re-run, as before (teardown
  timeout). Still under watch.

## 2026-11-07: public, resources "loading and ready/filter states" and "/ renders without … client errors" (chromium-1440), cause found

- **Run:** 42382284016, commit `daa7d7e`; both in the chromium-1440 project; the public lane took 8.3 min (usual 3–5).
- **Evidence (trace):** the CI-local production server (`127.0.0.1:3000`) took 24–39 s per JavaScript chunk and 13 of 20
  chunks never completed, so the page never hydrated and never requested `/api/resources`; it stayed on the
  server-rendered "Loading official resources…". No console or page errors. The home-page failure in the same
  project was a context teardown timeout from the same stall.
- **Conclusion:** runner/server slowness, not application behaviour; the same test failed on earlier runs only on
  this project. Failed jobs re-run; no timeout raised and no assertion relaxed. If it recurs, the fix to consider is
  fewer parallel workers for the public lane against the single local server, not longer timeouts.

## 2026-11-07: signed-in, "a brand-new free account completes the free evaluation" (chromium-1440), under watch

- **Run:** 42384587539, commit `a2514d9`; the click on "Save answer" in the first "To check" card timed out.
- **Checked:** the same test passed 4 times in a row run locally against the same staging build (1.3–1.6 min each),
  so it is not a deterministic break from the confirm-card changes in `a2514d9`. The signed-in artifacts are
  encrypted and the key is not held locally, so the CI screenshot was not read.
- **Likely cause, not proven:** the cards were replaced ("Checking your story…") between finding the card and
  clicking, when a document finished being read mid-round; the helper waits for that only at the start of a round.
  If it recurs, the fix to consider is waiting for the panel to settle again right before each click.

## 2026-11-07: the "layer1 … renders its contract state" console errors recurred (run 42384587539)

- Second occurrence of the blocked sign-in redirect on a background prefetch of `/app` and `/app/settings`. Fixed as
  noted above: the signed-in header links no longer prefetch (`prefetch={false}`), with a contract test.

## 2026-11-09: public, "resources page renders loading and ready/filter states when API responds", recurred

- **Run:** 42618513091, commit `4c4c59d`; the page stayed on "Loading official resources…"; passed on the re-run of the
  failed job, with no change. Same pattern as 7 Nov (runner slowness, not the app). Third occurrence: worth trying fewer
  parallel public workers in week one.

## 2026-11-10: authenticated, "SMTP accepts a release-identified message", skipped on staging by decision

- **Not a flake.** Run 42652946823, commit `da893e7`: staging's Mailtrap sandbox reached its monthly email limit
  (535 "The email limit is reached"), so `/api/email/send` returned 500.
- **Decision (Elena, 10 Nov):** no paid or second Mailtrap inbox for staging. The test skips when
  `HARBOR_STAGING_SMTP_HANDSHAKE` is `off`, and real delivery is checked on prod-check before cutover
  (`docs/release/cutover-checklist.md`). This is a reduction in CI cover, not a fix. The app's own staging emails still
  go to the capture sink and stay tested (`report-problem.spec.ts`).
- **Second copy (Elena, 10 Nov):** run 42826444159, commit `2d55137`: "delivers an authenticated SMTP sink message"
  in the five-service handshakes (`harbor-preview-handshakes.spec.ts`) sends through the same route and failed the
  same way. It skips on the same switch.

## A test that assumed which part of a document reaches the model first (1 Dec 2026)

- **Test:** `tests/contracts/payment-alert-reading.test.ts`, "143 alerts are read as events, ...". Failed once in a local
  run of the whole contract suite.
- **Cause (reproduced):** the parts of a document are read at the same time, and each prompt is hashed before it is
  sent, so the order they reach the model is not fixed. The test took the first arrival to be part 1. With part 1
  delayed, the old test fails every time. The product does not rest on the order.
- **Fix:** the test finds part 1 by its own line. No retry was added.
