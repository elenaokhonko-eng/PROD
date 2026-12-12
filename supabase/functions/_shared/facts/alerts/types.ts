// U-27 (requirements 15.13): alert screenshots read by transcription and code. The model only copies; code decides.

export const ALERT_SOURCE_KINDS = ["sms_screenshot", "email_screenshot", "app_notification"] as const;
export type AlertSourceKind = (typeof ALERT_SOURCE_KINDS)[number];

/** U-27.7, part 1: what the model copies, one entry for each message or email on a page. */
export interface TranscribedEntry {
  page: number;
  order: number;
  source_kind: AlertSourceKind;
  /** false where the message is cut off at an edge of the screenshot. */
  complete: boolean;
  sender: string;
  /** Email only; "" otherwise. */
  subject: string;
  /** Email only: the sent date as the header shows it; "" otherwise. */
  sent_line: string;
  /** SMS only: the phone's own date line above the message. Stored; never the institution's time. */
  phone_time_line: string;
  /** The message, word for word, with a code as [code], a card number as its last four digits, an identity number as [id]. */
  text: string;
  redacted: boolean;
}

/** One page's transcription. ok is false where the page could not be transcribed. */
export interface PageReading {
  page: number;
  ok: boolean;
  entries: TranscribedEntry[];
}

export const ALERT_KINDS = [
  "payment_alert",
  "transaction_limit_change",
  "token_setup_code_sent",
  "digital_token_activated",
  "token_cooling_notice",
  "card_added_to_wallet",
  "card_multiple_transactions_notice",
  "card_blocked",
  "alert_sent",
] as const;
export type AlertKind = (typeof ALERT_KINDS)[number];

/** in_message: the institution's time is in the words; none: the words hold none; unreadable: they hold one code cannot read. */
export type TimeSource = "in_message" | "none" | "unreadable";

/** U-27.7, part 2: what code fills in from the copied words. Amounts and limits stay as written. */
export interface AlertFields {
  kind: AlertKind;
  /** Which pattern matched, so a result can be traced; "general" where none did. */
  template: string;
  channel: "paynow" | "card" | "transfer" | null;
  amount: string | null;
  currency: string | null;
  event_day: number | null;
  event_month: number | null;
  event_time: string | null;
  timezone: string | null;
  time_source: TimeSource;
  account_ending: string | null;
  card_ending: string | null;
  counterparty: string | null;
  counterparty_ref_ending: string | null;
  limit_scope: "own_bank" | "other_banks" | null;
  previous_limit: string | null;
  new_limit: string | null;
  wallet: string | null;
  cooling_hours: number | null;
  reference: string | null;
}

export type AlertEntry = TranscribedEntry & AlertFields & {
  /** The institution's date and time, with the year from the case's statements; null where the message holds no time. */
  event_at: string | null;
};

export type AlertFileUnusedReason = "page_not_transcribed" | "time_unreadable" | "no_year" | "entry_refused";

export interface AlertFileReading {
  used: boolean;
  reason: AlertFileUnusedReason | null;
  /** Complete messages, after stitching: timed ones by the institution's time, then those with no time. */
  entries: AlertEntry[];
  cut_off: number;
  no_time: number;
  /** Payment alerts with no time of their own (a card alert, for one): counted for the count-only E-1 (12 Dec). */
  payment_alerts_no_time: number;
  stitched: number;
  by_kind: Partial<Record<AlertKind, number>>;
  /** Recorded only; nothing prints from it (15.13, "What prints"). */
  statement_check: { alerts: number; payments: number; agree: boolean } | null;
}
