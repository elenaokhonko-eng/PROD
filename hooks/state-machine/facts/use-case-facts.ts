'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef } from 'react'
import { qk } from '@/hooks/state-machine/query-keys'
import type { Stage } from '@/lib/facts'
import type { FactsView, ResolutionInput } from '@/lib/server/facts/facts-service'

export type { FactsView, ResolutionInput }

export class FactsRequestError extends Error {
  constructor(
    message: string,
    public readonly reason: string | null,
    public readonly status: number,
    /** Names of the server checks that failed, for a problem report (never their text). */
    public readonly checks: string[] = [],
    /** The FIDReC pack not ready yet: the written complaint's date and the day the four weeks end. */
    public readonly details: { complaintDate?: string | null; opensOn?: string | null } | null = null,
  ) {
    super(message)
  }
}

async function readJson<T>(response: Response): Promise<T> {
  const json = (await response.json().catch(() => null)) as (T & { error?: string; reason?: string }) | null
  if (!response.ok) {
    throw new FactsRequestError(json?.error ?? 'Request failed', json?.reason ?? null, response.status)
  }
  return json as T
}

export const FACTS_IN_PROGRESS_POLL_MS = 5_000

/**
 * Ask again only while the last request said a check is running. After a failure the library keeps that answer, so the
 * failure is looked at first: without it the page started the reading again every five seconds, under its own error
 * message (one case was read 25 times, 29 Nov 2026).
 */
export function factsPollInterval(state: { status: string; data?: object }) {
  return state.status !== 'error' && state.data && 'inProgress' in state.data ? FACTS_IN_PROGRESS_POLL_MS : false
}

/**
 * Whether to show "Checking your story". After a failure the library keeps the earlier "still checking" answer, so the
 * failure is looked at first: without it the spinner stayed over the message until a reload (staging, 30 Nov 2026).
 */
export function factsStillChecking(query: { isPending: boolean; isError: boolean; data?: object }): boolean {
  return query.isPending || (!query.isError && Boolean(query.data && 'inProgress' in query.data))
}

// Findings for one stage. The first load may take a while: the server reads the story, answers and documents.
// If a check is already running (the user left and came back), the server answers 202 and we ask again shortly.
export function useCaseFacts(caseId: string, stage: Stage, options: { enabled?: boolean } = {}) {
  // Set for the one request the person asks for; every other request counts as the page's own.
  const personAsked = useRef(false)
  const query = useQuery({
    enabled: options.enabled ?? true,
    queryKey: qk.case.facts(caseId, stage),
    queryFn: async (): Promise<FactsView | { inProgress: true }> => {
      const retry = personAsked.current ? '&retry=person' : ''
      personAsked.current = false
      const response = await fetch(`/api/cases/${caseId}/facts?stage=${stage}${retry}`, { cache: 'no-store' })
      if (response.status === 202) return { inProgress: true }
      return readJson<FactsView>(response)
    },
    refetchInterval: (query) => factsPollInterval(query.state),
    staleTime: 0,
    retry: 1,
  })
  return Object.assign(query, {
    tryAgain: () => {
      personAsked.current = true
      return query.refetch()
    },
  })
}

/** Whether the files read so far hold more payment lines than a case may have; asked again when the files change. */
export function usePaymentLimit(caseId: string, readyDocumentsKey: string) {
  return useQuery({
    enabled: Boolean(caseId && readyDocumentsKey),
    queryKey: ['payment-limit', caseId, readyDocumentsKey],
    queryFn: async () => readJson<{ over: boolean }>(await fetch(`/api/cases/${caseId}/facts/payment-limit`, { cache: 'no-store' })),
  })
}

export function useResolveFinding(caseId: string, stage: Stage) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ findingId, resolution }: { findingId: string; resolution: ResolutionInput }) =>
      readJson<{ ok: true }>(
        await fetch(`/api/cases/${caseId}/facts/findings/${findingId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(resolution),
        }),
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: qk.case.facts(caseId, stage) }),
  })
}

export function useDisputedPayments(caseId: string, stage: Stage) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (change: { ids: string[] } | { methods: object }) =>
      readJson<{ ok: true }>(
        await fetch(`/api/cases/${caseId}/facts/payments`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(change),
        }),
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: qk.case.facts(caseId, stage) }),
  })
}

export function useConfirmFacts(
  caseId: string,
  stage: Stage,
  ticked: () => { total: number; sum: number } | undefined = () => undefined,
  tickedDates: () => string[] | undefined = () => undefined,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () =>
      readJson<{ ok: true; snapshotId: string; unchanged: boolean }>(
        await fetch(`/api/cases/${caseId}/facts/snapshot`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ stage, confirmedDifference: ticked(), confirmedDates: tickedDates() }),
        }),
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: qk.case.facts(caseId, stage) }),
  })
}
