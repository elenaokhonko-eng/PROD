// The section registry of the FIDReC pack update (Lane 6, assembly; lanes plan, Lane 6 item 2; brief v5 4i). The pack
// calls each lane's SectionBuilder in the contract's order (SECTION_IDS). The three record sections (access records,
// card authentication records, IP locations) are built here: they print the institution's records as the server
// read them, and nothing else. The "standards" section (Phase 5, by retrieval) is a stub that prints nothing until
// the corpus has embeddings.
//
// Records are printed by the server only (Elena's condition B): device and token references, IP addresses and the
// IP lookups appear in these sections and never in the model's input.
//
// Plain TypeScript for Deno and Node: relative imports with .ts extensions, no npm imports.

import { ALERT_FILE_UNREAD_SENTENCE, alertCountLine, paymentAlertSummary } from "./alerts.ts";
import { INSTITUTION_RECORD_UNREAD_SENTENCE } from "./record-unread.ts";
import { fidrecRecordsSentence } from "../records-asked.ts";
import { formatDate } from "./section-writer.ts";
import { formatMoney } from "../display.ts";
import { buildAccountAccessSequence, CARD_AUTH_METHOD, factValue, recordMethod } from "../rules/account-access-sequence.ts";
import { buildCardDisputeComparison } from "../rules/card-dispute-checks.ts";
import { createCustomerConductBuilder } from "../rules/customer-conduct.ts";
import { createCustomerFaultDefinitionsBuilder } from "../rules/customer-fault-definitions.ts";
import { createDisputeChargesChecks } from "../rules/dispute-charges-checks.ts";
import { createDutyTimeChecks } from "../rules/duty-time-checks.ts";
import { createIndustryPracticeChecks } from "../rules/industry-practice-checks.ts";
import { NO_TERM_REQUESTS, type TermRequestSource } from "../rules/institution-terms.ts";
import { createMasNoticeChecks } from "../rules/mas-notice-checks.ts";
import { createPoliceInvestigationSection } from "../rules/police-investigation.ts";
import { ipLocationFooterLines, ipLocationLines } from "../../ip-location/lookup.ts";
import {
  ACCESS_EVENT_WORDS,
  ATTEMPTED_WORDS,
  type CardAuthenticationResult,
  type EntryMode,
  SECTION_IDS,
  type SectionBuilder,
  type SectionId,
  type SectionInput,
  type SectionResult,
  type WalletProvisioningAuthentication,
} from "./contract.ts";
import { deviceFacts, deviceNaming, deviceNumbers, deviceSentences } from "./devices.ts";
import { formatDateTime, SectionWriter } from "./section-writer.ts";

// ---------------------------------------------------------------------------------------------------------------
// The record sections
// ---------------------------------------------------------------------------------------------------------------

// W-9: the words live in contract.ts, so that the rules can use them too.
export { ACCESS_EVENT_WORDS };

// W-10, approved by Elena, 30 Nov 2026: the card record's own fields, in words.
export const ENTRY_MODE_WORDS: Record<EntryMode, string | null> = {
  chip: "chip",
  contactless: "contactless",
  key_entered: "card details keyed in",
  ecommerce: "online",
  wallet_token: "mobile wallet",
  not_known: null,
};

// W-10, approved by Elena, 30 Nov 2026
export const AUTHENTICATION_RESULT_WORDS: Record<CardAuthenticationResult, string | null> = {
  authenticated: "authenticated",
  attempted: ATTEMPTED_WORDS,
  failed: "failed",
  not_known: null,
};

// W-10, approved by Elena, 30 Nov 2026
export const WALLET_AUTHENTICATION_WORDS: Record<WalletProvisioningAuthentication, string | null> = {
  sms_otp: "SMS one-time code",
  in_app: "in-app approval",
  digital_token: "digital token",
  not_known: null,
};

/**
 * The field names of a record row, in print order. The renderer prints each field that has a value as
 * "[label]: [value]" (RECORD_FIELD_LABELS in render.ts).
 */
