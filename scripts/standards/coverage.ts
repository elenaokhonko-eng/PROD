// U-13 (requirements section 15.4, Elena, 30 Nov 2026): every clause and statement any section of the update can cite,
// for every date it can be read for, must be in the verified corpus. A pack is never reduced, so a gap is ours to
// close before release, not the customer's to read.
//
// The reads are the pack's own as-of reads. In the tests they run against the corpus the repository seeds (manifests,
// statement drafts and the recorded confirmations). Against an environment's database they are one read-only query.

import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

import {
  ALL_STATEMENT_KEYS,
  type ClauseProvider,
  CLAUSE_KEYS,
  type FakeCorpus,
  type FakeCorpusVersion,
  type IsoDate,
  NAMED_CLAUSE_KEYS,
} from "../../supabase/functions/_shared/facts/update/contract.ts"
import { SRF_TERM_CLAUSE_KEY } from "../../supabase/functions/_shared/facts/remedy.ts"
import { SCHEME_ANCHOR_CLAUSE_KEYS } from "../../supabase/functions/_shared/facts/rules/account-access-sequence.ts"
import { CARD_DISPUTE_RULE_CLAUSE_KEYS } from "../../supabase/functions/_shared/facts/rules/card-dispute-checks.ts"
import { EUPG_EXAMPLES_CLAUSE_KEY } from "../../supabase/functions/_shared/facts/rules/customer-fault-definitions.ts"
import { SECTION_8_CLAUSES, SECTION_8_FROM } from "../../supabase/functions/_shared/facts/rules/dispute-charges-checks.ts"
import { DUTY_TIME_CLAUSES, FRAUD_SURVEILLANCE_FROM } from "../../supabase/functions/_shared/facts/rules/duty-time-checks.ts"
import { INDUSTRY_PRACTICE_CLAUSE_KEYS } from "../../supabase/functions/_shared/facts/rules/industry-practice-checks.ts"
import { MAS_NOTICE_ROUTES } from "../../supabase/functions/_shared/facts/rules/mas-notice-checks.ts"
import { currentPlan } from "./confirm-run.ts"
import type { ConfirmationPlan } from "./confirmations.ts"
import { type Manifest, readManifest } from "./manifest.ts"
import { isTermRequestNotInUse, MANIFEST_DIR, readNotInUse, readStatements } from "./seeds.ts"

/**
 * The earliest event date checked: the day the SRF Guidelines and the amended E-Payments Guidelines took effect. An
 * assumption for Elena to confirm; the check takes another with --from.
 */
export const EARLIEST_EVENT_DATE: IsoDate = "2024-12-16"
const TERM_REQUESTS_DIR = "supabase/standards/seeds/term-requests"
const SCHEME_STATEMENTS_DIR = "supabase/standards/seeds/statements/schemes"

export interface Requirement {
  kind: "clause" | "statement"
  key: string
  /** Read for every date from here to the day of the check. Equal to it for a document read on the generation day. */
  from: IsoDate
}

export function readManifests(dir = MANIFEST_DIR): Array<{ file: string; manifest: Manifest }> {
  return readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((file) => ({ file, manifest: readManifest(join(dir, file)) }))
}

const documentOf = (clauseKey: string) => clauseKey.split("/")[0]

// Where the code reads a key only from a date.
const FLOORS: Record<string, IsoDate> = Object.fromEntries([
  ...Object.values(SECTION_8_CLAUSES).map((key) => [key, SECTION_8_FROM]),
  ...ALL_STATEMENT_KEYS.filter((k) => k.startsWith("eupg.section8.")).map((k) => [k, SECTION_8_FROM]),
  [DUTY_TIME_CLAUSES.fraudSurveillance.srf, FRAUD_SURVEILLANCE_FROM],
  [DUTY_TIME_CLAUSES.fraudSurveillance.eupg, FRAUD_SURVEILLANCE_FROM],
  // The footnote to the fraud surveillance duty.
  ["mas.srf/fn8", FRAUD_SURVEILLANCE_FROM],
  // The ABS release of 17 February 2025 is read only for a card added on or after it: nothing is printed before.
  [NAMED_CLAUSE_KEYS.absProvisioningVerification, "2025-02-17"],
  [NAMED_CLAUSE_KEYS.absProvisioningRemoval, "2025-02-17"],
])

// Requirements 15.11, accepted defect 1 (Elena, 8 Dec 2026): the card schemes are checked from their first editions
// held. An earlier card payment prints the approved lines of approvals Part 12. Earlier editions: right after the
// first release, when these dates go.
export const SCHEME_CHECKED_FROM: Readonly<Record<string, IsoDate>> = {
  "mastercard.chargeback_guide": "2025-05-13",
  "visa.core_rules": "2025-06-07",
}

