// U-26: the parts of each records request (requirement 15.15 step 3; Q3, approved by Elena on 13 Dec 2026).
// `words` is cut word for word from the request in RECORD_REQUESTS (W-13b); `short` is the name the screens (R-9, R-10)
// and the pack show. 51 parts were approved, with 5.1 split into three: 53 in all.
//
// Plain TypeScript for Deno and Node: relative imports with .ts extensions, no npm imports.

export interface RecordPart {
  /** "request.part", both 1-based. */
  id: string;
  request: number;
  words: string;
  short: string;
}

const parts = (request: number, list: Array<[words: string, short: string]>): RecordPart[] =>
  list.map(([words, short], i) => ({ id: `${request}.${i + 1}`, request, words, short }));

export const RECORD_PARTS: readonly RecordPart[] = [
  ...parts(1, [
    ["the date and time", "Login times"],
    ["the device ID", "Login device IDs"],
    ["the IP address", "Login IP addresses"],
    ["whether it was through your app or a browser", "App or browser, for logins"],
    ["how it was authenticated", "How each login was authenticated"],
  ]),
  ...parts(2, [
    ["for each device ID", "Device IDs"],
    ["the type of device", "Type of each device"],
    ["whether it is an installation of your app or a browser", "App or browser, for each device"],
    ["when it was first registered on my account", "When each device was first registered"],
  ]),
  ...parts(3, [
    ["the date and time", "Token activation times"],
    ["the device ID", "Token device IDs"],
    ["how it was verified", "How the token was verified"],
    ["whether Singpass Face Verification was carried out", "Singpass Face Verification"],
    ["where any activation code was sent", "Where the activation code was sent"],
  ]),
  ...parts(4, [
    ["each payee added", "Payees added"],
    ["transaction limit changed", "Limit changes"],
    ["notification setting changed", "Notification setting changes"],
    ["contact detail changed", "Contact detail changes"],
    ["the date and time", "Times of the changes"],
    ["the device ID", "Device IDs for the changes"],
    ["how it was authorised", "How each change was authorised"],
  ]),
  ...parts(5, [
    ["each alert", "Alerts sent"],
    ["one-time code", "One-time codes sent"],
    ["approval request you sent", "Approval requests sent"],
    ["the date and time", "Times they were sent"],
    ["what it was about", "What each was about"],
    ["how it was sent", "How each was sent"],
    ["the phone number, email address or device it went to", "Where each was sent"],
    ["the amount above which you sent me payment alerts at the time", "Alert threshold"],
  ]),
  ...parts(6, [
    ["the date and time", "Payment times"],
    ["the device ID", "Payment device IDs"],
    ["the IP address", "Payment IP addresses"],
    ["whether it was through your app or a browser", "App or browser, for payments"],
    ["how it was authenticated", "How each payment was authenticated"],
    ["the result", "Result of each payment"],
  ]),
  ...parts(7, [
    ["the date and time", "Card payment times"],
    ["the merchant", "Merchants"],
    ["how the card details were entered", "How the card details were entered"],
    ["the authentication used", "Card authentication used"],
    ["the result", "Result of each card payment"],
    ["where any code was sent", "Where the card code was sent"],
    ["the device or token that approved it", "Device or token that approved it"],
    ["For any card added to a mobile wallet: when", "When the card was added to a wallet"],
    ["on which device", "Wallet device"],
    ["how it was verified", "How adding the card was verified"],
    ["when it was removed", "When the card was removed from the wallet"],
  ]),
  ...parts(8, [
    ["whether any of the disputed payments was held, declined or flagged for review", "Payments held, declined or flagged"],
    ["the date and time access to my account or card was blocked", "When access was blocked"],
  ]),
  ...parts(9, [
    ["the date and time you recorded my report of the disputed payments", "When the report was recorded"],
    ["how I made it", "How the report was made"],
  ]),
  ...parts(10, [
    ["The balance of my account immediately before the first disputed payment", "Balance before the first payment"],
  ]),
  ...parts(11, [
    ["The meaning of each column and code in the records you provide", "Meaning of columns and codes"],
    ["whether the records are complete for the dates above", "Whether the records are complete"],
  ]),
];
