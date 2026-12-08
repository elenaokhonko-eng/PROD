'use client'

/**
 * The stored FIDReC pack (report_type fidrec_pack_v1, run_fidrec_pack_v1): every section from the saved pack, in the
 * same order as its PDF (lib/server/facts/fidrec-pack-pdf.ts). Pure presentational.
 */

import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PAID_PACK_NOTICE } from '@/lib/legal/automated-output-notice'
import type { FidrecPackJson } from '@/lib/types/report'
import { APPROVED } from '@/lib/facts'
import { PaymentsTable } from '@/components/state-machine/facts/payments-table'
import { checklistStatus } from '@/lib/types/report'

export interface FidrecPackViewProps {
  pack: FidrecPackJson
  createdAt: string | null
  onDownload: () => void
  onDownloadWord: () => void
}

export function FidrecPackView({ pack, createdAt, onDownload, onDownloadWord }: FidrecPackViewProps) {
  const generated = createdAt
    ? new Date(createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Singapore' })
    : null
  // The screen speaks to "you"; only the printed pack says "the Complainant". An older report has one list only.
  const checklist = pack.screen_checklist ?? pack.evidence_checklist
  return (
    <div className="space-y-4" data-fidrec-pack>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">{pack.title ?? 'Your FIDReC pack'}</h2>
          <p className="text-sm text-muted-foreground">{generated ? `Generated ${generated}` : 'Generation date unavailable'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="min-h-11" onClick={onDownload}>
            <Download className="mr-2 h-4 w-4" aria-hidden />
            Download PDF
          </Button>
          <Button variant="outline" className="min-h-11" onClick={onDownloadWord}>
            <Download className="mr-2 h-4 w-4" aria-hidden />
            Download Word
          </Button>
        </div>
      </div>

      <p className="rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm text-muted-foreground" role="note">
        {PAID_PACK_NOTICE}
      </p>

      {pack.remedy_sought?.length ? <Section title="Remedy sought"><Prose>{pack.remedy_sought.join('\n')}</Prose></Section> : null}
      {pack.executive_summary ? <Section title="Executive summary"><Prose>{pack.executive_summary}</Prose></Section> : null}
      {pack.route ? <Section title="Filing with FIDReC"><Prose>{pack.route}</Prose></Section> : null}

      <Section title="Chronology">
        {pack.timeline?.length ? (
          <ol className="space-y-2">
            {pack.timeline.map((item, i) => (
              <li key={i} className="flex gap-3 text-sm">
                {item.date ? <span className="w-28 shrink-0 text-muted-foreground">{item.date}</span> : null}
                <span className="flex-1">{item.event}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm">{APPROVED.noDatedEvents}</p>
        )}
      </Section>

      <Section title="Disputed transactions">
        {pack.disputed_transactions?.length ? (
          <PaymentsTable rows={pack.disputed_transactions} />
        ) : (
          <p className="text-sm">{APPROVED.noPayments}</p>
        )}
        {/* Item 18: the total shows whether or not a single payment is listed. */}
        <p className="mt-3 text-sm">
          {pack.total_loss ? <><span className="font-medium">Amount lost: </span>{pack.total_loss}</> : APPROVED.noTotal}
        </p>
      </Section>
      {pack.credit_limit_line ? <p className="text-sm">{pack.credit_limit_line}</p> : null}

      {pack.claimant_position ? <Section title="The Complainant’s position"><Prose>{pack.claimant_position}</Prose></Section> : null}
      {pack.institution_position ? <Section title="The institution’s position"><Prose>{pack.institution_position}</Prose></Section> : null}

      <Arguments title="Points for the Complainant" items={pack.arguments_for_claimant} none={APPROVED.noClaimantPoint} />
      <Arguments title="Points for the institution" items={pack.arguments_for_institution} none={APPROVED.noInstitutionPoint} />

        <Section title="The institution’s duties and what the records show">
          {pack.duties_note ? <p className="mb-3 text-sm" data-duties-note>{pack.duties_note}</p> : null}
          {!pack.institution_duties?.length ? <p className="text-sm">{APPROVED.noDutySetOut}</p> : null}
          <ul className="ml-4 list-disc space-y-2 text-sm">
            {(pack.institution_duties ?? []).map((duty, i) => (
              <li key={i}>
                {duty.text}
                <span className="text-muted-foreground"> ({[...duty.clause_ids, ...duty.evidence_ids].join(', ')})</span>
              </li>
            ))}
          </ul>
          {pack.regulatory_sources?.length ? (
            <dl className="mt-4 space-y-1 text-xs text-muted-foreground">
              {pack.regulatory_sources.map((source) => (
                <div key={source.id}>
                  <dt className="inline font-medium">{source.id}: </dt>
                  <dd className="inline">{[source.source, source.clause_ref, source.title].filter(Boolean).join(', ')}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </Section>

      <Section title="Evidence index">
        {pack.evidence_index?.length ? (
          <ul className="space-y-1 text-sm">
            {pack.evidence_index.map((item) => (
              <li key={item.id}><span className="font-medium">{item.id}</span>: {item.document}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm">{APPROVED.noDocuments}</p>
        )}
      </Section>

      {pack.rules_assessment ? <Section title="How the rules may apply"><Prose>{pack.rules_assessment}</Prose></Section> : null}

      <Section title="Evidence checklist">
        {checklist?.length ? (
          <ul className="space-y-1 text-sm">
            {checklist.map((item, i) => (
              <li key={i} className={item.present ? '' : 'text-muted-foreground'}>{checklistStatus(item)}: {item.label}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm">{APPROVED.noDocuments}</p>
        )}
      </Section>
    </div>
  )
}

function Arguments({ title, items, none }: { title: string; items?: Array<{ text: string; evidence_ids: string[] }>; none?: string }) {
  if (!items?.length) {
    return none ? (
      <Section title={title}>
        <p className="text-sm">{none}</p>
      </Section>
    ) : null
  }
  return (
    <Section title={title}>
      <ul className="ml-4 list-disc space-y-2 text-sm">
        {items.map((item, i) => (
          <li key={i}>
            {item.text}
            {item.evidence_ids.length ? <span className="text-muted-foreground"> ({item.evidence_ids.join(', ')})</span> : null}
          </li>
        ))}
      </ul>
    </Section>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

function Prose({ children }: { children: React.ReactNode }) {
  return <div className="whitespace-pre-wrap text-sm leading-relaxed">{children}</div>
}
