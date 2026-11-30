// Dates that may not fit together (requirements 12.19 and 12.24, Elena, 29 Nov 2026). A pair that can be true is only
// put to the person to confirm; nothing says it is wrong. A pair that cannot be true, or a date in the future, has to
// be corrected. The system changes no date. Every sentence here is the wording Elena accepted on 29 Nov 2026.

import { formatDate } from "./display.ts";
import type { BankReply, FactKey, ReportedEvent, Transaction } from "./keys.ts";

export const CONFIRMED_DATES = "confirmed_dates";

export interface DateCheck {
  pair: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  /** Holds the dates compared, so a tick no longer counts once any of them changes. */
  key: string;
  sentence: string;
  confirmable: boolean;
  factKeys: FactKey[];
}

type Facts = Partial<Record<FactKey, { value: unknown; label: string }>>;

const day = (iso: string) => formatDate(iso)!;

/** `today` is the date in Singapore, as YYYY-MM-DD. Dates on the same day are neither before nor after each other. */
export function dateChecks(facts: Facts, today: string): DateCheck[] {
  const stated = <T>(key: FactKey): T | null => {
    const fact = facts[key];
    return fact && (fact.label === "confirmed" || fact.label === "claimant_only") ? (fact.value as T) : null;
  };
  const eventDate = (key: FactKey) => {
    const event = stated<ReportedEvent>(key);
    return event?.value === "yes" ? event.date ?? null : null;
  };
  const paid = (stated<Transaction[]>("transactions") ?? []).map((t) => t.date).filter((d): d is string => Boolean(d)).sort();
  const first = paid[0] ?? null;
  const last = paid[paid.length - 1] ?? null;
  const discovered = stated<string>("date_discovered");
  const bankTold = eventDate("reported_to_bank");
  const police = eventDate("reported_to_police");
  const complaint = eventDate("written_complaint_sent");
  const fidrec = eventDate("fidrec_filed");
  const reply = stated<BankReply>("bank_reply");
  const replied = reply && reply.status !== "none" && reply.status !== "not_final" ? reply.date ?? null : null;

  const checks: DateCheck[] = [];
  const add = (pair: DateCheck["pair"], dates: string[], factKeys: FactKey[], sentence: string) =>
    checks.push({ pair, key: `${pair}:${dates.join(",")}`, sentence, confirmable: [1, 2, 3, 6].includes(pair), factKeys });

  const payments = first && last ? `Your payments are dated ${first === last ? day(first) : `${day(first)} to ${day(last)}`}.` : "";
  for (const [pair, date, key, told] of [
    [1, discovered, "date_discovered", "you found out"],
    [2, bankTold, "reported_to_bank", "you told your bank"],
    [3, police, "reported_to_police", "you reported to the police"],
  ] as const) {
    if (date && last && last > date) {
      add(pair, [first!, last, date], ["transactions", key], `${payments} You told us ${told} on ${day(date)}. Please confirm the dates.`);
    }
  }
  if (discovered && bankTold && discovered > bankTold) {
    add(4, [discovered, bankTold], ["date_discovered", "reported_to_bank"],
      `You told us you found out on ${day(discovered)}, but told your bank on ${day(bankTold)}. Please correct one of these dates.`);
  }
  if (replied && bankTold && replied < bankTold) {
    add(5, [replied, bankTold], ["bank_reply", "reported_to_bank"],
      `Your bank's reply is dated ${day(replied)}, before you told your bank on ${day(bankTold)}. Please correct one of these dates.`);
  }
  if (complaint && first && complaint < first) {
    add(6, [complaint, first], ["written_complaint_sent", "transactions"],
      `You told us you sent a written complaint on ${day(complaint)}. Your first payment is dated ${day(first)}. Please check the dates.`);
  }
  if (fidrec && complaint && fidrec < complaint) {
    add(7, [fidrec, complaint], ["fidrec_filed", "written_complaint_sent"],
      `Your FIDReC filing is dated ${day(fidrec)}, before your written complaint on ${day(complaint)}. Please correct one of these dates.`);
  }
  for (const [key, date] of [
    ["transactions", last],
    ["date_discovered", discovered],
    ["reported_to_bank", bankTold],
    ["reported_to_police", police],
    ["written_complaint_sent", complaint],
    ["fidrec_filed", fidrec],
    ["bank_reply", replied],
  ] as const) {
    if (date && date > today) add(8, [key, date], [key], `${day(date)} is in the future. Please correct it.`);
  }
  return checks;
}
