// The account-access sequence (FIDReC standards brief v5, 4f; decision 10): section `account_access_sequence`.
// States, neutrally and in order, the sequence the records show: digital token activated -> login from that device ->
// card added to a wallet and/or card payments authenticated with that token -> what the card scheme's rules say ->
// what the institution did. One numbered line per step; a step with no record prints "The records provided do not
// show [step]."
//
// Scheme lines print by statement key only (Phase 7: "replace the inline wording in 4f with the statement keys"); the
// wording comes from the approved statement in force on the payment date (Lane 1 and Lane 5 seeds). The section makes
// no statement about who took the token or who made the payments. Evidence IDs travel in each line's `evidenceIds`;
// the renderer prints them.
//
// This file also holds the small helpers the other Lane 4 sections share (fact reads, payment types, recorded-method
// wording). Dates, times, money, the complainant's pronouns, the standing scheme sentence and the section writer come
// from the shared `update/section-writer.ts` (Lane 6 Step 0b).
//
// Plain TypeScript for Deno and Node: relative imports with .ts extensions, no npm imports.

import { firstAlertSentence, lastAlertSentence, paymentAlertSummary } from "../update/alerts.ts";
import { ATTEMPTED_WORDS } from "../update/contract.ts";
import { deviceNaming } from "../update/devices.ts";
import type {
  AccessEvent,
  CardAuthEvent,
  CardAuthentication,
  ContractFactKey,
  ContractFactValues,
  DisputedPayment,
  IsoDate,
  SectionBuilder,
  SectionInput,
  SectionResult,
  StatementKey,
  WalletProvisioningAuthentication,
} from "../update/contract.ts";
import { CLAUSE_KEYS, deviceOwnership, NAMED_CLAUSE_KEYS, sameDevice } from "../update/contract.ts";
import {
  datePart,
  deviceRecognitionSentence,
  formatDate,
  formatDateTime,
  formatMoneyTotal,
  NEAREST_VERSION_FALLBACK,
  SCHEME_STANDING_SENTENCE,
  SectionWriter,
} from "../update/section-writer.ts";

// ---------------------------------------------------------------------------------------------------------------
// Shared helpers (used by customer-fault-definitions.ts, customer-conduct.ts and institution-terms.ts)
// ---------------------------------------------------------------------------------------------------------------

/** The evidence IDs behind the given facts, in first-seen order. */
/** The start of the step 9 line that states the report (G-4); the pack's chronology keys on it. */
export const REPORT_LINE_LEAD = "The complainant states";

export function evidenceFor(input: Pick<SectionInput, "evidenceIds">, ...keys: ContractFactKey[]): string[] {
  const out: string[] = [];
  for (const key of keys) for (const id of input.evidenceIds[key] ?? []) if (!out.includes(id)) out.push(id);
  return out;
}

/** The labels a record line reads (the same rule as Lane 3's sections). */
export const RECORD_LINE_LABELS = ["confirmed", "claimant_only"] as const;

/**
 * The fact's value when it is labelled `confirmed` or `claimant_only`; null otherwise. A fact labelled `not_sure` (or
 * `not_known`) is not read for record lines until Elena decides how `not_sure`-labelled facts print (review of
 * 24 Nov 2026, Lane 4 issue 6; open).
 */
export function factValue<K extends ContractFactKey>(input: Pick<SectionInput, "facts">, key: K): ContractFactValues[K] | null {
  const fact = input.facts[key];
  if (!fact || fact.value === null || fact.value === undefined) return null;
  return (RECORD_LINE_LABELS as readonly string[]).includes(fact.label) ? (fact.value as ContractFactValues[K]) : null;
}

export function earliestDate(dates: Array<string | null | undefined>): IsoDate | null {
  const valid = dates.map(datePart).filter((d): d is IsoDate => d !== null).sort();
  return valid[0] ?? null;
}

/** Distinct dates, ascending. */
export function distinctDates(dates: Array<string | null | undefined>): IsoDate[] {
  return [...new Set(dates.map(datePart).filter((d): d is IsoDate => d !== null))].sort();
}

export function isCardPayment(p: DisputedPayment): boolean {
  return p.instrument === "sg_card";
}

/** Account-type payments for the EUPG and SRF: transfers from a bank account and e-wallet payments. */
export function isAccountPayment(p: DisputedPayment): boolean {
  return p.instrument === "account_transfer" || p.instrument === "ewallet";
}

