// U-26 wording, approved by Elena on 13 Dec 2026 (requirement 15.15 §6, Q6 and Q10). Screen lines speak to the person;
// pack lines are in the pack's voice. Q10 sentence 1 approved 13 Dec, with the letter's date as a placeholder.
//
// Plain TypeScript for Deno and Node: relative imports with .ts extensions, no npm imports.

/** Q6: the screen question for the second round's date. */
export const FIDREC_FILED_QUESTION = "When did you file with FIDReC?";

/** Q10, sentence 2 (screen): an answer pre-filled from the institution's letter (Q1). */
export const PREFILLED_ANSWER_LINE = (letterDate: string, answer: string) =>
  `From your bank's letter of ${letterDate}: ${answer}. You can change this if it is not right.`;

/** Q10, sentence 3 (pack): a fact stated in a letter's prose, shown apart from the records (Q4). */
export const STATED_IN_LETTER_LINE = (part: string, letterDate: string, exhibit: string) =>
  `${part}: stated in the institution’s letter of ${letterDate} (${exhibit}), not in the records provided.`;

/** Q10, sentence 4 (screen): a reply dated after the FIDReC filing waits for the next pack. */
export const REPLY_AFTER_FILING_LINE = (filedOn: string) =>
  `This reply is dated after you filed with FIDReC on ${filedOn}. It will be used when you make the pack again.`;

/** Q10, sentence 5 (pack): the deciding sentence the refuse-only check withheld (records-refuse.ts). */
export const QUOTE_WITHHELD_LINE = (letterDate: string, exhibit: string) =>
  `The sentence in the institution’s letter of ${letterDate} (${exhibit}) that answers this request is not quoted, because it contains a card number, an identity number or a one-time code.`;

/** Q10, sentence 1 (pack): a letter or the records that failed their count check give nothing to the row. */
export const DOCUMENT_NOT_READ_LINE = (doc: { kind: "letter"; date: string } | { kind: "records" }, exhibit: string) =>
  doc.kind === "letter"
    ? `The institution’s letter of ${doc.date} (${exhibit}) could not be read in full, so it is not used for this row.`
    : `The records provided (${exhibit}) could not be read in full, so they are not used for this row.`;
