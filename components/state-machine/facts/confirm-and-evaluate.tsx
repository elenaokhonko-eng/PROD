'use client'

/**
 * C5: the confirm-your-facts step inside the dashboard flow. Once the facts are confirmed, the stage's output is
 * generated from that snapshot (the free evaluation, or the bank pack after payment); when it exists the dashboard
 * moves on to it by itself.
 */

import { FIDREC_NOT_COMPLAINED, fidrecWaitingText } from '@/lib/journey/fidrec-timeline'
import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { qk } from '@/hooks/state-machine/query-keys'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { DeviceConfirmation } from '@/app/(case)/app/case/[id]/facts/_components/device-confirmation'
import { ConfirmFactsPanel } from '@/components/state-machine/facts/confirm-facts-panel'
import { addMissingEvidenceText, DocumentsReadingNote, PACK_NAMES } from '@/components/state-machine/facts/pack-evidence'
import type { EvidenceItem } from '@/lib/billing/evidence-minimums'
import { StateMachineLoading } from '@/components/state-machine/loading-state'
import { FactsRequestError } from '@/hooks/state-machine/facts/use-case-facts'
import { type GeneratedStage, useGenerateStage } from '@/hooks/state-machine/facts/use-generate-free-evaluation'
import { openProblemReport } from '@/lib/report-problem'
import { APPROVED } from '@/lib/facts'

// The paid packs' wording: approved by Elena on 20 Nov 2026 (stage 2 copy list).
const COPY: Record<GeneratedStage, { preparing: string; failed: string; failedReason: string; problem: string }> = {
  free: {
    preparing: 'Preparing your free evaluation',
    failed: 'We couldn’t prepare your free evaluation',
    failedReason: 'We couldn’t complete your free evaluation this time. You can try again now. If it still doesn’t work, email info@guidebuoyai.sg.',
    problem: 'free_evaluation_failed',
  },
  bank: {
    preparing: 'Preparing your bank dispute pack',
    failed: 'We couldn’t prepare your bank dispute pack',
    // Wording approved by Elena, 27 Nov 2026 (both pack messages): nothing notifies anyone, so neither says so.
    failedReason: 'We couldn’t complete your Bank dispute pack this time. You can try again now. If it still doesn’t work, email info@guidebuoyai.sg.',
    problem: 'bank_pack_failed',
  },
  fidrec: {
    preparing: 'Preparing your FIDReC pack',
    failed: 'We couldn’t prepare your FIDReC pack',
    failedReason: 'We couldn’t complete your FIDReC pack this time. You can try again now. If it still doesn’t work, email info@guidebuoyai.sg.',
    problem: 'fidrec_pack_failed',
  },
}

// CR-2 (27 Nov): the confirmed facts show the bank has not had its chance yet, so nothing is generated (and nothing
// charged again). The two messages are Elena's approved wording.
function routeClosed(reason: string, error: unknown): string | null {
  if (reason === 'complaint_not_raised') return FIDREC_NOT_COMPLAINED
  if (reason !== 'fidrec_too_early') return null
  const details = error instanceof FactsRequestError ? error.details : null
  return details?.complaintDate && details.opensOn
    ? fidrecWaitingText(details.complaintDate, details.opensOn)
    : 'Your confirmed facts show FIDReC can’t take the complaint yet: it opens four weeks after your written complaint to the bank. Check the dates in your facts, or come back then.'
}

