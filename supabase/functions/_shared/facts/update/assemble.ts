// The FIDReC pack update in one call (Lane 6, assembly): the confirmed snapshot in, the rendered sections, the pinned
// citations and what the model may be told about them out. run_fidrec_pack_v1 calls this with the database provider
// when FIDREC_UPDATE_SECTIONS_ENABLED is on; the end-to-end tests call it with the fake provider.
//
// Plain TypeScript for Deno and Node: relative imports with .ts extensions, no npm imports.

import { SRF_TERM_CLAUSE_KEY, srfTermSentence } from "../remedy.ts";
import { assessSrf, srfFactsFromSnapshot } from "../rules/srf.ts";
import { formatDate, SectionWriter } from "./section-writer.ts";
import type { FidrecPromptUpdate } from "../fidrec-pack.ts";
import type { SnapshotFacts } from "../validate-output.ts";
import type { TermRequestSource } from "../rules/institution-terms.ts";
import type { CardAuthEvent, ClauseProvider, IpLocation, IsoDate, SectionResult } from "./contract.ts";
import { serverOnlyValues } from "./model-guard.ts";
import { buildUpdateSections } from "./registry.ts";
import { clauseWords, type RenderedUpdate, renderUpdateSections } from "./render.ts";
import { type IndexedDocumentText, sectionInputFromSnapshot } from "./section-input.ts";
import { RULES_READ_ON_DISCOVERY_LINE, rulesDate } from "./rules-date.ts";

export interface FidrecUpdate {
  rendered: RenderedUpdate & { generatedOn: IsoDate; remedySrfLine: string | null; rulesDateLine: string | null };
  prompt: FidrecPromptUpdate;
  results: SectionResult[];
}

/**
 * What the drafting model is told a cited clause is. "paragraph" or "section" goes only before a number or a code such
 * as "4.7": a reference that already says what it is ("clause 3", "Section B, clause 15"), or a heading, is as written.
 */
export function promptClauseReference(c: { clauseKey: string; clauseRef?: string | null; documentTitle?: string | null; versionLabel?: string | null }): string {
  const ref = c.clauseRef ?? null;
  const words = ref !== null && !/^\S*\d\S*$/.test(ref) ? ref : clauseWords(c.clauseKey, ref);
  return [words, c.documentTitle, c.versionLabel ? `version ${c.versionLabel}` : null].filter(Boolean).join(", ");
}

export async function buildFidrecUpdate(args: {
  facts: SnapshotFacts;
  evidenceIndex: ReadonlyArray<{ id: string; facts: readonly string[] }>;
  institutionCode: string | null;
  ipLocations: readonly IpLocation[];
  provider: ClauseProvider;
  termRequests?: TermRequestSource;
  /** A ready document classified `credit_bureau_report` was read (`creditBureauReportReadFrom`). Default false. */
  creditBureauReportRead?: boolean;
  generatedOn: IsoDate;
  /** The index's documents with their text, so each account status cites only its own document. */
  documents?: readonly IndexedDocumentText[];
  /** E-2: a file of payment alert screenshots is among the ready documents. */
  alertFileUploaded?: boolean;
  /** L-56: a ready document's reading marked the institution's record as not read in full. */
  institutionRecordUnread?: boolean;
  /** U-27.7: payment alerts with no time of their own, from the alerts file's marker. */
  paymentAlertsWithoutTime?: number;
  /** CR-1: the E-numbers of the documents read as the police's reply (fidrec-pack.ts `policeReplyEvidenceIds`). */
  policeReplyEvidenceIds?: readonly string[];
  /** R-numbers continue after the clauses the model's duties section was given (R1…Rn). */
  firstClauseNumber: number;
}): Promise<FidrecUpdate> {
  const input = sectionInputFromSnapshot(args);
  const results = await buildUpdateSections(input, { termRequests: args.termRequests, creditBureauReportRead: args.creditBureauReportRead });
  const cards = (input.facts.card_auth_events?.value ?? []) as CardAuthEvent[];
  const rendered = renderUpdateSections(results, { firstClauseNumber: args.firstClauseNumber, cards });
  const prompt: FidrecPromptUpdate = {
    sections: rendered.sections.map((s) => ({ id: s.id, title: s.heading })),
    clauses: rendered.citations.map((c) => ({
      id: c.id,
      reference: promptClauseReference(c),
    })),
    redact: serverOnlyValues(args.facts, args.ipLocations),
  };
  // B-3a, read from the clause itself where the SRF applies, and pinned like every clause the pack prints (3.2 rule 4).
  let remedySrfLine: string | null = null;
  if (assessSrf(srfFactsFromSnapshot(args.facts)).portions.some((p) => p.kind === "srf" && p.assessment === "likely_in_scope")) {
    const firstPayment = rulesDate(input, input.payments.map((p) => p.date)) ?? args.generatedOn;
    const writer = new SectionWriter("disputed_amount_charges", input);
    remedySrfLine = srfTermSentence(await writer.clause(SRF_TERM_CLAUSE_KEY, firstPayment));
    const cited = writer.result().citations[0];
    if (remedySrfLine && cited && !rendered.citations.some((c) => c.clauseId === cited.clauseId)) {
      rendered.citations.push({
        id: `R${args.firstClauseNumber + rendered.citations.length}`,
        clauseKey: cited.clauseKey,
        clauseId: cited.clauseId,
        textSha256: cited.textSha256,
        versionId: cited.versionId,
        versionLabel: cited.versionLabel,
        onDates: [cited.onDate],
        clauseRef: cited.clauseRef ?? null,
        documentKey: cited.documentKey ?? null,
        documentTitle: cited.documentTitle ?? null,
        effectiveFrom: cited.effectiveFrom ?? null,
        sourceUrl: cited.sourceUrl ?? null,
      });
    }
  }
  // P-1, Fix A: said once, where the rules start (lib/server/facts/fidrec-pack-order.ts).
  const rulesDateLine = input.rulesReadOn ? RULES_READ_ON_DISCOVERY_LINE(formatDate(input.rulesReadOn)) : null;
  return { rendered: { ...rendered, generatedOn: args.generatedOn, remedySrfLine, rulesDateLine }, prompt, results };
}
