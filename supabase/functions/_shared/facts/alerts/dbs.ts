// U-27.3 and U-27.7 (requirements 15.13): the DBS pattern table. Each pattern is the message's fixed words; code takes
// the fields from the words around them. Nothing here is worked out by a model.

import type { AlertFields, AlertSourceKind } from "./types.ts";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const AMOUNT = "(\\d[\\d,]*(?:\\.\\d{2})?)";
const HOTLINE = "If unauthorised, call DBS hotline\\.";
const APOS = "['’]";

/** "02 Oct 10:02 SGT", "02 Oct 09:42 (SGT)" or "02/10 09:30". */
export function readDateTime(text: string): { day: number; month: number; time: string; timezone: string | null } | null {
  const named = /^(\d{1,2}) ([A-Za-z]{3}) ([01]\d|2[0-3]):([0-5]\d)(?: \(?(SGT)\)?)?$/.exec(text.trim());
  if (named) {
    const month = MONTHS.indexOf(named[2].toLowerCase()) + 1;
    const day = Number(named[1]);
    if (month < 1 || day < 1 || day > 31) return null;
    return { day, month, time: `${named[3]}:${named[4]}`, timezone: named[5] ?? null };
  }
  const numeric = /^(\d{1,2})\/(\d{1,2}) ([01]\d|2[0-3]):([0-5]\d)$/.exec(text.trim());
  if (numeric) {
    const day = Number(numeric[1]);
    const month = Number(numeric[2]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    return { day, month, time: `${numeric[3]}:${numeric[4]}`, timezone: null };
  }
  return null;
}

const DATE_IN_TEXT = /\b(\d{1,2} [A-Za-z]{3} \d{2}:\d{2}(?: \(?SGT\)?)?|\d{1,2}\/\d{1,2} \d{2}:\d{2})\b/;
const TIME_OF_DAY = /\b\d{1,2}[:.]\d{2}\b/;

const blank = (): AlertFields => ({
  kind: "alert_sent", template: "general", channel: null, amount: null, currency: null,
  event_day: null, event_month: null, event_time: null, timezone: null, time_source: "none",
  account_ending: null, card_ending: null, counterparty: null, counterparty_ref_ending: null,
  limit_scope: null, previous_limit: null, new_limit: null, wallet: null, cooling_hours: null, reference: null,
});

/** The fields of a date written in a message; "unreadable" where the words hold one that code cannot read. */
function dated(fields: AlertFields, written: string | null): AlertFields {
  if (written === null) return { ...fields, time_source: "none" };
  const d = readDateTime(written);
  if (!d) return { ...fields, time_source: "unreadable" };
  return { ...fields, event_day: d.day, event_month: d.month, event_time: d.time, timezone: d.timezone, time_source: "in_message" };
}

const squash = (s: string) => s.replace(/\s+/g, " ").trim();
const withoutPrefix = (s: string) => s.replace(/^(?:Fr DBS:|DBS:|<DBS>)\s*/i, "");

type Rule = { template: string; re: RegExp; fill: (m: RegExpExecArray) => { fields: Partial<AlertFields>; date: string | null } };

// The fixed words of 15.13's table, numbered as there.
const RULES: Rule[] = [
  {
    template: "dbs-1-paynow",
    re: new RegExp(`^Successful PayNow: S\\$${AMOUNT} from A/C ending (\\d{4}) to (.+?) \\(UEN ending (\\w+)\\), (.+?) SGT\\. ${HOTLINE}$`),
    fill: (m) => ({
      fields: { kind: "payment_alert", channel: "paynow", amount: m[1], currency: "S$", account_ending: m[2], counterparty: m[3], counterparty_ref_ending: m[4] },
      date: `${m[5]} SGT`,
    }),
  },
  {
    template: "dbs-2-card",
    re: new RegExp(`^A card txn of (S\\$|[A-Z]{3}) ?${AMOUNT} from DBS/POSB card was completed\\. ${HOTLINE}$`),
    fill: (m) => ({ fields: { kind: "payment_alert", channel: "card", currency: m[1], amount: m[2] }, date: null }),
  },
  {
    template: "dbs-3-limit-own",
    re: new RegExp(`^You${APOS}ve increased your DBS/POSB transfer limit to S\\$${AMOUNT} on (.+?)\\. ${HOTLINE}$`),
    fill: (m) => ({ fields: { kind: "transaction_limit_change", limit_scope: "own_bank", new_limit: m[1], currency: "S$" }, date: m[2] }),
  },
  {
    template: "dbs-4-limit-other",
    re: new RegExp(`^You${APOS}ve increased your other bank${APOS}s daily limit to S\\$${AMOUNT} on (.+?)\\. ${HOTLINE}$`),
    fill: (m) => ({ fields: { kind: "transaction_limit_change", limit_scope: "other_banks", new_limit: m[1], currency: "S$" }, date: m[2] }),
  },
  {
    template: "dbs-6-token-code",
    re: new RegExp(`^ALERT: DO NOT share this OTP with anyone\\. You${APOS}re setting up your DBS digital token which can be used to approve online transactions such as payments and transfers, adding a new payee and updating your contact details\\. ${HOTLINE} To proceed, enter \\[code\\]\\. (.+)$`),
    fill: (m) => ({ fields: { kind: "token_setup_code_sent" }, date: m[1] }),
  },
  {
    template: "dbs-7-token-set-up",
    re: new RegExp(`^You${APOS}ve set up your digital token on (.+?)\\. As a safety precaution, high risk transactions can only be done in (\\d+) hours\\. ${HOTLINE}$`),
    fill: (m) => ({ fields: { kind: "digital_token_activated", cooling_hours: Number(m[2]) }, date: m[1] }),
  },
  {
    template: "dbs-8-token-cooling",
    re: new RegExp(`^As a safety precaution, your digital token set up at (.+?) can only be used for high risk transactions in (\\d+) hours\\. ${HOTLINE}$`),
    fill: (m) => ({ fields: { kind: "token_cooling_notice", cooling_hours: Number(m[2]) }, date: m[1] }),
  },
  {
    template: "dbs-9-wallet",
    re: new RegExp(`^You${APOS}ve successfully added your DBS/POSB card ending (\\d{4}) to (.+?) to pay using the mobile wallet\\. ${HOTLINE}$`),
    fill: (m) => ({ fields: { kind: "card_added_to_wallet", card_ending: m[1], wallet: m[2] }, date: null }),
  },
  {
    template: "dbs-10-multiple",
    re: /^Your DBS\/POSB Card ending (\d{4}) was used for multiple transactions today\. If it is unauthorised, please call DBS hotline\.$/,
    fill: (m) => ({ fields: { kind: "card_multiple_transactions_notice", card_ending: m[1] }, date: null }),
  },
  {
    template: "dbs-11-blocked",
    re: /^Dear Customer, for security reasons, your card number ending (\d{4}) has been blocked from use\. Please call DBS hotline immediately\.$/,
    fill: (m) => ({ fields: { kind: "card_blocked", card_ending: m[1] }, date: null }),
  },
  {
    template: "dbs-11-blocked",
    re: /^Dear Customer, our attempts to call you were unsuccessful\. For security reasons, your card number ending (\d{4}) has been blocked\. Please call DBS hotline\.$/,
    fill: (m) => ({ fields: { kind: "card_blocked", card_ending: m[1] }, date: null }),
  },
];

/** Pattern 5: the emailed limit alert, by its subject and labelled lines. */
function limitEmail(subject: string, text: string): AlertFields | null {
  if (squash(subject) !== "digibank Alert - Successful limit update") return null;
  const line = (label: string) => new RegExp(`^${label}\\s*(.+?)\\s*$`, "m").exec(text)?.[1] ?? null;
  const scope = /You['’]ve successfully updated your limit for (Intrabank|Interbank) payments\./.exec(text)?.[1];
  if (!scope) return null;
  const money = (s: string | null) => (s ? new RegExp(`^S\\$${AMOUNT}$`).exec(s)?.[1] ?? null : null);
  return dated({
    ...blank(),
    kind: "transaction_limit_change",
    template: "dbs-5-limit-email",
    limit_scope: scope === "Intrabank" ? "own_bank" : "other_banks",
    previous_limit: money(line("Previous Limit:")),
    new_limit: money(line("New Limit:")),
    currency: "S$",
    reference: line("Transaction Ref:"),
  }, line("Date and Time:"));
}

/** The fields of one complete DBS message. */
export function readDbsMessage(entry: { source_kind: AlertSourceKind; text: string; subject: string; sent_line: string }): AlertFields {
  if (entry.source_kind === "email_screenshot") {
    const email = limitEmail(entry.subject, entry.text);
    if (email) return email;
  }
  const body = withoutPrefix(squash(entry.text));
  for (const rule of RULES) {
    const m = rule.re.exec(body);
    if (!m) continue;
    const { fields, date } = rule.fill(m);
    return dated({ ...blank(), ...fields, template: rule.template }, date);
  }
  // General rule: a complete message that matches no pattern and holds a date and a time is "alert sent", with its time.
  const found = DATE_IN_TEXT.exec(body);
  if (found) return dated(blank(), found[1]);
  return { ...blank(), time_source: TIME_OF_DAY.test(body) ? "unreadable" : "none" };
}
