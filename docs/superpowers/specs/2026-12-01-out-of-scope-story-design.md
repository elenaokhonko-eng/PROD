# Story with no financial institution (1 Dec 2026)

**Do not merge until Elena says.** It goes live after the FIDReC update: not in the Part B promotion, nor the next.

## Why
GuideBuoy prepares disputes with a bank, card company, e-wallet or insurer. Nothing told a person whose story had
none of these, and every case was stored as "phishing" by default.

## Decided by Elena
- One question after the story: everyone telling a story from the home page, and signed-in people starting a new free
  case. Only those who paid before telling their story are not asked. No name matching.
- "Yes": as before. "No": a stop screen with the "ScamShield website" link; no account, upload or AI call.
- A recording is not sent for transcription until the answer is "Yes".
- Step 3 refuses "None", "N/A" and a blank: "Enter the name of the bank, card company, e-wallet or insurer."
- The stored type is not shown or emailed; the older report's label is "Disputed transfer(s)". No database change.

## Approaches
1. A word-list warning that lets the person continue: not chosen.
2. A new "unclassified" case type: not chosen (needs a migration).
3. The question, with a list of names that skips it: built, then removed at her request.
4. The question for everyone but pay-first: chosen.

## How "paid before the story" is known
`/api/story-question` looks for a case waiting for its story that has a paid purchase. Signed out, or any failed read:
the question is asked.

## Waiting for her approval
- The privacy line under the story box still says "Voice is sent for transcription when you stop recording." For
  anyone asked, it is now sent only after "Yes".

## Later items (not built)
- **Type-of-scam gap** (L-5): a person who paid a seller by bank transfer is not told this kind of scam is unsupported.
- **Step 3 as a choice** (L-6) from the institutions list, with "Other". Today any text but a placeholder passes.
- **At release** (L-7): run the signed-in tests, including the one changed here, and deploy
  `run_case_extract_v4` and `run_report_selfserve_v1`.
