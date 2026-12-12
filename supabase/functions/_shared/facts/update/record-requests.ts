// U-26, the records requests by kind of account (requirements 15.9 and 15.10 (d), (e), (g); Elena, 8 Dec 2026).
// The eleven requests are W-13b, approved by Elena, 30 Nov 2026, 15:25 (requirement U-22), word for word. Which apply
// is fixed by the mapping Elena approved (15.10(g)); the letter lists only those, the sentences unchanged (15.10(d)).
//
// Plain TypeScript for Deno and Node: relative imports with .ts extensions, no npm imports.

import type { AccountType, Instrument } from "../keys.ts";

export const RECORD_REQUESTS: readonly string[] = [
  "Logins: for each login, the date and time, the device ID, the IP address, whether it was through your app or a browser, and how it was authenticated (digital token, one-time password or another way).",
  "Devices: for each device ID, the type of device, whether it is an installation of your app or a browser, and when it was first registered on my account.",
  "Digital token: each activation or registration, with the date and time, the device ID, how it was verified, whether Singpass Face Verification was carried out, and where any activation code was sent.",
  "Changes to my account: each payee added, transaction limit changed, notification setting changed and contact detail changed, with the date and time, the device ID and how it was authorised.",
  "Alerts and codes: each alert, one-time code and approval request you sent, with the date and time, what it was about, how it was sent, and the phone number, email address or device it went to. Also the amount above which you sent me payment alerts at the time.",
  "Payments from my account: for each disputed payment, the date and time, the device ID, the IP address, whether it was through your app or a browser, how it was authenticated and the result.",
  "Card payments: for each disputed card payment, the date and time, the merchant, how the card details were entered, the authentication used (for example 3-D Secure with a one-time code or a digital token), the result, where any code was sent, and the device or token that approved it. For any card added to a mobile wallet: when, on which device, how it was verified and when it was removed.",
  "Holds and blocks: whether any of the disputed payments was held, declined or flagged for review, and the date and time access to my account or card was blocked.",
  "My report: the date and time you recorded my report of the disputed payments, and how I made it.",
  "The balance of my account immediately before the first disputed payment.",
  "The meaning of each column and code in the records you provide, and whether the records are complete for the dates above.",
];

/** The kinds of account of 15.10(g). A card in a mobile wallet has the card's requests; the wallet part is in request 7. */
export const ACCOUNT_KINDS = ["bank_account", "card", "card_in_wallet", "ewallet"] as const;
export type AccountKind = (typeof ACCOUNT_KINDS)[number];

const ALL: readonly AccountKind[] = ACCOUNT_KINDS;
/** 15.10(g), by request in the order above. 15.10(e): no digital token row for an e-wallet. */
export const REQUEST_KINDS: ReadonlyArray<readonly AccountKind[]> = [
  ALL, // Logins
  ALL, // Devices
  ["bank_account", "card", "card_in_wallet"], // Digital token
  ALL, // Changes to my account
  ALL, // Alerts and codes
  ["bank_account", "ewallet"], // Payments from my account
  ["card", "card_in_wallet"], // Card payments, with its wallet part
  ALL, // Holds and blocks
  ALL, // My report
  ["bank_account", "ewallet"], // The balance
  ALL, // The meaning of each column and code
];

const BY_INSTRUMENT: Partial<Record<Instrument, AccountKind>> = { account_transfer: "bank_account", sg_card: "card", ewallet: "ewallet" };
const BY_ACCOUNT_TYPE: Partial<Record<AccountType, AccountKind>> = {
  savings_or_current: "bank_account",
  debit_card: "card",
  credit_card: "card",
  ewallet: "ewallet",
};

/**
 * The kinds of account the disputed payments were made from: each payment's instrument, and, only where a payment's
 * instrument is not known, the case's account types. An account no payment was made from is not a kind of the case.
 */
export function accountKindsOf(
  payments: ReadonlyArray<{ instrument: Instrument | string | null }>,
  accountTypes: ReadonlyArray<AccountType | string>,
): Set<AccountKind> {
  const kinds = new Set<AccountKind>();
  let unknown = false;
  for (const p of payments) {
    const kind = p.instrument ? BY_INSTRUMENT[p.instrument as Instrument] : undefined;
    if (kind) kinds.add(kind);
    else unknown = true;
  }
  if (unknown) for (const t of accountTypes) { const kind = BY_ACCOUNT_TYPE[t as AccountType]; if (kind) kinds.add(kind); }
  return kinds;
}

/** The requests that apply to any of the kinds, in the letter's order; every request where no kind is known. */
export function requestsFor(kinds: ReadonlySet<AccountKind>): string[] {
  if (!kinds.size) return [...RECORD_REQUESTS];
  return RECORD_REQUESTS.filter((_, i) => REQUEST_KINDS[i].some((k) => kinds.has(k)));
}