// ---------------------------------------------------------------------------------------------------------------
// Keys
// ---------------------------------------------------------------------------------------------------------------

/**
 * The clause whose verified presence (or nearest version, 3.2 rule 6) means a scheme's rules are held. Visa: the
 * card-absent fraud dispute condition. Mastercard: the 4837 issuer chargeback section (Lane 5's key, Step 0b).
 */
export const SCHEME_ANCHOR_CLAUSE_KEYS = {
  visa: CLAUSE_KEYS.card_dispute_comparison[3], // "visa.core_rules/11.8.5"
  mastercard: NAMED_CLAUSE_KEYS.mastercardIssuerChargeback,
} as const;

/**
 * The closing statement after the card scheme lines (4f; Decision 9): how a loss on a card is shared is in the ABS
 * Code of Practice for Banks – Credit Cards and the issuer's own terms. A reviewed statement (Lane 1 drafts the seed),
 * never code wording.
 */
export const CARD_LOSS_SHARING_STATEMENT_KEY = "bridge.card_loss_sharing" as const satisfies StatementKey;

const SCHEME_NAMES = { visa: "Visa", mastercard: "Mastercard" } as const;
type HeldScheme = keyof typeof SCHEME_NAMES;

// ---------------------------------------------------------------------------------------------------------------
// Wording of recorded methods (neutral descriptions of the record's own fields)
// ---------------------------------------------------------------------------------------------------------------

/**
 * What the complainant states, from the confirmed `credentials_or_otp_shared` option (step 1; 4g markers). Neutral
 * forms only: "they", "their" (Decision 2).
 */
export const CREDENTIALS_STATED: Record<string, string> = {
  entered_on_fake_site_or_app: "they entered their credentials, card details or a one-time code on a fake website or app",
  given_directly: "they told their credentials, card details or a one-time code to someone over the phone",
  given_in_message: "they sent their credentials, card details or a one-time code in a message",
  installed_app_or_malware: "they installed an app the scammer asked for",
  not_shared: "they never shared their credentials, card details or a one-time code",
  unsure: "they are not sure whether they shared their credentials, card details or a one-time code",
};

export const CARD_AUTH_METHOD: Record<CardAuthentication, string | null> = {
  three_ds_otp: "3-D Secure with a one-time code",
  three_ds_in_app: "3-D Secure with in-app approval",
  three_ds_digital_token: "3-D Secure with the digital token",
  wallet_device: "the mobile wallet",
  pin: "PIN",
  none_recorded: null,
  not_known: null,
};

/** " at [time]" or " between [first] and [last]"; nothing where the record gives no time. */
export function whenWords(timestamps: ReadonlyArray<string | null>): string {
  const times = timestamps.filter((t): t is string => !!t).sort();
  if (times.length === 0) return "";
  const first = times[0];
  const last = times[times.length - 1];
  return first === last ? ` at ${formatDateTime(first)}` : ` between ${formatDateTime(first)} and ${formatDateTime(last)}`;
}

/** The method in the single form, in the words approved in W-10 (Elena, 30 Nov 2026). */
export const ATTEMPTED_METHOD: Record<CardAuthentication, string | null> = {
  three_ds_otp: "one-time code",
  three_ds_in_app: "in-app approval",
  three_ds_digital_token: "digital token",
  wallet_device: "mobile wallet",
  pin: "PIN",
  none_recorded: null,
  not_known: null,
};

/** A payment the record marks as not authenticated: it is never described or counted as authenticated. */
export const unsuccessful = (result: CardAuthEvent["authenticationResult"]): result is "attempted" | "failed" =>
  result === "attempted" || result === "failed";

/**
 * W-10b and W-10c, the single form (Elena, 30 Nov 2026): the only sentence for an attempted payment, in the sequence, the conduct
 * and the card scheme rules. No full stop: a device and where a code was sent follow it. Only for a method that has a
 * name (`ATTEMPTED_METHOD`).
 */
export function attemptedSentence(
  payments: string,
  timestamps: ReadonlyArray<string | null>,
  authentication: CardAuthentication,
  result: "attempted" | "failed" = "attempted",
): string {
  return `The record shows ${payments}${whenWords(timestamps)}. It marks the ${ATTEMPTED_METHOD[authentication]} authentication as ${result === "failed" ? "failed" : ATTEMPTED_WORDS}`;
}

