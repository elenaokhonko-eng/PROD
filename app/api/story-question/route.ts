import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { paidCaseAwaitsStory } from '@/lib/server/story-question'
import { createUserClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

// Whether to ask "Was a bank, card company, e-wallet or insurer involved in the payment?" (1 Dec 2026). It reads no
// story. Anyone not signed in, and any failed read, is asked.
export async function GET() {
  try {
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ ask: true })
    return NextResponse.json({ ask: !(await paidCaseAwaitsStory(await createUserClient(), user.supabaseUuid)) })
  } catch {
    return NextResponse.json({ ask: true })
  }
}
