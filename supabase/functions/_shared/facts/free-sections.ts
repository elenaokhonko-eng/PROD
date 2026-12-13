// Free-evaluation sections written by the server from the confirmed facts, never by the model (stage 1 demo
// review, findings C2 and C4).

import type { FactKey, ReportedEvent, Transaction } from "./keys.ts";
import { FACT_LABELS } from "./keys.ts";
import { givenWords, keepingGivenWords, PACK_FACT_LABELS, PACK_PROOF, theInstitution } from "./pack-voice.ts";
import { displayFactValue, documentedPayments, formatDate, formatMoney, packDeviceValue, paymentsByDocument } from "./display.ts";
import { matchTransactions } from "./reconcile.ts";
import type { FindingValue } from "./reconcile.ts";
import { documentedFacts, type FactLabel, type Resolution } from "./snapshot.ts";
import { type EvidenceItem, isEvidenceItem } from "../evidence-minimums.ts";
import { APPROVED, contradictionSentence, noDocumentSentence, notConfirmedSentence, shownSomeSentence, unlistedPaymentSentence } from "./approved-wording.ts";

export interface EvidenceFinding {
  factKey: FactKey;
  values: FindingValue[];
  resolution: Resolution | null;
}

type Facts = Partial<Record<FactKey, { value: unknown; label: FactLabel }>>;

// What would show each fact, in plain words (C2: "What's still missing", with examples).
const PROOF: Partial<Record<FactKey, string>> = {
  total_loss: "a bank or card statement showing the payments, the SMS or email alerts about them, or a police report stating the amount",
  transactions: "a bank or card statement, or the transaction alerts",
  account_types: "a statement from each account or card the money left",
  institution_names: "a statement or letter from each bank or payment provider",
  reported_to_bank: "the bank's acknowledgement by email or SMS, or a note of your call with its date and case reference",
  bank_case_reference: "the bank's acknowledgement showing the reference",
  written_complaint_sent: "a copy of the complaint you sent, with proof of when you sent it",
  bank_reply: "the bank's letter or email",
  reported_to_police: "the police report or its acknowledgement",
  police_report_number: "the police report or its acknowledgement showing the number",
  scam_type: "screenshots of the scam message, email, website or advert",
  phishing_channel: "a screenshot of the first message, or your call log",
  credentials_or_otp_shared: "screenshots of the fake website or app, or of the message you replied to",
  // Brief v5, 3d.
  access_events:
    "the institution's own record of logins, devices and alerts for the dates of the payments; you can ask the institution for it in writing",
  card_auth_events:
    "the institution's record of how each card payment was authenticated, including the device or token that approved it; you can ask the institution for it in writing",
  // EUPG Section 8 (decision 8): DRAFT wording for Elena.
  credit_bureau_reports: "a credit bureau report covering the months after the disputed payments",
};

// The value boxes the user's answer used, so their documents can be named.
function chosenValues(finding: EvidenceFinding): FindingValue[] {
  const r = finding.resolution;
  if (!r || r.kind === "agreed" || r.kind === "acknowledged") return finding.values.slice(0, 1);
  if (r.kind === "choice") return finding.values[r.index] ? [finding.values[r.index]] : [];
  if (r.kind === "choices") return r.indices.map((i) => finding.values[i]).filter(Boolean);
  return [];
}

// Documents are named by kind, never by file name: file names can carry other people's names and references, and the
// evaluation is shared and downloaded (walkthrough, 8 Nov).
export const DOCUMENT_LABELS: Record<string, string> = {
  police_report: "your police report (uploaded)",
  bank_statement: "your bank statement (uploaded)",
  card_statement: "your card statement (uploaded)",
  bank_correspondence: "a letter or email from your bank (uploaded)",
  scam_message: "the scam message (uploaded)",
  // Brief v5, 3a.
  bank_access_record: "the institution's record of logins, devices and alerts (uploaded)",
  card_authentication_record: "the institution's record of how card payments were authenticated (uploaded)",
  // Decision 8: approved by Elena, 24 Nov.
  credit_bureau_report: "your credit bureau report (uploaded)",
  // CR-1: wording W-11, approved by Elena, 30 Nov 2026.
  police_reply: "the police's reply on the investigation (uploaded)",
  // E-6.
  payment_alerts: "screenshots of payment alerts (uploaded)",
};