/**
 * U-6, B-13 to B-15 (Elena, 1 Dec 2026): a token approval is described as that, never as 3-D Secure authentication. An
 * attempted or failed one is not an approval.
 */
export const isTokenApproval = (e: Pick<CardAuthEvent, "authentication" | "authenticationResult">) =>
  e.authentication === "three_ds_digital_token" && e.authenticationResult !== "attempted" && e.authenticationResult !== "failed";
export const TOKEN_APPROVED_WITH_THE = "approved with the digital token";
export const TOKEN_APPROVED_WITH_A = "approved with a digital token";

/** The method as a card record table prints it. */
export const recordMethod = (e: CardAuthEvent, otherwise: string | null) =>
  e.authentication !== "three_ds_digital_token" ? otherwise : isTokenApproval(e) ? TOKEN_APPROVED_WITH_A : "digital token";

const WALLET_METHOD: Record<WalletProvisioningAuthentication, string | null> = {
  sms_otp: "an SMS one-time code",
  in_app: "in-app approval",
  digital_token: "the digital token",
  not_known: null,
};

export function isThreeDs(a: CardAuthentication): boolean {
  return a === "three_ds_otp" || a === "three_ds_in_app" || a === "three_ds_digital_token";
}

/**
 * U-6 (Elena, 30 Nov 2026): approving with a digital token and the cardholder authenticating 3-D Secure are two things.
 * True where a payment was approved with a token and the person says the device is not theirs: the device the payment
 * names, or the one the token was set up on. Nothing written about 3-D Secure approvals applies to such a payment.
 */
export function approvedWithAnothersToken(e: CardAuthEvent, input: Pick<SectionInput, "facts">): boolean {
  if (e.authentication !== "three_ds_digital_token") return false;
  const notTheirs = (device: Parameters<typeof deviceOwnership>[1]) => deviceOwnership(input.facts.device_recognition, device) === "not_mine";
  const access = factValue(input, "access_events") ?? [];
  return notTheirs(e) || (e.tokenRef !== null && access.some((a) => a.kind === "token_activated" && a.tokenRef === e.tokenRef && notTheirs(a)));
}

/** The statements written about 3-D Secure approvals. */
const ABOUT_THREE_DS: ReadonlySet<StatementKey> = new Set<StatementKey>(["visa.3ds.authenticated", "visa.3ds.attempted", "mc.authenticated"]);

const HIGH_RISK_OR_LOGIN = new Set([
  "login",
  "new_device_login",
  "payee_added",
  "limit_changed",
  "notifications_disabled",
  "contact_details_changed",
]);

const ACCESS_EVENT_WORDS: Record<string, string> = {
  login: "a login",
  new_device_login: "a login on a new device",
  payee_added: "a payee added",
  limit_changed: "a transaction limit changed",
  notifications_disabled: "transaction notifications disabled",
  contact_details_changed: "contact details changed",
};

const byTime = <T extends { timestamp: string | null }>(a: T, b: T) =>
  (a.timestamp ?? "9999") < (b.timestamp ?? "9999") ? -1 : (a.timestamp ?? "9999") > (b.timestamp ?? "9999") ? 1 : 0;

// ---------------------------------------------------------------------------------------------------------------
// The sequence
// ---------------------------------------------------------------------------------------------------------------

/** The anchor of the sequence (step 2): the first token activation, else the first device registration. */
export function sequenceAnchor(events: AccessEvent[]): AccessEvent | null {
  const sorted = [...events].sort(byTime);
  return sorted.find((e) => e.kind === "token_activated") ?? sorted.find((e) => e.kind === "device_registered") ?? null;
}

/** Card payments in the card authentication record (events tied to a disputed payment). */
function cardPaymentEvents(events: CardAuthEvent[], payments: DisputedPayment[]): CardAuthEvent[] {
  return events
    .filter((e) => e.transactionIndex !== null && payments.some((p) => p.index === e.transactionIndex))
    .sort(byTime);
}

/**
 * Step 8: the payments authenticated through 3-D Secure with the activated token, by either route the brief names:
 * - the payment's record names the device the token was activated on (device reference), or
 * - the payment's record states it was approved with that token (`tokenRef` on both records).
 * Only 3-D Secure payments count, because the step 8 line says "authenticated through 3-D Secure", and only those the
 * record marks as authenticated: an attempted payment is never counted as one (Elena, 30 Nov 2026).
 */
