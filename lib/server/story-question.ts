import type { createUserClient } from '@/lib/supabase/server'

// A case waiting for its story with a payment on it. A checkout left unpaid also leaves such a case, so the payment
// itself is looked for.
export async function paidCaseAwaitsStory(supabase: Awaited<ReturnType<typeof createUserClient>>, userId: string): Promise<boolean> {
  const { data: waiting } = await supabase
    .from('cases')
    .select('id')
    .eq('user_id', userId)
    .not('pack_first_at', 'is', null)
    .is('primary_narrative', null)
  if (!waiting?.length) return false
  const { data: paid } = await supabase
    .from('case_purchases')
    .select('case_id')
    .in('case_id', waiting.map((row) => row.id as string))
    .eq('payment_status', 'paid')
  return Boolean(paid?.length)
}
