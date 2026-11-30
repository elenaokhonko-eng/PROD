// Devices in the institution's record (requirements 15.5, U-14 to U-18): what the records show, and nothing worked out
// from it. A device's type comes only from a record that gives one, never from the look of its ID. The sentences that
// state any of this (approvals Part 7, D-1 to D-5) are not approved, so nothing prints from here yet.
//
// Left open on purpose, for Elena:
// - whether activations a few minutes apart in the record and in an alert are one or two (they are held apart);
// - which alert or approval request belongs to a first login (only the entries that name the device ID are listed).
//
// Plain TypeScript for Deno and Node: relative imports with .ts extensions, no npm imports.

import type { AccessEvent, AccessEventKind, CardAuthEvent, SectionInput } from "./contract.ts";

// ---------------------------------------------------------------------------------------------------------------
// U-20, wording approvals W-7a (Elena, 30 November 2026, 14:11 and 14:14)
// ---------------------------------------------------------------------------------------------------------------

export const DEVICE_TYPE_NOT_STATED = (n: number) => `Device ${n}, type not stated in the record`;
/** Only where an uploaded document from the institution shows that it declined to give the type. */
export const DEVICE_TYPE_NOT_DISCLOSED = (n: number) => `Device ${n}, type not disclosed by the institution`;

export interface DeviceName {
  words: string;
  /** The document the words rest on, beyond the record itself. */
  evidenceIds: string[];
}

/**
 * What a line prints under "Device": the record's own type; for a device the record never describes, its number; null
 * otherwise. Each distinct reference is numbered in the order it first appears, from the same events wherever it is
 * asked, so a device keeps its number throughout the pack.
 */
export function deviceNaming(input: SectionInput): (deviceRef: string | null, deviceLabel: string | null) => DeviceName | null {
  const usable = <T>(fact: { value: unknown; label: string } | undefined) =>
    (fact && (fact.label === "confirmed" || fact.label === "claimant_only") && Array.isArray(fact.value) ? fact.value : []) as T[];
  const events: Array<{ timestamp: string | null; deviceRef: string | null; deviceLabel: string | null }> = [
    ...usable<AccessEvent>(input.facts.access_events),
    ...(input.alertEvents ?? []),
    ...usable<CardAuthEvent>(input.facts.card_auth_events),
  ];
  // By time; an event with no time keeps its place after the timed ones.
  const ordered = [...events].sort((a, b) => (a.timestamp ?? "9999").localeCompare(b.timestamp ?? "9999"));
  const numbers = new Map<string, number>();
  for (const e of ordered) if (e.deviceRef && !numbers.has(e.deviceRef)) numbers.set(e.deviceRef, numbers.size + 1);
  const described = new Set(events.filter((e) => e.deviceRef && e.deviceLabel).map((e) => e.deviceRef!));
  const declined = input.deviceTypeDeclined ?? [];
  return (deviceRef, deviceLabel) => {
    if (deviceLabel) return { words: deviceLabel, evidenceIds: [] };
    const n = deviceRef && !described.has(deviceRef) ? numbers.get(deviceRef) : undefined;
    if (n === undefined) return null;
    return declined.length ? { words: DEVICE_TYPE_NOT_DISCLOSED(n), evidenceIds: [...declined] } : { words: DEVICE_TYPE_NOT_STATED(n), evidenceIds: [] };
  };
}

export interface Period {
  first: string;
  last: string;
}

export interface Counted {
  deviceRefs: string[];
  ipAddresses: string[];
  /** Null where any entry it covers has no time. */
  period: Period | null;
}

export interface DeviceFacts extends Counted {
  /** The same, over the record's logins only (sentence D-1 speaks of logins; U-14 of the record). */
  logins: Counted;
  /** The types the record gives for each device ID, in its own words. Empty where it gives none. */
  types: Array<{ deviceRef: string; labels: string[] }>;
  activations: { record: Array<string | null>; alerts: Array<string | null>; recordWithoutDeviceRef: number };
  /** Device IDs that no token activation in the record names. */
  deviceRefsWithoutActivation: string[];
  firstLogins: Array<{ deviceRef: string; at: string | null; alertsNamingIt: Array<string | null> }>;
  /** False only where neither the record nor the alerts hold any alert or one-time code entry. */
  anyAlertOrCodeEntry: boolean;
}

const LOGINS: readonly AccessEventKind[] = ["login", "new_device_login"];
const ALERTS: readonly AccessEventKind[] = ["alert_sent", "otp_sent"];

const distinct = (values: ReadonlyArray<string | null>) => [...new Set(values.filter((v): v is string => Boolean(v)))];
const times = (events: readonly AccessEvent[]) => events.map((e) => e.timestamp).sort((a, b) => (a ?? "").localeCompare(b ?? ""));

function periodOf(events: readonly AccessEvent[]): Period | null {
  const all = times(events);
  return all.length && all.every(Boolean) ? { first: all[0]!, last: all[all.length - 1]! } : null;
}

function counted(events: readonly AccessEvent[]): Counted {
  const named = events.filter((e) => e.deviceRef || e.ip);
  // In the order of the record's times, so the first named is the first seen.
  const ordered = [...named].sort((a, b) => (a.timestamp ?? "").localeCompare(b.timestamp ?? ""));
  return {
    deviceRefs: distinct(ordered.map((e) => e.deviceRef)).sort(),
    ipAddresses: distinct(ordered.map((e) => e.ip)).sort(),
    period: periodOf(named),
  };
}

/** `record` is the institution's own record; `alerts` the entries of any alert screenshots. Null with no record. */
export function deviceFacts(record: readonly AccessEvent[], alerts: readonly AccessEvent[]): DeviceFacts | null {
  if (!record.length) return null;
  const all = counted(record);
  const logins = record.filter((e) => LOGINS.includes(e.kind));
  const activations = record.filter((e) => e.kind === "token_activated");
  const activated = new Set(activations.map((e) => e.deviceRef));
  const everything = [...record, ...alerts];
  return {
    ...all,
    logins: counted(logins),
    types: all.deviceRefs.map((deviceRef) => ({
      deviceRef,
      labels: distinct(record.filter((e) => e.deviceRef === deviceRef).map((e) => e.deviceLabel)),
    })),
    activations: {
      record: times(activations),
      alerts: times(alerts.filter((e) => e.kind === "token_activated")),
      recordWithoutDeviceRef: activations.filter((e) => !e.deviceRef).length,
    },
    deviceRefsWithoutActivation: all.deviceRefs.filter((ref) => !activated.has(ref)),
    firstLogins: distinct(logins.map((e) => e.deviceRef)).sort().map((deviceRef) => {
      const own = times(logins.filter((e) => e.deviceRef === deviceRef));
      return {
        deviceRef,
        at: own.every(Boolean) ? own[0] : null,
        alertsNamingIt: times(everything.filter((e) => ALERTS.includes(e.kind) && e.deviceRef === deviceRef)),
      };
    }),
    anyAlertOrCodeEntry: everything.some((e) => ALERTS.includes(e.kind)),
  };
}