// Requirements 15.11, accepted defect 2 (Elena, 8 Dec 2026): FSM-N13 and FSM-N14 are out of the first release. The
// payment institution route still reads FSM-N13; a payment service provider's pack prints no MAS notices section.
export const SET_ASIDE_FOR_FIRST_RELEASE: ReadonlySet<string> = new Set(["mas.fsm-n13"])

// Requirements 15.11, accepted defect 3 (Elena, 9 Dec 2026): OCBC's and UOB's own terms are set aside for the first
// release. A case against either bank prints a line saying their terms in force on the date are not held.
export const TERMS_SET_ASIDE_FOR_FIRST_RELEASE: ReadonlySet<string> = new Set(["ocbc", "uob"])

/** Banks whose own terms are checked from their first dated version held (Elena, 9 Dec 2026). */
export const BANKS_CHECKED_FROM_FIRST_HELD: ReadonlySet<string> = new Set(["dbs"])

// Read on the day the pack is generated, whatever the events' dates: FIDReC's Terms of Reference apply at filing.
const READ_AT_GENERATION: ReadonlySet<string> = new Set<string>(CLAUSE_KEYS.police_investigation)

/** Every clause key a section names in code. A test runs the sections and refuses a read that is not listed here. */
export function citableClauseKeys(): string[] {
  return [...new Set<string>([
    ...Object.values(CLAUSE_KEYS).flat(),
    ...Object.values(NAMED_CLAUSE_KEYS),
    ...Object.values(DUTY_TIME_CLAUSES).flatMap((pair) => [pair.srf, pair.eupg]).filter((k): k is NonNullable<typeof k> => Boolean(k)),
    ...Object.values(SECTION_8_CLAUSES),
    ...Object.values(SCHEME_ANCHOR_CLAUSE_KEYS),
    ...CARD_DISPUTE_RULE_CLAUSE_KEYS,
    EUPG_EXAMPLES_CLAUSE_KEY,
    // B-3a: the SRF remedy line reads the term from the clause itself (assemble.ts).
    SRF_TERM_CLAUSE_KEY,
    ...Object.values(INDUSTRY_PRACTICE_CLAUSE_KEYS),
    // A printed statement is cited by the clauses it rests on, so each is read too (card scheme drafts included).
    ...[...readStatements(), ...readStatements(SCHEME_STATEMENTS_DIR)].flatMap((s) => s.clause_keys),
    // Where a notice route names no clause, the notice itself is looked up by its key.
    ...Object.values(MAS_NOTICE_ROUTES).filter((route) => !route.customerInformationClause).map((route) => route.documents[0]),
  ])].filter((key): key is string => Boolean(key)).sort()
}

/**
 * The bank clauses the required term requests read: those the person who confirmed a request named, otherwise those
 * the request names. A request read by tags names none until it is confirmed (it is reported as unconfirmed).
 */
function termRequestClauseKeys(plan: { terms: Array<{ institution: string; product: string; purpose: string; clauseKeys?: string[] }> }): string[] {
  const confirmed = new Map(plan.terms.map((t) => [`${t.institution}/${t.product}/${t.purpose}`, t.clauseKeys ?? []]))
  return requiredTermRequests().flatMap((r) => {
    const named = confirmed.get(`${r.institution}/${r.product}/${r.purpose}`)
    if (named?.length) return named
    const selector = (r as { selector?: { clause_keys?: string[] } }).selector
    return selector?.clause_keys ?? []
  })
}

export function requirements(
  today: IsoDate,
  from: IsoDate = EARLIEST_EVENT_DATE,
  plan: { terms: Array<{ institution: string; product: string; purpose: string; clauseKeys?: string[] }> } = currentPlan(),
): Requirement[] {
  const manifests = readManifests()
  const anyDate = new Set(manifests.filter((m) => m.manifest.document.as_of_rule === "any_date").map((m) => m.manifest.document.document_key))
  const seeds = new Map(readStatements().map((s) => [s.statement_key, s]))
  const setAside = new Set((readNotInUse().statements ?? []).map((s) => s.statement_key))
  // Elena, 9 Dec 2026: a bank in BANKS_CHECKED_FROM_FIRST_HELD is checked from its first dated version held, as the card
  // schemes are. A document none of whose versions is dated gets no start date: none is assumed.
  const firstHeld = new Map<string, IsoDate>()
  for (const { manifest } of manifests) {
    const { document_key, institution } = manifest.document
    const date = manifest.version.effective_from
    if (!date || !institution || !BANKS_CHECKED_FROM_FIRST_HELD.has(institution)) continue
    if (!firstHeld.has(document_key) || date < firstHeld.get(document_key)!) firstHeld.set(document_key, date)
  }
  const start = (key: string, documents: string[]): IsoDate =>
    READ_AT_GENERATION.has(key) || (documents.length && documents.every((d) => anyDate.has(d)))
      ? today
      : [from, FLOORS[key], ...documents.map((d) => SCHEME_CHECKED_FROM[d] ?? firstHeld.get(d))]
        .filter((d): d is IsoDate => Boolean(d)).sort().at(-1)!
  return [
    ...[...new Set([...citableClauseKeys(), ...termRequestClauseKeys(plan)])].sort()
      .filter((key) => !SET_ASIDE_FOR_FIRST_RELEASE.has(documentOf(key)))
      .map((key): Requirement => ({ kind: "clause", key, from: start(key, [documentOf(key)]) })),
    // A statement the platform set aside (not-in-use.json) is read by no section, so it is not required.
    ...[...ALL_STATEMENT_KEYS].filter((key) => !setAside.has(key)).sort().map((key): Requirement => ({
      kind: "statement", key, from: start(key, (seeds.get(key)?.clause_keys ?? []).map(documentOf)),
    })),
  ]
}