// Decision 8: a credit bureau report is optional. It is never required to buy or generate a pack and is not part of
// the evidence check; the checklist only suggests it in credit card cases. Wording approved by Elena, 24 Nov.
export const CREDIT_BUREAU_REPORT_SUGGESTION =
  "If your bank reported the disputed amount to a credit bureau, a copy of your credit bureau report can show it. This is optional.";

// A-18 (Elena, 1 Dec 2026): the same in a pack.
export const CREDIT_BUREAU_REPORT_SUGGESTION_PACK =
  "If the institution reported the disputed amount to a credit bureau, a copy of the Complainant's credit bureau report can show it. This is optional.";

// CR-1 (25 Nov 2026): the police's reply on the outcome of the investigation is optional. It is never required to buy or
// generate a pack and is not part of the evidence check; the FIDReC pack's evidence checklist lists it, as optional,
// when none was provided. Wording W-11 on screen; A-15 in a pack.
export const POLICE_REPLY_SUGGESTION =
  "The police's reply on the outcome of the investigation: if the police have replied to you by email or letter about the investigation, you can add a copy. This is optional.";
export const POLICE_REPLY_SUGGESTION_PACK =
  "The police's reply on the outcome of the investigation: if the police have replied to the Complainant by email or letter about the investigation, a copy can be added. This is optional.";

export function suggestsCreditBureauReport(accountTypes: readonly string[] | null | undefined): boolean {
  return Boolean(accountTypes?.includes("credit_card"));
}

// A document counted only because the person said what it is: every label says so, never what the pipeline read it as
// (PB-22, review condition of 25 Nov: nothing has verified what it is).
export const COMPLAINANT_ITEM_LABELS: Record<EvidenceItem, string> = {
  payment_proof: "a document identified by the complainant as proof of the disputed payments",
  police_report: "a document identified by the complainant as a police report",
  bank_reply_or_complaint: "a document identified by the complainant as the bank's written reply or the written complaint",
  scam_message: "a document identified by the complainant as the scam message",
};

function documentNames(values: FindingValue[]): string[] {
  const names = values.flatMap((v) => v.sources)
    .filter((s) => s.sourceType === "document")
    .map((s) => {
      const marked = s.sourceRef.complainantItem;
      if (s.sourceRef.typeFromMark === true && isEvidenceItem(marked)) return COMPLAINANT_ITEM_LABELS[marked];
      return DOCUMENT_LABELS[String(s.sourceRef.documentType)] ?? "an uploaded document";
    });
  return [...new Set(names)];
}

/** The documents behind the value the person confirmed for a fact: their ids and the kind each was read as. */
export function documentsShowing(key: FactKey, findings: readonly EvidenceFinding[]): Array<{ documentId: string | null; documentType: string }> {
  const finding = findings.find((f) => f.factKey === key);
  if (!finding) return [];
  return chosenValues(finding)
    .flatMap((v) => v.sources)
    .filter((s) => s.sourceType === "document")
    .map((s) => ({
      documentId: typeof s.sourceRef.documentId === "string" ? s.sourceRef.documentId : null,
      documentType: String(s.sourceRef.documentType ?? ""),
    }));
}

// "No" (not told, no complaint) or "no reply yet" needs no document.
function claimsSomething(key: FactKey, value: unknown): boolean {
  if (
    key === "reported_to_bank" || key === "reported_to_police" || key === "written_complaint_sent" ||
    key === "access_record_requested" || key === "card_dispute_requested"
  ) {
    return (value as ReportedEvent | null)?.value === "yes";
  }
  if (key === "bank_reply") return !["none", "not_final"].includes(String((value as { status?: string } | null)?.status));
  return true;
}

export const EVIDENCE_SHOWN_HEADING = "What you've shown us";
export const EVIDENCE_MISSING_HEADING = "What's still missing";