export function linkedPayments(anchor: AccessEvent | null, events: CardAuthEvent[]): CardAuthEvent[] {
  if (!anchor || anchor.kind !== "token_activated" || (!anchor.deviceRef && !anchor.tokenRef)) return [];
  return events.filter((e) =>
    isThreeDs(e.authentication) &&
    e.authenticationResult === "authenticated" &&
    ((anchor.deviceRef !== null && e.deviceRef === anchor.deviceRef) || (anchor.tokenRef !== null && e.tokenRef === anchor.tokenRef))
  );
}

/** The scheme statement keys for one scheme's payments (4f "Scheme lines"; Phase 7 keys), in print order. */
export function schemeStatementKeys(scheme: HeldScheme, events: CardAuthEvent[]): StatementKey[] {
  const keys: StatementKey[] = [];
  const add = (k: StatementKey) => {
    if (!keys.includes(k)) keys.push(k);
  };
  for (const e of events) {
    const authenticated = e.authenticationResult === "authenticated";
    const attempted = e.authenticationResult === "attempted";
    if (e.entryMode === "ecommerce" && isThreeDs(e.authentication)) {
      if (scheme === "visa") {
        if (authenticated) add("visa.3ds.authenticated");
        else if (attempted) add("visa.3ds.attempted");
      } else if (authenticated) add("mc.authenticated");
    } else if (e.entryMode === "wallet_token" && e.authentication === "wallet_device" && authenticated) {
      add(scheme === "visa" ? "visa.token.authenticated" : "mc.authenticated");
    } else if (scheme === "mastercard" && e.authentication === "pin" && !unsuccessful(e.authenticationResult)) {
      add("mc.pin");
    }
    if (e.authentication === "none_recorded") {
      if (scheme === "visa") {
        add("visa.dispute.permitted");
        add("visa.report");
        add("visa.no3ds");
      } else {
        add("mc.dispute.permitted");
        add("mc.report");
      }
    }
  }
  if (keys.length) add(scheme === "visa" ? "visa.cardholder" : "mc.cardholder");
  return keys;
}