/** Every bank term request the repository holds. */
export function termRequests(dir = TERM_REQUESTS_DIR): Array<{ institution: string; product: string; purpose: string; confirmed_by: string | null }> {
  return readdirSync(dir).filter((f) => f.endsWith(".json")).sort()
    .flatMap((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as Array<{ institution: string; product: string; purpose: string; confirmed_by: string | null }>)
}

/** Bank terms are cited through term requests; none can be read until a person has confirmed it. */
/**
 * The bank term requests the check requires: not those the platform set aside (not-in-use.json; no section reads
 * them), nor the banks set aside for the first release.
 */
export function requiredTermRequests(dir = TERM_REQUESTS_DIR): Array<{ institution: string; product: string; purpose: string; confirmed_by: string | null }> {
  const notInUse = readNotInUse()
  return termRequests(dir).filter((r) => !isTermRequestNotInUse(notInUse, r) && !TERMS_SET_ASIDE_FOR_FIRST_RELEASE.has(r.institution))
}

/**
 * Required requests no one has confirmed. In the repository a confirmation is a person's record
 * (supabase/standards/confirmations), read through the plan; `confirmed_by` is set only in a database.
 */
export function unconfirmedTermRequests(
  dir = TERM_REQUESTS_DIR,
  plan: { terms: Array<{ institution: string; product: string; purpose: string }> } = currentPlan(),
): Array<{ institution: string; product: string; purpose: string }> {
  const confirmed = new Set(plan.terms.map((t) => `${t.institution}/${t.product}/${t.purpose}`))
  return requiredTermRequests(dir).filter((r) => !r.confirmed_by && !confirmed.has(`${r.institution}/${r.product}/${r.purpose}`))
}

/** The corpus as the repository would seed it: what the recorded confirmations make verified and approved. */
export function seededCorpus(plan: ConfirmationPlan = currentPlan()): FakeCorpus {
  const manifests = readManifests()
  const ready = new Set(plan.versions.filter((v) => !v.waitingOn.length).map((v) => v.file))
  const versions: FakeCorpusVersion[] = manifests.map(({ file, manifest }) => {
    const { document, version, clauses } = manifest
    const verified = ready.has(file)
    // Verifying a newer version closes the older one (the database's trigger).
    const next = verified
      ? manifests
        .filter((m) => m.manifest.document.document_key === document.document_key && ready.has(m.file) &&
          (m.manifest.version.effective_from ?? "") > (version.effective_from ?? ""))
        .map((m) => m.manifest.version.effective_from!)
        .sort()[0] ?? null
      : null
    return {
      version_id: file,
      document_key: document.document_key,
      title: document.title,
      publisher: document.publisher,
      binding_level: document.binding_level,
      institution: document.institution,
      card_scheme: document.card_scheme,
      document_instrument_scope: document.instrument_scope as FakeCorpusVersion["document_instrument_scope"],
      version_label: version.version_label,
      effective_from: version.effective_from,
      effective_to: next,
      status: verified ? "verified" : "draft",
      source_url: version.source_url,
      coverage: version.coverage,
      as_of_rule: document.as_of_rule ?? "event_date",
      clauses: clauses.map((c) => ({
        clause_id: `${file}#${c.clause_key}`,
        clause_key: c.clause_key,
        clause_ref: c.clause_ref,
        heading_path: c.heading_path,
        text_content: "(held in the private source store)",
        text_sha256: c.text_sha256,
        tags: c.tags as FakeCorpusVersion["clauses"][number]["tags"],
        effective_from_override: c.effective_from_override,
        instrument_scope: c.instrument_scope as FakeCorpusVersion["clauses"][number]["instrument_scope"],
      })),
    }
  })

  const hashesIn = (file: string, keys: readonly string[]) =>
    (versions.find((v) => v.version_id === file)?.clauses ?? [])
      .filter((c) => keys.includes(c.clause_key))
      .map((c) => ({ clause_key: c.clause_key, text_sha256: c.text_sha256 }))
  const statements = plan.approvals.filter((a) => !a.waitingOn.length).map((a) => {
    const s = a.statement
    // The wording it was approved against, and each later wording a review found unchanged.
    const approvedAgainst = s.clause_keys.flatMap((key) => {
      const holder = versions.find((v) => v.document_key === documentOf(key) && v.status === "verified" &&
        (v.effective_from ?? "") <= a.clauses_as_of && (!v.effective_to || a.clauses_as_of < v.effective_to) && v.clauses.some((c) => c.clause_key === key))
      return holder ? hashesIn(holder.version_id, [key]) : []
    })
    const reviewed = plan.versions.flatMap((v) =>
      !v.waitingOn.length && v.reviews.some((r) => r.kind === "statement" && r.id === s.statement_key && r.outcome === "unchanged")
        ? hashesIn(v.file, s.clause_keys)
        : [])
    return {
      statement_id: `${s.statement_key}#${s.revision}`,
      statement_key: s.statement_key,
      revision: s.revision,
      framework: s.framework as FakeCorpus["statements"][number]["framework"],
      applies_to_instrument: s.applies_to_instrument as FakeCorpus["statements"][number]["applies_to_instrument"],
      text: s.text,
      clause_keys: s.clause_keys,
      status: "approved" as const,
      clauses_as_of: a.clauses_as_of,
      approved_by: a.by,
      approved_at: a.at,
      checked_wording: [...approvedAgainst, ...reviewed],
    }
  })
  return { versions, statements }
}

export interface Gap {
  kind: "clause" | "statement"
  key: string
  /** The dates with nothing to read, as runs. */
  ranges: Array<{ from: IsoDate; to: IsoDate }>
}

const nextDay = (date: IsoDate): IsoDate => new Date(Date.parse(`${date}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10)

/** Every requirement read on every date; what comes back empty is a gap. */
export async function findGaps(provider: ClauseProvider, today: IsoDate, from: IsoDate = EARLIEST_EVENT_DATE): Promise<Gap[]> {
  const gaps: Gap[] = []
  for (const required of requirements(today, from)) {
    const ranges: Gap["ranges"] = []
    let open = false
    for (let date = required.from; date <= today; date = nextDay(date)) {
      const found = required.kind === "clause"
        ? await provider.getClauseAsOf(required.key, date)
        : await provider.getStatementAsOf(required.key, date)
      if (found) open = false
      else if (open) ranges[ranges.length - 1].to = date
      else {
        ranges.push({ from: date, to: date })
        open = true
      }
    }
    if (ranges.length) gaps.push({ kind: required.kind, key: required.key, ranges })
  }
  return gaps
}

/** The same reads as one query that changes nothing: a row for every requirement with a date it cannot be read on. */
export function coverageSql(today: IsoDate, from: IsoDate = EARLIEST_EVENT_DATE): string {
  const values = requirements(today, from).map((r) => `('${r.kind}', '${r.key.replace(/'/g, "''")}', DATE '${r.from}')`).join(",\n  ")
  const terms = requiredTermRequests().map((r) => `('${r.institution}', '${r.product}', '${r.purpose}')`).join(",\n  ")
  return `-- U-13: reads only. No rows means no gap.
WITH required(kind, key, read_from) AS (VALUES
  ${values}
)
SELECT r.kind, r.key, min(d)::date AS first_missing, max(d)::date AS last_missing, count(*) AS days_missing
FROM required r
CROSS JOIN LATERAL generate_series(r.read_from, DATE '${today}', INTERVAL '1 day') AS d
WHERE (r.kind = 'clause' AND NOT EXISTS (SELECT 1 FROM public.get_clause_as_of_v1(r.key, d::date)))
   OR (r.kind = 'statement' AND NOT EXISTS (SELECT 1 FROM public.get_statement_as_of_v1(r.key, d::date)))
GROUP BY r.kind, r.key
UNION ALL
SELECT 'term request', w.institution || '/' || w.product || '/' || w.purpose, NULL, NULL, NULL
FROM (VALUES
  ${terms}
) AS w(institution, product, purpose)
WHERE NOT EXISTS (SELECT 1 FROM public.institution_term_requests t
  WHERE t.institution = w.institution AND t.product = w.product AND t.purpose = w.purpose AND t.confirmed_by IS NOT NULL)
ORDER BY 1, 2;
`
}