// Two lists: each confirmed fact a document shows (and which document), and each fact with no document, with
// examples of what would show it.
export function evidenceListsText(facts: Facts, findings: readonly EvidenceFinding[]): string {
  const { shown, missing } = evidenceLists(facts, findings);
  return [
    EVIDENCE_SHOWN_HEADING,
    ...(shown.length ? shown.map((s) => `- ${s}`) : ["- No document supports a confirmed fact yet."]),
    "",
    EVIDENCE_MISSING_HEADING,
    ...(missing.length ? missing.map((s) => `- ${s}`) : ["- Nothing for the facts you confirmed."]),
  ].join("\n");
}

// A document that shows another value than the one the person confirmed is described, not hidden (item 6).
function contradictions(
  finding: EvidenceFinding,
  key: FactKey,
  confirmed: string,
  voice: "you" | "complainant",
  evidenceId: (documentId: string) => string | null,
): string[] {
  if (!finding.resolution || finding.resolution.kind === "agreed" || finding.resolution.kind === "acknowledged") return [];
  const chosen = chosenValues(finding);
  const out: string[] = [];
  for (const other of finding.values.filter((v) => !chosen.includes(v))) {
    const text = displayFactValue(key, other.value);
    if (text === confirmed) continue;
    for (const source of other.sources.filter((s) => s.sourceType === "document")) {
      const name = documentNames([{ ...other, sources: [source] }])[0];
      const documentId = typeof source.sourceRef.documentId === "string" ? source.sourceRef.documentId : "";
      const id = evidenceId(documentId);
      out.push(contradictionSentence(voice, confirmed, `${name[0].toUpperCase()}${name.slice(1)}${id ? ` (${id})` : ""}`, text));
    }
  }
  return [...new Set(out)];
}

// Payments are compared in numbers, across every document together, so no two lines can disagree (9.4, 10.3).
const STATEMENT_KINDS: Record<string, string> = { bank_statement: "bank statement", card_statement: "card statement", police_report: "police report", bank_correspondence: "bank letter" };

function paymentDocuments(
  documents: ReadonlyArray<{ documentId: string; documentType: string }>,
  voice: "you" | "complainant",
  evidenceId: (documentId: string) => string | null,
): { named: string; plural: boolean } {
  const kinds = [...new Set(documents.map((d) => d.documentType))];
  const kind = (type: string) => STATEMENT_KINDS[type] ?? "document";
  const plural = documents.length > 1;
  const noun = kinds.length === 1 ? `${kind(kinds[0])}${plural ? "s" : ""}` : "documents";
  if (voice === "you") return { named: `Your ${noun} (uploaded)`, plural };
  const ids = documents.map((d) => evidenceId(d.documentId)).filter(Boolean);
  return { named: `The ${noun}${ids.length ? ` (${ids.join(", ")})` : ""}`, plural };
}

function paymentLines(
  confirmed: Transaction[] | null,
  findings: readonly EvidenceFinding[],
  voice: "you" | "complainant",
  evidenceId: (documentId: string) => string | null,
): { shown: string[]; missing: string[]; differs: string[] } {
  const list = confirmed ?? [];
  const label = (voice === "complainant" ? PACK_FACT_LABELS.transactions : null) ?? FACT_LABELS.transactions;
  if (!list.length) return { shown: [], missing: [], differs: [] };
  const value = displayFactValue("transactions", list);
  const byDocument = paymentsByDocument(findings);
  const together = documentedPayments(byDocument.map((d) => d.payments));
  const noDocument = `${label}: ${value}. No document yet; for example ${PROOF.transactions}.`;
  if (!together.length) return { shown: [], missing: [noDocument], differs: [] };
  const { named, plural } = paymentDocuments(byDocument, voice, evidenceId);
  const match = matchTransactions(list, together);
  const matched = match.pairs.length;
  // A pack gives each payment its date, amount and document, as a difference (12.17 O-3).
  const unnamed: Transaction[] = [];
  const each = voice !== "complainant" ? [] : match.unmatchedB.flatMap((i) => {
    const payment = together[i];
    const date = formatDate(payment.date);
    const from = byDocument.find((d) => d.payments.some((p) => p.date === payment.date && p.amount.amount === payment.amount.amount && p.amount.currency === payment.amount.currency));
    if (!date || !from) {
      unnamed.push(payment);
      return [];
    }
    return [unlistedPaymentSentence(paymentDocuments([from], voice, evidenceId).named, formatMoney(payment.amount), date)];
  });
  const counted = voice === "complainant" ? unnamed.length : match.unmatchedB.length;
  const extra = [...each, ...(counted ? [notConfirmedSentence(voice, named, plural, counted)] : [])];
  if (!matched) return { shown: extra, missing: [noDocument], differs: each };
  const shownBy = `Shown by ${named[0].toLowerCase()}${named.slice(1)}.`;
  const first = matched === list.length ? `${label}: ${value}. ${shownBy}` : shownSomeSentence(voice, list.length, named, plural, matched);
  return { shown: [first, ...extra], missing: [], differs: each };
}