async function buildSequence(input: SectionInput): Promise<SectionResult> {
  const out = new SectionWriter("account_access_sequence", input);
  const access = [...(factValue(input, "access_events") ?? [])].sort(byTime);
  const cardEvents = [...(factValue(input, "card_auth_events") ?? [])].sort(byTime);
  const recognition = factValue(input, "device_recognition") ?? [];
  const cardPayments = input.payments.filter(isCardPayment);
  const accessIds = evidenceFor(input, "access_events");
  const cardIds = evidenceFor(input, "card_auth_events");

  // Step 1: how the credentials, card details or code were given, in the confirmed wording.
  const credentials = factValue(input, "credentials_or_otp_shared");
  if (credentials && CREDENTIALS_STATED[credentials]) {
    out.text(`The complainant states that ${CREDENTIALS_STATED[credentials]}.`, {
      step: 1,
      evidenceIds: evidenceFor(input, "credentials_or_otp_shared"),
    });
  } else {
    out.text("The records provided do not show how the credentials, card details or code were given.", { step: 1 });
  }

  // Step 2: the token activation (or device registration) the sequence starts from.
  const anchor = sequenceAnchor(access);
  if (anchor) {
    const at = anchor.timestamp ? ` at ${formatDateTime(anchor.timestamp)}` : "";
    const device = anchor.deviceLabel ? ` on a device labelled '${anchor.deviceLabel}'` : "";
    const what = anchor.kind === "token_activated" ? "a digital token activated" : "a device registered";
    let line = `The institution's record shows ${what}${at}${device}.`;
    if (anchor.authorisedBy) {
      line += ` The record shows the ${anchor.kind === "token_activated" ? "activation" : "registration"} was authorised by ${anchor.authorisedBy}`;
      line += anchor.sentTo ? `, sent to ${anchor.sentTo}.` : ".";
    }
    out.text(line, { step: 2, evidenceIds: accessIds, at: anchor.timestamp });

    // Step 3: the complainant's statement about that device.
    const answer = recognition.find((r) => sameDevice(r, anchor))?.answer;
    const stated = answer
      ? deviceRecognitionSentence(answer, null)
      : "The records provided do not show the complainant's statement about this device.";
    out.text(stated, { step: 3, evidenceIds: answer ? evidenceFor(input, "device_recognition") : [], follows: true });

    // Step 4: an alert about the activation: the first alert not tied to a payment, at or after the activation and
    // before the next recorded event that is not an alert or a one-time code.
    const after = access.filter((e) => e !== anchor && anchor.timestamp !== null && e.timestamp !== null && e.timestamp >= anchor.timestamp);
    let alert: AccessEvent | null = null;
    for (const e of after) {
      if (e.kind === "alert_sent" && e.relatedTransactionIndex === null) {
        alert = e;
        break;
      }
      if (e.kind !== "alert_sent" && e.kind !== "otp_sent") break;
    }
    if (alert) {
      const to = alert.sentTo ? ` to ${alert.sentTo}` : "";
      out.text(`The record shows an alert about the ${anchor.kind === "token_activated" ? "activation" : "registration"} sent at ${formatDateTime(alert.timestamp!)}${to}.`, {
        step: 4,
        evidenceIds: accessIds,
        at: alert.timestamp,
      });
    } else {
      out.text(`The records provided do not show an alert about the ${anchor.kind === "token_activated" ? "activation" : "registration"}.`, { step: 4, follows: true });
    }

    // Step 5: logins and high-risk activities from that device, one line each.
    const fromDevice = after.filter((e) => HIGH_RISK_OR_LOGIN.has(e.kind) && sameDevice(e, anchor));
    if (fromDevice.length === 0) {
      out.text("The records provided do not show logins or high-risk activities from this device.", { step: 5, follows: true });
    }
    for (const e of fromDevice) {
      const by = e.authorisedBy ? `, authorised by ${e.authorisedBy}` : "";
      out.text(`The record shows ${ACCESS_EVENT_WORDS[e.kind]} at ${formatDateTime(e.timestamp!)} from this device${by}.`, {
        step: 5,
        evidenceIds: accessIds,
        at: e.timestamp,
      });
    }
  } else {
    out.text("The records provided do not show a digital token activated or a device registered.", { step: 2 });
  }

  // Steps 6-8 and the scheme lines concern card payments only.
  if (cardPayments.length > 0) {
    const last4s = [...new Set(cardPayments.map((p) => p.last4).filter((v): v is string => !!v))];
    const cardName = last4s.length === 1 ? `the card ending ${last4s[0]}` : "the card";

    // Step 6: wallet provisioning.
    const provisioned = cardEvents.filter((e) => e.walletProvisionedAt);
    if (provisioned.length === 0) {
      out.text("The records provided do not show the card added to a mobile wallet.", { step: 6 });
    }
    for (const e of provisioned) {
      const device = e.walletDeviceLabel ? ` on a device labelled '${e.walletDeviceLabel}'` : "";
      const method = e.walletProvisioningAuthentication ? WALLET_METHOD[e.walletProvisioningAuthentication] : null;
      const sent = method && e.walletProvisioningSentTo ? `, sent to ${e.walletProvisioningSentTo}` : "";
      const by = method ? `, authorised by ${method}${sent}.` : ". The record does not show how it was authorised.";
      out.text(`The record shows ${cardName} added to a mobile wallet at ${formatDateTime(e.walletProvisionedAt!)}${device}${by}`, {
        step: 6,
        evidenceIds: cardIds,
        at: e.walletProvisionedAt,
      });
    }

    // Step 7: the card payments, grouped by authentication method (and result).
    const paid = cardPaymentEvents(cardEvents, input.payments);
    const groups = new Map<string, CardAuthEvent[]>();
    for (const e of paid) {
      // An attempted or failed payment is never counted with the others.
      const key = `${e.authentication}|${unsuccessful(e.authenticationResult) ? e.authenticationResult : ""}`;
      groups.set(key, [...(groups.get(key) ?? []), e]);
    }
    for (const group of groups.values()) {
      const first = group[0];
      const amounts = group.map((e) => input.payments.find((p) => p.index === e.transactionIndex)!.amount);
      const n = group.length;
      const times = group.map((e) => e.timestamp).filter((t): t is string => !!t);
      const when = whenWords(times);
      const what = n === 1 ? `1 card payment of ${formatMoneyTotal(amounts)}` : `${n} card payments totalling ${formatMoneyTotal(amounts)}`;
      const labels = [...new Set(group.map((e) => e.deviceLabel))];
      const onDevice = first.authentication === "wallet_device" && labels.length === 1 && labels[0]
        ? ` on the device labelled '${labels[0]}'`
        : "";
      const method = CARD_AUTH_METHOD[first.authentication];
      const how = isTokenApproval(first)
        ? `, ${TOKEN_APPROVED_WITH_THE}.`
        : method
        ? `, authenticated by ${method}${onDevice}.`
        : first.authentication === "none_recorded"
        ? `, with no authentication recorded.`
        : `. The record does not show how ${n === 1 ? "it was" : "they were"} authenticated.`;
      const sentence = method && unsuccessful(first.authenticationResult)
        ? `${attemptedSentence(what, times, first.authentication, first.authenticationResult)}${onDevice}.`
        : `The record shows ${what}${when}${how}`;
      out.text(sentence, { step: 7, evidenceIds: cardIds, at: times[0] });
    }
    const unrecorded = cardPayments.filter((p) => !paid.some((e) => e.transactionIndex === p.index)).length;
    if (unrecorded > 0) {
      out.text(
        unrecorded === cardPayments.length
          ? "The records provided do not show how the card payments were authenticated."
          : `The records provided do not show how ${unrecorded} of the card payments ${unrecorded === 1 ? "was" : "were"} authenticated.`,
        { step: 7 },
      );
    }

    // Step 8: the link between the token (step 2) and the payments (step 7).
    const linked = linkedPayments(anchor, paid);
    if (linked.length > 0 && anchor?.timestamp) {
      // The device the token was activated on: by the record's label, or by its number (W-7a) where it gives none.
      const labelled = anchor.deviceLabel ??
        [...access, ...cardEvents].find((x) => anchor.deviceRef !== null && x.deviceRef === anchor.deviceRef && x.deviceLabel)?.deviceLabel ?? null;
      const numbered = labelled || !anchor.deviceRef ? null : deviceNaming(input)(anchor.deviceRef, null)?.words.match(/^Device \d+/)?.[0] ?? null;
      const device = labelled ? ` on the device labelled '${labelled}'` : numbered ? ` on ${numbered}` : "";
      out.text(
        `On the records provided, ${linked.length} of these payments ${linked.length === 1 ? "was" : "were"} ${TOKEN_APPROVED_WITH_THE} activated at ${formatDateTime(anchor.timestamp)}${device}.`,
        { step: 8, evidenceIds: [...accessIds, ...cardIds.filter((id) => !accessIds.includes(id))] },
      );
    } else {
      out.text("The records provided do not show which device or token authenticated these payments.", { step: 8 });
    }
  }

  // Step 9: report and block.
  const reported = factValue(input, "reported_to_bank");
  const cardOnly = input.payments.length > 0 && input.payments.every(isCardPayment);
  const blockedWhat = cardOnly ? "the card" : "access to the account";
  const block = access.find((e) => e.kind === "account_blocked" && e.timestamp);
  const reportDated = reported?.value === "yes" && reported.date;
  const reportDocs = evidenceFor(input, "reported_to_bank");
  // G-4 (Elena, 2 Dec 2026): one line for the report, the Complainant's own account, with the documents that also
  // show it named in the sentence. The record number at the end belongs to the block only.
  const reportLine = reportDated
    ? reportDocs.length > 0
      ? `${REPORT_LINE_LEAD}, and ${reportDocs.join(" and ")} ${reportDocs.length === 1 ? "shows" : "show"}, that the disputed payments were reported to the institution.`
      : `${REPORT_LINE_LEAD} that the disputed payments were reported to the institution.`
    : "The records provided do not show when the complainant reported to the institution.";
  const blockLine = block
    ? `The record shows ${blockedWhat} blocked at ${formatDateTime(block.timestamp!)}.`
    : `The records provided do not show ${blockedWhat} blocked.`;
  out.text(`${reportLine} ${blockLine}`, {
    step: 9,
    at: (reported?.value === "yes" ? reported.date : null) ?? block?.timestamp,
    evidenceIds: [...(reportDated ? [] : reportDocs), ...(block ? accessIds : [])].filter((v, i, a) => a.indexOf(v) === i),
  });

  if (cardPayments.length > 0) {
    await schemeLines(out, input, cardEvents);
    responseLine(out, input);
  }

  // E-4: the first and last alert the screenshots show, dated into the chronology.
  const shots = paymentAlertSummary(input.alertEvents ?? []);
  if (shots) {
    const shotIds = evidenceFor(input, "access_events");
    out.text(firstAlertSentence(shots, formatDateTime), { at: shots.first, evidenceIds: shotIds });
    if (shots.last !== shots.first) out.text(lastAlertSentence(shots, formatDateTime), { at: shots.last, evidenceIds: shotIds });
  }
  return out.result();
}