export const ACCESS_RECORD_FIELDS = ["time", "entry", "device", "device_reference", "ip_address", "channel", "authorised_by", "result", "sent_to", "token_reference", "source"] as const;
export const CARD_RECORD_FIELDS = [
  "time",
  "payment",
  "merchant",
  "amount_in_record",
  "card_scheme",
  "entry_mode",
  "authentication",
  "result",
  "sent_to",
  "device",
  "device_reference",
  "token_reference",
  "added_to_wallet",
  "wallet_device",
  "wallet_authentication",
  "removed_from_wallet",
] as const;

const at = (t: string | null) => (t ? formatDateTime(t) : null);

/**
 * E-7, approved by Elena, 30 Nov 2026: what "Source" says on a line of the institution's own record and on a line from
 * the Complainant's screenshots. The column needs both.
 */
export interface SourceWords {
  institution: string | null;
  screenshot: string | null;
}
export const SOURCE_WORDS: SourceWords = { institution: "Institution's record", screenshot: "Complainant's screenshot" };

export const createAccessRecords = (words: SourceWords = SOURCE_WORDS): SectionBuilder => (input: SectionInput): Promise<SectionResult> => {
  const out = new SectionWriter("access_records", input);
  // The bank's own record, and the entries of any file of alert screenshots (U-12): the one place both are printed.
  const events = [...(factValue(input, "access_events") ?? []), ...(input.alertEvents ?? [])];
  const evidence = out.evidence("access_events");
  const name = deviceNaming(input);
  for (const e of events) {
    const device = name(e.deviceRef, e.deviceLabel);
    out.record({
      time: at(e.timestamp),
      entry: ACCESS_EVENT_WORDS[e.kind] ?? null,
      device: device?.words ?? null,
      device_reference: e.deviceRef,
      ip_address: e.ip,
      channel: e.channel,
      authorised_by: e.authorisedBy,
      ...(e.authenticationResult ? { result: ATTEMPTED_WORDS } : {}),
      sent_to: e.sentTo,
      token_reference: e.tokenRef,
      ...(words.institution && words.screenshot ? { source: e.fromAlerts ? words.screenshot : words.institution } : {}),
    }, [...evidence, ...(device?.evidenceIds ?? [])]);
  }
  // L-56, where the institution's own record could not be used.
  if (input.institutionRecordUnread) out.text(INSTITUTION_RECORD_UNREAD_SENTENCE, {});
  // E-1, or E-2 where the screenshots could not be used.
  const screenshots = paymentAlertSummary(input.alertEvents ?? []);
  if (input.alertFileUnread) out.text(ALERT_FILE_UNREAD_SENTENCE, {});
  else {
    // U-27.7: E-1, or its count-only forms where some payment alerts carry no time of their own (Elena, 12 Dec).
    const count = alertCountLine(screenshots, input.paymentAlertsWithoutTime ?? 0, formatDateTime);
    if (count) out.text(count, { evidenceIds: evidence });
  }
  // D-1 to D-4: what the institution's own record shows about the device IDs in it.
  const devices = deviceFacts(factValue(input, "access_events") ?? [], input.alertEvents ?? []);
  if (devices) {
    for (const sentence of deviceSentences(devices, deviceNumbers(input), formatDateTime)) out.text(sentence, { evidenceIds: evidence });
  }
  // B-11: it prints with or without a record, since a refusal leaves none.
  const asked = fidrecRecordsSentence(factValue(input, "access_record_requested") ?? null, formatDate);
  if (asked) out.text(asked, { evidenceIds: out.evidence("access_record_requested") });
  return Promise.resolve(out.result());
};

export const buildAccessRecords: SectionBuilder = createAccessRecords();