// An amount lost, or an account, that an uploaded and read statement already shows is not asked for again (12.17 O-8).
const STATEMENT_FOR: Partial<Record<string, string>> = { savings_or_current: "bank_statement", debit_card: "bank_statement", credit_card: "card_statement" };

function shownByStatements(key: FactKey, facts: Facts, findings: readonly EvidenceFinding[]): string[] {
  if (key === "total_loss") {
    const lost = facts.total_loss?.value as { amount: number; currency: string } | null | undefined;
    const list = facts.transactions?.label === "confirmed" || facts.transactions?.label === "claimant_only" ? (facts.transactions.value as Transaction[] | null) : null;
    if (!lost || !list?.length || list.some((t) => t.amount.currency !== lost.currency)) return [];
    const together = documentedPayments(paymentsByDocument(findings).map((d) => d.payments));
    const sum = list.reduce((s, t) => s + t.amount.amount, 0);
    if (matchTransactions(list, together).pairs.length !== list.length || Math.abs(sum - lost.amount) > 1) return [];
    return documentNames(findings.find((f) => f.factKey === "transactions")?.values ?? []);
  }
  if (key === "account_types") {
    // With two banks, a statement from one does not cover the other (12.18).
    if (((facts.institution_names?.value as unknown[] | null) ?? []).length > 1) return [];
    const wanted = ((facts.account_types?.value as string[] | null) ?? []).map((type) => STATEMENT_FOR[type]);
    const read = findings.flatMap((f) => f.values).flatMap((v) => v.sources).filter((s) => s.sourceType === "document");
    if (!wanted.length || wanted.some((kind) => !kind || !read.some((s) => s.sourceRef.documentType === kind))) return [];
    return documentNames([{ value: null, sources: read.filter((s) => wanted.includes(String(s.sourceRef.documentType))) }]);
  }
  return [];
}

// A pack names documents without "your" (option A).
const documentsInPackVoice = (line: string) =>
  theInstitution(line
    .replace(/\bYour (police report|bank statement|card statement)/g, "The $1")
    .replace(/\byour (police report|bank statement|card statement)/g, "the $1")
    .replace(/from your bank/g, "from the bank")
    // A-16 and A-17: who set an alert amount, and who states a credit bureau report.
    .replace(/\(set by you\)/g, "(set by the Complainant)")
    .replace(/\(your own statement\)/g, "(the Complainant's own statement)")
    .replace(/by the complainant/g, "by the Complainant"));

// A document's name in a pack's evidence list, which goes to FIDReC (Elena, 29 Nov 2026).
export const labelInPackVoice = (label: string) =>
  theInstitution(label
    .replace(/from your bank/g, "from the bank")
    .replace(/\byour /g, "the ")
    .replace(/by the complainant/g, "by the Complainant"));

// What a document shows, the statements' own total included: the model and the output check are told the same as the
// checklist (staging, 30 Nov 2026: a pack said "no document" for a total its checklist called shown).
export function documentedWithStatements(
  facts: Facts,
  findings: ReadonlyArray<{ fact_key: string; finding_type: string; values: unknown; resolution: unknown }>,
): FactKey[] {
  const documented = documentedFacts(findings);
  const camel = findings.map((f) => ({ factKey: f.fact_key as FactKey, values: (f.values ?? []) as FindingValue[], resolution: f.resolution as Resolution | null }));
  if (!documented.includes("total_loss") && shownByStatements("total_loss", facts, camel).length) documented.push("total_loss");
  return documented;
}

