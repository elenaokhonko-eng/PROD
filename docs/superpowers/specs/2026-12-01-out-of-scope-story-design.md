# Story with no financial institution (1 Dec 2026)

**Do not merge until Elena says.** It goes live after the FIDReC update: not in the Part B promotion, nor the next.

## Why
GuideBuoy prepares disputes with a bank, card company, e-wallet or insurer. Nothing told a person whose story had
none of these, and every case was stored as "phishing" by default.

## Decided by Elena
- One question after the story and before sign-up. "Yes": as before. "No": a stop screen with a ScamShield link; no
  account, upload or AI call. No AI reads the story for it.
- A fixed word list may skip the question when the story clearly names an institution.
- Step 3 refuses "None", "N/A" and a blank as the institution's name.
- The stored type is not shown or emailed. No database change and no new case type.

## Approaches
1. A word-list warning that lets the person continue: not chosen.
2. A new "unclassified" case type: not chosen (needs a migration).
3. The question above: chosen.

## Waiting for her approval
- The word list (`NAMED_INSTITUTIONS` in `lib/journey/institution-question.ts`).
- The step 3 message: "Enter the name of the bank, card company, e-wallet or insurer."
- The link text "ScamShield website" (already used in the official help list).
- The older report's default label, now "Disputed transfer(s)".

## Not covered
- Signed-in "Add a new case", including a pack paid before the story: the question is not asked there.
- A recorded story is transcribed before the question is asked.
- Step 3 refuses placeholders only; any other text is accepted as a name.

## At release
`run_case_extract_v4` and `run_report_selfserve_v1` changed, so those two functions need deploying.

## Later item (not built)
**Type-of-scam gap.** A person who paid a seller by bank transfer has a bank involved, so answers "Yes" or names the
bank, and is not told that this kind of scam is outside what GuideBuoy supports. It needs a view on the type of scam.