export const buildCardAuthenticationRecords: SectionBuilder = (input: SectionInput): Promise<SectionResult> => {
  const out = new SectionWriter("card_authentication_records", input);
  const events = factValue(input, "card_auth_events") ?? [];
  const evidence = out.evidence("card_auth_events");
  const name = deviceNaming(input);
  for (const e of events) {
    const device = name(e.deviceRef, e.deviceLabel);
    const payment = e.transactionIndex !== null ? input.payments.find((p) => p.index === e.transactionIndex) ?? null : null;
    out.record({
      time: at(e.timestamp),
      payment: payment ? `Payment ${payment.index + 1} of ${formatMoney(payment.amount)}` : null,
      merchant: e.merchant,
      amount_in_record: e.amount ? formatMoney(e.amount) : null,
      card_scheme: e.cardScheme === "visa" ? "Visa" : e.cardScheme === "mastercard" ? "Mastercard" : null,
      entry_mode: ENTRY_MODE_WORDS[e.entryMode] ?? null,
      authentication: recordMethod(e, CARD_AUTH_METHOD[e.authentication] ?? null),
      result: AUTHENTICATION_RESULT_WORDS[e.authenticationResult] ?? null,
      sent_to: e.sentTo,
      device: device?.words ?? null,
      device_reference: e.deviceRef,
      token_reference: e.tokenRef,
      added_to_wallet: at(e.walletProvisionedAt),
      wallet_device: e.walletDeviceLabel,
      wallet_authentication: e.walletProvisioningAuthentication ? WALLET_AUTHENTICATION_WORDS[e.walletProvisioningAuthentication] : null,
      removed_from_wallet: at(e.walletTokenRemovedAt),
    }, [...evidence, ...(device?.evidenceIds ?? [])]);
  }
  return Promise.resolve(out.result());
};

/** Each lookup (Lane 2's printed form, brief 3c), then the note with the database date and the licence's attribution. */
export const buildIpLocations: SectionBuilder = (input: SectionInput): Promise<SectionResult> => {
  const out = new SectionWriter("ip_locations", input);
  if (!input.ipLocations.length) return Promise.resolve(out.result());
  const evidence = out.evidence("access_events");
  for (const location of input.ipLocations) {
    for (const line of ipLocationLines(location)) out.text(line, { evidenceIds: evidence });
  }
  for (const line of ipLocationFooterLines(input.ipLocations)) out.text(line);
  return Promise.resolve(out.result());
};

/** Phase 5 ("Standards" by retrieval) needs embeddings in the corpus, which Lane 1 has not built. Prints nothing. */
export const buildStandardsStub: SectionBuilder = (input: SectionInput): Promise<SectionResult> =>
  Promise.resolve(new SectionWriter("standards", input).result());

// ---------------------------------------------------------------------------------------------------------------
// The registry
// ---------------------------------------------------------------------------------------------------------------

export interface RegistryOptions {
  /** The institutions' configured term requests (4e; wallet pages, Decision 5). None: their terms print "not held". */
  termRequests?: TermRequestSource;
  /**
   * A ready document classified `credit_bureau_report` was read (Lane 3, `creditBureauReportReadFrom`). Only then may
   * EUPG 8.3 and 8.4(a) read "no report" (contract CREDIT_RECORDS_RULE). Default false.
   */
  creditBureauReportRead?: boolean;
}

export function sectionBuilders(options: RegistryOptions = {}): Record<SectionId, SectionBuilder> {
  const termRequests = options.termRequests ?? NO_TERM_REQUESTS;
  return {
    access_records: buildAccessRecords,
    card_authentication_records: buildCardAuthenticationRecords,
    ip_locations: buildIpLocations,
    account_access_sequence: buildAccountAccessSequence,
    duty_time_checks: createDutyTimeChecks(),
    disputed_amount_charges: createDisputeChargesChecks({ creditBureauReportRead: () => options.creditBureauReportRead === true }),
    mas_notice_comparison: createMasNoticeChecks(),
    industry_practice_comparison: createIndustryPracticeChecks({ termRequests }),
    card_dispute_comparison: buildCardDisputeComparison,
    customer_fault_definitions: createCustomerFaultDefinitionsBuilder({ termRequests }),
    customer_conduct_comparison: createCustomerConductBuilder({ termRequests }),
    police_investigation: createPoliceInvestigationSection(),
    standards: buildStandardsStub,
  };
}

/** Every section, in the contract's order. A section with nothing to print comes back with no lines. */
export async function buildUpdateSections(input: SectionInput, options: RegistryOptions = {}): Promise<SectionResult[]> {
  const builders = sectionBuilders(options);
  const results: SectionResult[] = [];
  // In order, one at a time: the provider remembers each read, so later sections reuse earlier reads.
  for (const id of SECTION_IDS) {
    const result = await builders[id](input);
    if (result.sectionId !== id) throw new Error(`section registry: ${id} returned ${result.sectionId}`);
    results.push(result);
  }
  return results;
}
