# Release U-27 with W-1 to W-4: what the staging walkthrough adds

Prepared 13 Dec 2026 by agent 2, at agent 1's request. The release is `feat/u27-alert-transcription` (`2f203ab1`)
with `fix/walkthrough-w1-w4` (`410c4464`) merged into `release/u27-w14-<date>` by agent 1, after the production run
of `31340f7d`. Nothing here is applied; every step needs Elena's go. Made-up data and the CI test accounts only.

## What W-1 to W-4 change (requirements 15.16; wording approved by Elena, 13 Dec)

| Item | Change |
|---|---|
| W-1 | "Back to your answers" on the upload screen opens the saved answers; saving returns without reading the story again. A signed-in person who lands on sign-in or sign-up (the browser's back button) is taken to the last case screen, or My cases; a new case's waiting story still goes through onboarding. |
| W-2 | "Check or change your facts" on both pack pages, with "Your pack was made from the facts you confirmed on [date]. Changing your facts now does not change this pack." |
| W-3 | The free evaluation downloads as Word too; its buttons are "Download PDF" and "Download Word". |
| W-4 | With the FIDReC pack made, the Bank dispute pack shows on that page as "Your Bank dispute pack" with its two downloads only, with no "Generated" line. |

## Not yet proved off this machine

- **The production build.** `tsc` and the contracts pass (1665 pass, 0 fail, 9 skipped at `410c4464`), but they do not
  run `next build`. The two auth pages now wrap the Clerk form in `Suspense` (the guard reads the address), so the
  gate's build is the first real build. A local build could not run here: Tailwind's native binding does not load on
  this machine's Node, before any of the release's code is compiled.
- **Signed-out visitors and sign-up.** Unchanged by design; `preservation.spec.ts` (KI-1, the story handed over exactly
  once) runs through this path and must pass in the gate.

## Added to the staging walkthrough for this release

Each on staging, switch as the release's gate sets it, with a CI test account:

1. **Back button, new case.** Signed out, type a made-up story on the home page, create the account, reach
   "Upload supporting evidence". Press the browser's back button: the case screen stays (or the home page on a second
   press); sign-in and sign-up are never shown, and My cases is not reached. No second case is created.
2. **Back button, returning person.** Signed in, open a case's upload screen from My cases, open `/sign-in` and then
   `/sign-up` in the same tab: each goes straight back to that upload screen.
3. **New case while signed in.** Signed in in one tab, start a new case from the home page in another: the story goes
   through onboarding and opens the new case (the story is kept).
4. **Sign-up count.** A new account still passes through `/signed-up` (the conversion step) before its case.
5. **"Back to your answers".** On the upload screen, the button opens the answers already given, filled in; change
   one and save: the upload screen returns, with the change kept. The browser's back button also closes the answers.
6. **W-2.** On each pack page, "Check or change your facts" opens the facts for that pack, and the line shows the date
   the facts were confirmed.
7. **W-3.** The free evaluation's "Download Word" gives a Word file with the same sections as its PDF.
8. **W-4.** On a case with both packs, the FIDReC pack page shows "Your Bank dispute pack" with two working downloads
   and no "Generated" line; no new bank pack is made (one pack per case).

## Carried by the U-27 branch (agent 1, for Elena when the gate is planned)

Even with the switch off, every case is read again once (fact reading v3 to v3.1, with fix (a)), and the upload
check's model settings change (L-55).
