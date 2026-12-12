// U-27.1, U-27.2 and U-27.7 (requirements 15.13): the model step copies, and does nothing else. One call for each page,
// a fixed schema, reasoning at the lowest setting the model allows.

import { ALERT_SOURCE_KINDS, type PageReading, type TranscribedEntry } from "./types.ts";

/**
 * U-27.2, recorded 9 Dec: gemini-3.8-flash has no "off" or "minimal" thinking setting; "low" is its lowest. Temperature
 * is ignored by Gemini 3.6 and later, so none is sent. The ten-read proof prints both values.
 */
export const ALERT_TRANSCRIPTION_MODEL = "gemini-3.8-flash";
export const ALERT_TRANSCRIPTION_THINKING_LEVEL = "low";
const MAX_OUTPUT_TOKENS = 8_192;

const FIELDS = ["page", "order", "source_kind", "complete", "sender", "subject", "sent_line", "phone_time_line", "text", "redacted"] as const;

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    entries: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          page: { type: "INTEGER" },
          order: { type: "INTEGER" },
          source_kind: { type: "STRING", enum: [...ALERT_SOURCE_KINDS] },
          complete: { type: "BOOLEAN" },
          sender: { type: "STRING" },
          subject: { type: "STRING" },
          sent_line: { type: "STRING" },
          phone_time_line: { type: "STRING" },
          text: { type: "STRING" },
          redacted: { type: "BOOLEAN" },
        },
        required: [...FIELDS],
      },
    },
  },
  required: ["entries"],
} as const;

export function alertTranscriptionPrompt(page: number): string {
  return `This is page ${page} of a file of screenshots of alert messages sent by a bank.
Copy every message or email on this page, word for word, as one entry each, from the top of the page down.
Do not classify, summarise, correct, sort or remove anything. Two messages with the same words are two entries.
For each entry:
- page: ${page}. order: 1 for the message at the top of the page, then 2, 3 and so on.
- source_kind: sms_screenshot, email_screenshot or app_notification, from what the page shows.
- complete: false where the message is cut off at the top or the bottom edge of the screenshot; true otherwise.
- sender: the sender's name or address as shown.
- subject and sent_line: for an email, its subject line and the sent date as its header shows them; "" otherwise.
- phone_time_line: for an SMS, the phone's own date line directly above the message, word for word, where the screenshot shows one; "" otherwise.
- text: the message, word for word, with these redactions: write a one-time code as [code], never its digits; write a full card number as its last four digits only; write an identity number as [id].
- redacted: true where you made any of those redactions; false otherwise.
Leave out the phone's status bar: its clock, battery and signal. Return only the JSON.`;
}

/** The request for one page. The setting sits beside the model's name above; a test checks the request carries it. */
export function alertTranscriptionRequest(args: { base64: string; mimeType: string; page: number }) {
  return {
    contents: [{ role: "user", parts: [{ text: alertTranscriptionPrompt(args.page) }, { inline_data: { mime_type: args.mimeType, data: args.base64 } }] }],
    generationConfig: {
      response_mime_type: "application/json",
      response_schema: RESPONSE_SCHEMA,
      max_output_tokens: MAX_OUTPUT_TOKENS,
      thinking_config: { thinking_level: ALERT_TRANSCRIPTION_THINKING_LEVEL },
    },
  };
}

const isText = (v: unknown): v is string => typeof v === "string";

/** The page's answer, taken as copied; anything short of the fixed schema means the page was not transcribed. */
export function parseAlertTranscription(raw: string, page: number): PageReading {
  const failed: PageReading = { page, ok: false, entries: [] };
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return failed;
  }
  const list = (json as { entries?: unknown })?.entries;
  if (!Array.isArray(list)) return failed;
  const entries: TranscribedEntry[] = [];
  const orders = new Set<number>();
  for (const item of list) {
    const e = (item ?? {}) as Record<string, unknown>;
    const ok = e.page === page &&
      Number.isInteger(e.order) && (e.order as number) > 0 && !orders.has(e.order as number) &&
      (ALERT_SOURCE_KINDS as readonly unknown[]).includes(e.source_kind) &&
      typeof e.complete === "boolean" && typeof e.redacted === "boolean" &&
      isText(e.sender) && isText(e.subject) && isText(e.sent_line) && isText(e.phone_time_line) && isText(e.text);
    if (!ok) return failed;
    orders.add(e.order as number);
    entries.push(Object.fromEntries(FIELDS.map((f) => [f, e[f]])) as unknown as TranscribedEntry);
  }
  return { page, ok: true, entries };
}

export interface TranscribeOptions {
  /** Calls at a time; 3 by default, as the upload reader runs. */
  concurrency?: number;
  /** A pause before each batch of calls after the first (the proof of 12 Dec: calls refused when sent close together). */
  gapMs?: number;
  /** Told of each page not transcribed and why: the call's error message, or a broken answer. */
  onFailure?: (page: number, reason: string) => void;
  sleep?: (ms: number) => Promise<void>;
}

/**
 * U-27.1: one call for each page, three at a time unless told otherwise. `call` sends one request and returns the
 * model's text. A call that fails leaves its page not transcribed; whole or nothing (file.ts) then decides for the file.
 */
export async function transcribeAlertPages(
  pagesBase64: readonly string[],
  mimeType: string,
  call: (body: ReturnType<typeof alertTranscriptionRequest>) => Promise<string>,
  options: TranscribeOptions = {},
): Promise<PageReading[]> {
  const concurrency = Math.max(1, options.concurrency ?? 3);
  const gapMs = options.gapMs ?? 0;
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const out: PageReading[] = new Array(pagesBase64.length);
  for (let start = 0; start < pagesBase64.length; start += concurrency) {
    if (start > 0 && gapMs > 0) await sleep(gapMs);
    await Promise.all(pagesBase64.slice(start, start + concurrency).map(async (base64, i) => {
      const page = start + i + 1;
      try {
        out[page - 1] = parseAlertTranscription(await call(alertTranscriptionRequest({ base64, mimeType, page })), page);
        if (!out[page - 1].ok) options.onFailure?.(page, "answer not in the fixed schema");
      } catch (error) {
        out[page - 1] = { page, ok: false, entries: [] };
        options.onFailure?.(page, error instanceof Error ? error.message : String(error));
      }
    }));
  }
  return out;
}