// The same two lists as items, for the paid packs' evidence checklist.
export function evidenceLists(
  facts: Facts,
  findings: readonly EvidenceFinding[],
  options: { voice?: "you" | "complainant"; evidenceId?: (documentId: string) => string | null } = {},
): { shown: string[]; missing: string[]; differs: string[] } {
  const { voice = "you", evidenceId = () => null } = options;
  // The entries of `shown` where a document says something else than the person confirmed (12.17 O-1).
  const differs: string[] = [];
  const shown: string[] = [];
  const missing: string[] = [];
  for (const key of Object.keys(FACT_LABELS) as FactKey[]) {
    const fact = facts[key];
    if (!fact) continue;
    // A pack's checklist speaks about the Complainant; the free evaluation speaks to "you" (option A).
    const label = (voice === "complainant" ? PACK_FACT_LABELS[key] : null) ?? FACT_LABELS[key];
    const proof = (voice === "complainant" ? PACK_PROOF[key] : null) ?? PROOF[key];
    if (fact.label === "not_sure" || fact.label === "not_known") {
      if (proof) missing.push(`${label}: not confirmed yet. This could be shown by ${proof}.`);
      continue;
    }
    const finding = findings.find((f) => f.factKey === key);
    if (key === "transactions") {
      const lines = paymentLines(fact.value as Transaction[], findings, voice, evidenceId);
      shown.push(...lines.shown);
      missing.push(...lines.missing);
      differs.push(...lines.differs);
      continue;
    }
    let documents = finding ? documentNames(chosenValues(finding)) : [];
    // An uploaded police report carrying the report number shows that the police were told (12.17 O-2).
    if (
      !documents.length && key === "reported_to_police" && (fact.value as ReportedEvent | null)?.value === "yes" &&
      facts.police_report_number && documentsShowing("police_report_number", findings).some((d) => d.documentType === "police_report")
    ) {
      documents = [DOCUMENT_LABELS.police_report];
    }
    if (!documents.length) documents = shownByStatements(key, facts, findings);
    const value = voice === "complainant" && key === "device_recognition" ? packDeviceValue(fact.value) : displayFactValue(key, fact.value);
    if (documents.length) shown.push(`${label}: ${value}. Shown by ${documents.join(", ")}.`);
    else if (claimsSomething(key, fact.value)) {
      missing.push(proof ? `${label}: ${value}. No document yet; for example ${proof}.` : noDocumentSentence(label, value));
    }
    if (finding) {
      const other = contradictions(finding, key, value, voice, evidenceId);
      shown.push(...other);
      differs.push(...other);
    }
  }
  if (voice === "you") return { shown, missing, differs };
  // A value's own words (a reason a letter gives, a payee) are not GuideBuoy's to reword.
  const given = Object.values(facts).flatMap((fact) => givenWords(fact?.value));
  const inPack = (line: string) => keepingGivenWords(line, given, documentsInPackVoice);
  return { shown: shown.map(inPack), missing: missing.map(inPack), differs: differs.map(inPack) };
}

// "Report it now" (C4): shown when the bank or the police have not been told. Generic and sourced; no bank's phone
// number is listed, so none can be out of date.
export function reportItNowText(facts: Facts): string {
  const told = (key: FactKey) => (facts[key]?.value as ReportedEvent | null | undefined)?.value === "yes";
  const bank = told("reported_to_bank");
  const police = told("reported_to_police");
  if (bank && police) return APPROVED.bothTold;
  const lines = ["If you haven't yet, these steps are worth doing today:"];
  if (!bank) {
    lines.push("- Call your bank's 24-hour fraud hotline. The number is on the back of your card and on your bank's official website. Ask them to freeze your accounts and cards, and write down the case reference they give you.");
  }
  if (!police) {
    lines.push("- Make a police report online through the Singapore Police Force's e-services (police.gov.sg), or at any neighbourhood police centre, and note the report number.");
  }
  lines.push("- Call the ScamShield Helpline on 1799, or report it through the ScamShield app or website (scamshield.gov.sg).");
  lines.push("- Write down the dates and times, the amounts, the accounts or cards affected, and every reference number you're given.");
  return lines.join("\n");
}
