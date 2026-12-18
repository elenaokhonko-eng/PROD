# FIDReC update: fixes to decide, 11 December 2026

For Elena. Two defects found in staging step 7 (10 Dec), with options, sizes, timing and any new wording. Nothing is
built. Every case named here is made up; no real case data.

## The release question first

Production's plan turns the switch on in step 8 (`FIDREC_UPDATE_SECTIONS_ENABLED=true`). That is when defect 1 reaches
customers. So there are three routes, whatever fixes you choose:

| Route | What happens | New release commit before production? |
|---|---|---|
| **R1. Fix first** | The fixes go into a new release commit; staging repeats 6.2, 6.5, 6.6, 7 and then 9 and 10 as planned; the production plan's commit values change. Migrations and loaded documents do not change. | Yes |
| **R2. Release, switch stays off** | Production gets `31340f7d` (steps 0 to 7), but step 8 waits for the patch. With the switch off, cases are read by the old prompt, story payments keep their dates, and no update section prints. | No |
| **R3. Release, switch on, known defects** | As planned; the fixes come in the patch. Customers whose payment dates come only from their story get the weak pack described below until then. | No |

Recommendation: **R2**. It keeps the release, needs no new commit, and no customer sees defect 1. The cost is that the
update's new sections wait for the patch.

## 1. Story-only payments lose their dates when the switch is on

**What happens.** With the switch on, the story and typed answers are read with the new prompt (`fact-extract-v4`).
It returned the four payments with no dates, in all four readings, where the old prompt (`v3`, switch off, what
production runs today) dated them 2 Oct 2026 from the same story. Statement rows keep their dates, but count only when
the person ticks them (Elena, 30 Nov). With no payment date, the pack cannot pick the version of a rule in force:
every standard prints "The text of paragraph … is not available in this pack", and the customer-fault section, with
the bank's own terms, does not print. Staging 7.1: 24 flags.

**Who it affects.** A customer who uploads no statement, or does not tick its rows, and whose story gives the dates.

**Fix A: use the discovery date.** When no payment date is known, the rules are read as they stood on the confirmed
date the customer discovered the scam. Every section prints.
- Size: about 1 to 1.5 days. The pack derives its date from payment dates in 27 places in 6 files; each is reviewed,
  because some also compare payment times with alerts and must not use the discovery date. One shared helper, a
  failing test per section first, one commit.
- Risk: if a rule changed between the payments and the discovery, the pack quotes the wrong version. Rare.
- New wording, printed once (FIDReC pack): "The payment dates are not confirmed by a statement. The rules below are read
  as they stood on [date], the date the Complainant discovered the scam." Bank pack: "… the date I discovered the
  scam."

**Fix B: say plainly that the dates are not confirmed; no section dropped.**
- Size: about 1 day. About five code paths (clause lookup, statement lookup, the customer-fault skip, the MAS notice
  and industry practice checks), a new flag code `payment_date_not_confirmed` in place of "not held" with an empty
  date, the rendering, tests first, one commit.
- Trade-off: never guesses, but these customers get no quoted standards.
- New wording:
  - once, at the start: "The payment dates are not confirmed by a statement. Where a rule changed over time, this pack
    cannot show which version applied to these payments."
  - in place of each clause: "The payment dates are not confirmed by a statement, so the version of [document] that
    applied cannot be chosen."
  - the customer-fault section, heading kept: "The payment dates are not confirmed by a statement, so [bank]'s terms
    in force at the time cannot be quoted. A statement showing the payments would let them be quoted."

**Also, with either fix.**
- The cause: the v4 prompt's change of behaviour on story dates is not understood yet. Finding why (half a day,
  reading the prompt and its tests) may give a third fix, a prompt line, that keeps the dates.
- The gate did not catch this: its signed-in tests never tick statement rows and never read the update's sections or
  flags. A gate test on a story-only case that checks the flags is about half a day.

**Timing.** R1 or R2 if no customer should get these packs; R3 accepts it until the patch.

## 2. Card payments are dated by the statement's posting date

**What happens.** A card statement with "Post date" and "Trans date" columns (made-up card statement: posted 3 Oct,
charged 2 Oct) is read with the posting date. Neither prompt, old or new, says which column to use. Because the
payments then look later than the day the customer found out and told the bank, the customer gets two extra questions
before confirming: "Your payments are dated 2 Oct 2026 to 3 Oct 2026. You told us you found out on 2 Oct 2026. Please
confirm the dates." and the same against the date they told their bank. These questions are your 29 Nov wording
(12.19, 12.24) and are already live on production; so is the old prompt. **This happens on production today, with or
without this release.**

**Fix: one line in the extraction prompt** saying a payment's date is the date it was made, and on a card statement
with both dates, the transaction date, not the posting date.
- Size: about half a day: the line, a new prompt version, a failing test first on a made-up card statement with both
  columns, one commit. Applied to the new prompt only, or to the old one as well if production's switch-off reading
  should change too (your choice).
- New wording for customers: none. The questions stay as they are and simply stop appearing when the dates agree.
- Not recommended: letting the date check ignore a gap of a day or two. It would change your 29 Nov rule.

**Timing.** Can wait for the patch: it is not new with this release, and for the made-up case 3 Oct falls in the same
verified versions as 2 Oct. The rerun of 7.1 (7.1b, answering "These dates are correct.") shows whether anything in the
pack reads differently.

## What I need from you

1. The route: R1, R2 or R3.
2. For defect 1: Fix A or Fix B, and its wording; and whether to look into the prompt's cause first.
3. For defect 2: the prompt line, for the new prompt only or both.
4. Whether to add the gate test for a story-only case.
