// The sentences a customer reads when something cannot be stated plainly ("a pack is never reduced", Elena,
// 27 Nov 2026). One list, so each situation always uses the same words. Every sentence here has her approval;
// a new one needs it before it is merged.

export const APPROVED = {
  // A file with payment lines that is not treated as a statement is named, never passed over (Elena, 30 Nov 2026).
  paymentLinesNotTaken: (name: string) =>
    `${name} has lines that look like payments. We did not read them as payments because it does not look like a bank or card statement. If it is one, please upload the statement as downloaded from your bank.`,
  // The free evaluation, for a total no document shows (Elena, 30 Nov 2026).
  lossWithoutDocument: (amount: string) => `You told us your total loss was ${amount}. No document you uploaded shows this total.`,
  // Empty sections (items 14, 18).
  noDatedEvents: "No dated events are confirmed.",
  noPayments: "No individual payments are confirmed.",
  noTotal: "The total amount lost is not confirmed.",
  noDocuments: "No documents are listed for these facts.",
  // The FIDReC pack (items 16, 17, 20, 21).
  noClauseMatched: "No rule clause was matched to the payments in this case.",
  noInstitutionPoint: "No point for the institution could be drawn from the confirmed facts and documents.",
  // Approved 8 Dec 2026 (requirement 4.8): "Points for the Complainant" with no point.
  noClaimantPoint: "No point for the Complainant could be set out from the documents.",
  noDutySetOut: "No duty could be set out from the matched rule clauses and the documents.",
  noFinalReply: "No final reply from the institution had been received when the facts were confirmed.",
  // The free evaluation (items 9, 11).
  evaluationCap: "We’ve reached today’s limit for free evaluations. Your answers are saved. Please come back tomorrow.",
  readingTimedOut: "Reading your documents took too long and did not finish. Please try again now.",
  bothTold: "You have told your bank and the police.",
  // Payments (requirements 9.3, 9.4; approved 27 and 28 Nov 2026).
  // Approved 29 Nov 2026: a case has had as many reading calls as it may.
  callCeiling: "We couldn't finish checking this case. Your story and documents are saved. Please email info@guidebuoyai.sg and we'll help you with it.",
  // Approved 29 Nov 2026: the count comes from the story or answers, not from documents.
  tooManyPaymentsStated: "This case has more than 180 payments. Please email info@guidebuoyai.sg so we can help you with it.",
  // Approved 29 Nov 2026.
  // Elena, 30 Nov 2026.
  noPaymentTicked: "You have not ticked any payment. Tick the payments that are part of this dispute, or choose 'I'm not sure'.",
  otherCurrency: "We couldn't compare the amount you lost with your payments because some are in another currency.",
  tooManyPayments: "Your documents show more than 180 payment lines. Please upload statements for the period of the scam only, or email info@guidebuoyai.sg.",
  notShownMark: "Not shown in a document",
  // Uploads (item 19).
  unreadableFile: "We couldn’t read this file, so it is not part of your case. Please upload it again, or upload a different document.",
  // L-27, approved 7 Dec 2026: the AI service will not answer for now (its spending limit or quota is reached).
  serviceUnavailableFacts: {
    title: "We can’t check your facts right now.",
    text: "The service we use to read them is temporarily unavailable. Everything you’ve entered and uploaded is saved. Please try again later.",
  },
  serviceUnavailablePack: {
    title: "We can’t prepare your pack right now.",
    text: "The service we use is temporarily unavailable. Your payment is recorded and nothing you’ve entered is lost. Please try again later, or email info@guidebuoyai.sg and we’ll put it right.",
  },
} as const;

// Item 6: a fact the person confirmed that a document shows differently.
export const contradictionSentence = (voice: "you" | "complainant", confirmed: string, document: string, other: string) =>
  `${voice === "you" ? "You confirmed" : "The Complainant states"} ${confirmed}. ${document} shows ${other}.`;

// Item 7.
export const noDocumentSentence = (fact: string, value: string) => `${fact}: ${value}. No document yet.`;

// Item 15.
export const bankReplySentence = (final: boolean, date: string | null) =>
  `You ${final ? "gave your final reply" : "replied"}${date ? ` on ${date}` : ""}.`;

// 9.4: how the documents' payments compare with the confirmed ones, in numbers. The plural forms ("statements … show",
// "1 payment that is") are variations of the approved sentences.
const many = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export const shownSomeSentence = (voice: "you" | "complainant", confirmed: number, documents: string, plural: boolean, matched: number) =>
  `${voice === "you" ? "You confirmed" : "The Complainant states"} ${many(confirmed, "payment")}. ${documents} ${plural ? "show" : "shows"} ${matched} of them.`;

// A pack names each such payment (12.17 O-3, approved 29 Nov 2026). The count above is kept for the free evaluation and
// for a payment with no date.
export const unlistedPaymentSentence = (document: string, amount: string, date: string) =>
  `${document} shows a payment of ${amount} on ${date} that is not among the payments the Complainant disputes.`;

export const notConfirmedSentence = (voice: "you" | "complainant", documents: string, plural: boolean, count: number) =>
  `${documents} ${plural ? "show" : "shows"} ${many(count, "payment")} that ${count === 1 ? "is" : "are"} not in ${voice === "you" ? "your" : "the"} confirmed facts.`;
