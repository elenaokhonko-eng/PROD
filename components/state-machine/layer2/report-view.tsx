'use client'

/**
 * Layer 2 node `L2-ReportReady` (SM Diagram 3).
 *
 * Full-report renderer. Accepts a `report: ReportRow` fetched by the
 * driver via `use-latest-report` (ORDER BY created_at DESC LIMIT 1 —
 * SM R4 / IS §8.1 gotcha 7).
 *
 * Pure presentational. It renders only actions supplied by the driver.
 */

import { Check, Download, X } from 'lucide-react'
import { PaymentsTable } from '@/components/state-machine/facts/payments-table'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { CaseDecisionRunRow } from '@/lib/types/decision'
import { PAID_PACK_NOTICE } from '@/lib/legal/automated-output-notice'
import type { ReportJson, ReportRow } from '@/lib/types/report'
import { APPROVED } from '@/lib/facts'

export interface ReportViewProps {
  report: ReportRow
  decision?: CaseDecisionRunRow | null
  onDownload?: () => void
  /** The editable copy; offered for the bank pack only. */
  onDownloadWord?: () => void
  /** Optional — extra controls the driver wants to inject (e.g. "Add more evidence"). */
  actionsSlot?: React.ReactNode
}

export function ReportView({ report, onDownload, onDownloadWord, actionsSlot }: ReportViewProps) {
  const json: ReportJson = report.report_json ?? {}
  // Items 14 and 18: a bank pack's section is there even when nothing is confirmed for it.
  const bankPack = report.report_type === 'bank_pack_v1'
  const empty = (title: string, sentence: string) =>
    bankPack ? (
      <Section title={title}>
        <p className="text-sm">{sentence}</p>
      </Section>
    ) : null
  const createdAt = report.created_at
    ? new Date(report.created_at).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Singapore',
      })
    : null

  // The screen speaks to "you"; only the printed pack says "the Complainant".
  const checklist = json.screen_checklist ?? json.evidence_checklist
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">{json.title ?? 'Your complaint report'}</h2>
          <p className="text-sm text-muted-foreground">
            {createdAt ? `Generated ${createdAt}` : 'Generation date unavailable'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {actionsSlot}
          {onDownload ? (
            <Button variant="outline" className="min-h-11" onClick={onDownload}>
              <Download className="mr-2 h-4 w-4" aria-hidden />
              Download PDF
            </Button>
          ) : null}
          {onDownloadWord ? (
            <Button variant="outline" className="min-h-11" onClick={onDownloadWord}>
              <Download className="mr-2 h-4 w-4" aria-hidden />
              Download Word
            </Button>
          ) : null}
        </div>
      </div>

      {/* Paid packs carry the notice without the consultation line (stage 2 decision 8). */}
      <p className="rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm text-muted-foreground" role="note">
        {PAID_PACK_NOTICE}
      </p>

      {json.remedy_sought?.length ? (
        <Section title="Remedy sought">
          <Prose>{json.remedy_sought.join('\n')}</Prose>
        </Section>
      ) : null}

      {json.executive_summary ? (
        <Section title="Executive summary">
          <Prose>{json.executive_summary}</Prose>
        </Section>
      ) : null}

      {Array.isArray(json.timeline) && json.timeline.length > 0 ? (
        <Section title="Timeline">
          <ol className="space-y-2">
            {json.timeline.map((item, i) => (
              <li key={i} className="flex gap-3 text-sm">
                {item.date ? (
                  <span className="w-28 shrink-0 text-muted-foreground">{item.date}</span>
                ) : null}
                <span className="flex-1">{item.event}</span>
              </li>
            ))}
          </ol>
        </Section>
      ) : empty('Timeline', APPROVED.noDatedEvents)}

      {Array.isArray(json.disputed_transactions) && json.disputed_transactions.length > 0 ? (
        <Section title="Disputed transactions">
          <PaymentsTable rows={json.disputed_transactions as Array<Record<string, string>>} />
        </Section>
      ) : empty('Disputed transactions', APPROVED.noPayments)}

      {typeof json.total_loss === 'string' && json.total_loss ? (
        <p className="text-sm">
          <span className="font-medium">Amount lost: </span>
          {json.total_loss}
        </p>
      ) : bankPack ? (
        <p className="text-sm">{APPROVED.noTotal}</p>
      ) : null}

      {typeof json.rules_assessment === 'string' && json.rules_assessment ? (
        <Section title="How the rules may apply">
          <Prose>{json.rules_assessment}</Prose>
        </Section>
      ) : null}

      {json.requested_resolution && !json.remedy_sought?.length ? (
        <Section title="Requested resolution">
          <Prose>{json.requested_resolution}</Prose>
        </Section>
      ) : null}

      {Array.isArray(checklist) && checklist.length > 0 ? (
        <Section title="Evidence checklist">
          <ul className="space-y-1.5">
            {checklist.map((item, i) => (
              <li key={i} className="flex items-center gap-2 text-sm">
                {item.present && !item.differs ? (
                  <Check className="h-4 w-4 text-harbor-sage" aria-hidden />
                ) : (
                  <X className="h-4 w-4 text-muted-foreground" aria-hidden />
                )}
                <span className={item.present ? '' : 'text-muted-foreground'}>{item.differs ? 'Differs: ' : ''}{item.label}</span>
              </li>
            ))}
          </ul>
        </Section>
      ) : empty('Evidence checklist', APPROVED.noDocuments)}

      {Array.isArray(json.disclaimers) && json.disclaimers.length > 0 ? (
        <Section title="Disclaimers">
          <ul className="space-y-1 text-xs text-muted-foreground">
            {json.disclaimers.map((d, i) => (
              <li key={i}>{d}</li>
            ))}
          </ul>
        </Section>
      ) : null}
    </div>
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
  return (
    <div className="prose prose-sm max-w-none whitespace-pre-wrap text-sm leading-relaxed">
      {children}
    </div>
  )
}