/**
 * Scheme lines after step 9: per scheme, by statement key only. The edition in force on the payment date when held;
 * otherwise the nearest edition held (3.2 rule 6; Decision 12), after the fallback line, with the statements read for
 * that edition (a statement approved for one edition does not print for another, 3.2 rule 8). Then the card
 * loss-sharing statement (`bridge.card_loss_sharing`, Decision 9).
 */
async function schemeLines(out: SectionWriter, input: SectionInput, cardEvents: CardAuthEvent[]): Promise<void> {
  const paid = cardPaymentEvents(cardEvents, input.payments);
  const cardIds = evidenceFor(input, "card_auth_events");
  let standingPrinted = false;
  let anySchemeLine = false;
  let firstDate: IsoDate | null = null;
  for (const scheme of ["visa", "mastercard"] as const) {
    const events = paid.filter((e) => e.cardScheme === scheme);
    if (events.length === 0) continue;
    const onDate = earliestDate(events.map((e) => input.payments.find((p) => p.index === e.transactionIndex)?.date ?? e.timestamp));
    if (!onDate) continue;
    // A statement about 3-D Secure stays only where a payment other than another's token approval brings it in (U-6).
    const theirOwn = schemeStatementKeys(scheme, events.filter((e) => !approvedWithAnothersToken(e, input)));
    const keys = schemeStatementKeys(scheme, events).filter((k) => !ABOUT_THREE_DS.has(k) || theirOwn.includes(k));
    if (keys.length === 0) continue;
    const nearest = await out.nearestClause(SCHEME_ANCHOR_CLAUSE_KEYS[scheme], onDate);
    if (!nearest) {
      // No edition of the scheme's rules is held at all.
      out.text(`This pack does not hold ${SCHEME_NAMES[scheme]}'s rules as in force on ${formatDate(onDate)}.`);
      continue;
    }
    const anchor = nearest.clause;
    firstDate ??= onDate;
    anySchemeLine = true;
    if (!standingPrinted) {
      out.text(SCHEME_STANDING_SENTENCE);
      standingPrinted = true;
    }
    // The date the statements are read for: the payment date, or the nearest edition's own date.
    const readOn: IsoDate = nearest.relation === "in_force" ? onDate : anchor.effective_from;
    if (nearest.relation !== "in_force") {
      out.text(NEAREST_VERSION_FALLBACK(SCHEME_NAMES[scheme], onDate, anchor.effective_from), { clauseKeys: [anchor.clause_key] });
    }
    if (anchor.coverage === "selected_sections") {
      out.text(
        `This pack holds selected sections of ${SCHEME_NAMES[scheme]}'s rules, edition dated ${formatDate(anchor.effective_from)}, on how unauthorised payments are handled. It does not hold the full rules.`,
        { clauseKeys: [anchor.clause_key] },
      );
    }
    for (const key of keys) await out.statement(key, readOn, cardIds);
  }
  if (anySchemeLine && firstDate) await out.statement(CARD_LOSS_SHARING_STATEMENT_KEY, firstDate);
}

/** The institution's response (Phase 7), from its letters only. */
function responseLine(out: SectionWriter, input: SectionInput): void {
  const response = factValue(input, "card_dispute_response");
  const ids = evidenceFor(input, "card_dispute_response");
  if (response?.status === "raised") {
    out.text(`The institution's letter states that it raised a dispute${response.date ? ` on ${formatDate(response.date)}` : ""}.`, { evidenceIds: ids });
  } else if (response?.status === "declined") {
    out.text(
      response.reasonStated
        ? `The institution's letter states that it did not raise a dispute because '${response.reasonStated}'.`
        : "The institution's letter states that it did not raise a dispute.",
      { evidenceIds: ids },
    );
  } else {
    out.text("The institution's letters do not say whether it raised a dispute.");
  }
}

export const buildAccountAccessSequence: SectionBuilder = buildSequence;
