'use client'

import { useQuery } from '@tanstack/react-query'
import { useSupabaseBrowser } from '@/hooks/state-machine/use-supabase-browser'
import type { IntakeAnswers, IntakeFieldKey } from '@/components/state-machine/layer1/intake-form'

const INTAKE_KEYS: readonly IntakeFieldKey[] = [
  'institution_name', 'account_details', 'incident_summary', 'financial_impact', 'desired_outcome', 'previous_contact', 'contact_details',
]

// W-1 (walkthrough, 13 Dec): the answers already saved, to fill the form opened by "Back to your answers".
export function useIntakeAnswers(caseId: string, enabled: boolean) {
  const supabase = useSupabaseBrowser()
  return useQuery({
    queryKey: ['case', caseId, 'intake-answers'],
    enabled,
    queryFn: async (): Promise<IntakeAnswers> => {
      const { data, error } = await supabase
        .from('case_responses')
        .select('question_key, response_value')
        .eq('case_id', caseId)
        .in('question_key', INTAKE_KEYS as string[])
      if (error) throw error
      return Object.fromEntries((data ?? []).map((r) => [r.question_key, String(r.response_value ?? '')])) as IntakeAnswers
    },
  })
}
