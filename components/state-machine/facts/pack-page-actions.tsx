'use client'

/**
 * The pack pages after the step 10 walkthrough of 13 Dec (requirements 15.16), wording approved by Elena on 13 Dec.
 * - W-2: "Check or change your facts" on both pack pages, as on the free evaluation, with a line saying the pack does
 *   not change: one pack per case, so a pack is never made again from changed facts.
 * - W-4: on the FIDReC pack page, the Bank dispute pack already made is offered as its two downloads only, not shown
 *   again, and with no "Generated" line.
 */

import { useQuery } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSupabaseBrowser } from '@/hooks/state-machine/use-supabase-browser'
import { formatSingaporeDate } from '@/lib/facts'

export const FACTS_BUTTON = 'Check or change your facts'
export const BANK_PACK_DOWNLOADS_HEADING = 'Your Bank dispute pack'

export const packMadeFromFactsLine = (date: string) =>
  `Your pack was made from the facts you confirmed on ${date}. Changing your facts now does not change this pack.`

export const packFactsHref = (caseId: string, stage: 'bank' | 'fidrec') => `/app/case/${caseId}/facts?stage=${stage}`

/** W-4: how the bank pack shows on the pack page. With the FIDReC pack made, as its downloads only. */
export function bankSectionOnPage({ fidrecMade, bankMade }: { fidrecMade: boolean; bankMade: boolean }): 'full' | 'downloads' | null {
  if (!bankMade) return null
  return fidrecMade ? 'downloads' : 'full'
}

/** When the person confirmed the facts a pack was made from: the snapshot's time. Null until known. */
function useConfirmedAt(snapshotId: string | null) {
  const supabase = useSupabaseBrowser()
  return useQuery({
    queryKey: ['case', 'fact-snapshot-confirmed-at', snapshotId],
    enabled: Boolean(snapshotId),
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase.from('case_fact_snapshots').select('created_at').eq('id', snapshotId as string).maybeSingle()
      if (error) throw error
      return (data?.created_at as string | undefined) ?? null
    },
  })
}

/**
 * W-2. The date is the confirmation of the snapshot the pack was made from; a pack with no snapshot recorded falls
 * back to the time the pack was made, which follows the confirmation directly.
 */
export function PackFactsLink({ caseId, stage, snapshotId, packCreatedAt }: {
  caseId: string
  stage: 'bank' | 'fidrec'
  snapshotId: string | null
  packCreatedAt: string
}) {
  const confirmedAt = useConfirmedAt(snapshotId)
  const at = snapshotId && confirmedAt.isPending ? null : confirmedAt.data ?? packCreatedAt
  return (
    <div className="space-y-2" data-pack-facts={stage}>
      <Button asChild variant="outline" className="min-h-11">
        <a href={packFactsHref(caseId, stage)}>{FACTS_BUTTON}</a>
      </Button>
      {at ? <p className="text-sm text-muted-foreground">{packMadeFromFactsLine(formatSingaporeDate(at))}</p> : null}
    </div>
  )
}

/** W-4: the Bank dispute pack on the FIDReC pack page, as its two downloads. */
export function BankPackDownloads({ onDownload, onDownloadWord }: { onDownload: () => void; onDownloadWord: () => void }) {
  return (
    <div className="space-y-3">
      <p id="pack-label-bank" className="text-sm font-semibold text-primary">{BANK_PACK_DOWNLOADS_HEADING}</p>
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
  )
}