export function ConfirmAndEvaluate({
  caseId,
  readyDocumentsKey,
  stage = 'free',
  evidenceReady,
  missingEvidence,
  documentsUploading = 0,
  documentsReading = 0,
}: {
  caseId: string
  readyDocumentsKey: string
  stage?: GeneratedStage
  /** Paid packs only: whether the documents the pack needs are in (evidence-minimums.ts). Undefined: no check. */
  evidenceReady?: boolean
  /** Paid packs only: the required items still missing, named after confirming (PB-3). */
  missingEvidence?: readonly EvidenceItem[]
  /** Files in the upload under way, and documents uploaded but not yet read. */
  documentsUploading?: number
  documentsReading?: number
}) {
  const generate = useGenerateStage(caseId, stage)
  const copy = COPY[stage]
  const [snapshotId, setSnapshotId] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const lastDocumentsKey = useRef(readyDocumentsKey)

  // A document added or finished while confirming changes the facts: check them again.
  useEffect(() => {
    if (lastDocumentsKey.current === readyDocumentsKey) return
    lastDocumentsKey.current = readyDocumentsKey
    void queryClient.invalidateQueries({ queryKey: qk.case.facts(caseId, stage) })
    // Part B walk-through (25 Nov, PB-2): facts confirmed before this document was read no longer match it, and the
    // server refuses them (facts_unconfirmed). Go back to the facts by themselves, so one press confirms them with it.
    if (snapshotId && !generate.isPending && !generate.isSuccess) {
      generate.reset()
      setSnapshotId(null)
    }
  }, [caseId, generate, queryClient, readyDocumentsKey, snapshotId, stage])

  const documentsInFlight = documentsUploading + documentsReading

  if (generate.isPending) {
    return (
      <StateMachineLoading
        title={copy.preparing}
        description="We’re writing it from the facts you confirmed. This usually takes under a minute."
      />
    )
  }

  const failedReason = generate.error instanceof FactsRequestError ? generate.error.reason : null

  // Evidence minimums (Elena, 23 Nov 2026): confirmed, but generated only once the documents the pack needs are in.
  if (snapshotId && stage !== 'free' && (generate.isIdle || failedReason === 'evidence_missing')) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Thank you, your facts are confirmed</CardTitle>
          <CardDescription>
            {evidenceReady
              ? `Your documents are in. You can generate your ${PACK_NAMES[stage]} now.`
              : missingEvidence?.length
                ? addMissingEvidenceText(stage, missingEvidence)
                : `When the documents listed above are added, you can generate your ${PACK_NAMES[stage]}.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <DocumentsReadingNote uploadingCount={documentsUploading} readingCount={documentsReading} />
          <Button disabled={!evidenceReady || documentsInFlight > 0} onClick={() => generate.mutate(snapshotId)}>
            Generate your {PACK_NAMES[stage]}
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (snapshotId && generate.isError) {
    const reason = failedReason
    const closed = reason ? routeClosed(reason, generate.error) : null
    const checks = generate.error instanceof FactsRequestError ? generate.error.checks : []
    // L-27: the AI service will not answer for now. A paid stage says the payment is recorded.
    const unavailable = reason === 'service_unavailable' ? (stage === 'free' ? APPROVED.serviceUnavailableFacts : APPROVED.serviceUnavailablePack) : null
    return (
      <Card role="alert">
        <CardHeader>
          <CardTitle>{unavailable ? unavailable.title : copy.failed}</CardTitle>
          <CardDescription>
            {unavailable
              ? unavailable.text
              : reason === 'facts_unconfirmed'
              ? 'Your facts changed since you confirmed them. Please check them again.'
              : closed
                ? closed
                : reason === 'usage_limit'
                ? generate.error.message
                : reason === 'output_validation_failed'
                ? copy.failedReason
                : 'Something went wrong. Your answers are saved; please try again.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {reason === 'facts_unconfirmed' || closed ? (
            <Button onClick={() => { generate.reset(); setSnapshotId(null) }}>Check my facts again</Button>
          ) : (
            <Button onClick={() => generate.mutate(snapshotId)}>Try again</Button>
          )}
          {/* Elena, 7 Nov: the report carries the failed check names so the cause can be found. */}
          <Button variant="outline" onClick={() => openProblemReport(reason ?? copy.problem, checks.map((c) => `check: ${c}`))}>
            Report this problem
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {/* Finding A9: this is the main step, not a neutral card. */}
      <section className="space-y-2 rounded-xl border-2 border-primary bg-primary/5 p-5">
        <h1 className="text-2xl font-semibold">Confirm your facts</h1>
        <p>
          GuideBuoy can only point you to the right resolution path, and give you correct guidance, if the facts are
          consistent. Please check each one; it takes a few minutes.
        </p>
      </section>
      {/* The paid stages ask about the devices in the institution's records first: the panel counts that answer as one
          of the facts left, so without this card it would show "1 fact left" with nothing to answer. */}
      {stage !== 'free' && <DeviceConfirmation caseId={caseId} stage={stage} />}
      <ConfirmFactsPanel
        caseId={caseId}
        stage={stage}
        showIntro={false}
        onConfirmed={(id) => {
          setSnapshotId(id)
          if (evidenceReady !== false) generate.mutate(id)
        }}
      />
    </div>
  )
}
