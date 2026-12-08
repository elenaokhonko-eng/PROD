import { notFound, redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { loadProductReadiness, productSwitchedOn } from '@/lib/billing/product-readiness'
import { isAwaitingStory, nothingToBuy, PACK_PRODUCT, packDestinationForCases, parsePack, realCases, unfinishedEvaluation } from '@/lib/journey/pack-case'
import { PRODUCT_CATALOGUE } from '@/lib/payments/product-catalogue'
import { confirmWaitingCheckouts } from '@/lib/server/confirm-checkouts'
import { linkNewAccount } from '@/lib/server/current-user'
import { createUserClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { PackFirstClient } from './_components/pack-first-client'

// CR-2, pack first: where a pack button brings a signed-in person, inside the dashboard. The bank pack goes straight to
// Stripe; the FIDReC pack asks its route question first. While the pack is switched off, nothing is created or sold.
export default async function PackFirstPage({
  params,
  searchParams,
}: {
  params: Promise<{ pack: string }>
  searchParams: Promise<{ case?: string }>
}) {
  const pack = parsePack((await params).pack)
  if (!pack) notFound()
  // Requirements 10.1: the case chosen on "My cases" ("new" for a new one), carried in the address.
  const chosenCase = (await searchParams).case ?? null

  // A new account that is not linked yet is linked here, as on My cases.
  const user = (await getCurrentUser()) ?? (await linkNewAccount())
  if (!user) redirect('/sign-in')

  // Only the person's own cases can be bought on. A failed read stops here: it must not lead to a second charge.
  const supabase = await createUserClient()
  const { data: cases, error } = await supabase
    .from('cases')
    .select('id, primary_narrative, pack_first_at')
    .eq('user_id', user.supabaseUuid)
  if (error) throw new Error('The case list could not be loaded.')
  // A checkout Stripe has taken but not confirmed to us is recorded first, so it is never sold a second time.
  const stripeShown = await confirmWaitingCheckouts(supabase, (cases ?? []).filter(isAwaitingStory).map((c) => c.id))
  let chosen: { id: string; primary_narrative: string | null } | null = null
  if (chosenCase && chosenCase !== 'new') {
    chosen = (cases ?? []).find((c) => c.id === chosenCase) ?? null
    if (!chosen) redirect('/app')
    const service = createServiceClient()
    const [bank, fidrec] = await Promise.all([
      loadProductReadiness(service, chosen.id, 'self_serve_report'),
      loadProductReadiness(service, chosen.id, 'fidrec_tier2_pack'),
    ])
    const owned = { bankOwned: bank.reason === 'already_purchased', fidrecOwned: fidrec.reason === 'already_purchased' }
    // Nothing more to pay: to the case. Where a waiting FIDReC pack needs the bank pack, the case itself offers it.
    if (nothingToBuy(pack, owned)) redirect(`/app/case/${chosen.id}/dashboard`)
    // 12.6: an unfinished free evaluation is finished first, on the step the person left.
    const evaluation = await supabase.from('case_narratives').select('id').eq('case_id', chosen.id).eq('narrative_type', 'tier0_summary').limit(1)
    if (evaluation.error) throw new Error('The case list could not be loaded.')
    const evaluated = Boolean(evaluation.data?.length)
    if (unfinishedEvaluation(chosen, { evaluated, ...owned })) redirect(`/app/case/${chosen.id}/dashboard?pack=${pack}`)
  }

  if (!chosenCase) {
    // A checkout that was left is not a case: it does not send the person to My cases.
    const purchases = await supabase.from('case_purchases').select('case_id, payment_status').in('case_id', (cases ?? []).map((c) => c.id))
    if (purchases.error) throw new Error('The case list could not be loaded.')
    const destination = packDestinationForCases(realCases(cases ?? [], purchases.data ?? [], stripeShown), pack)
    if (destination) redirect(destination)
  }

  return (
    <PackFirstClient
      pack={pack}
      chosenCaseId={chosen?.id ?? null}
      continueToStory={chosenCase === 'new' || Boolean(chosen && !chosen.primary_narrative?.trim())}
      available={productSwitchedOn(PACK_PRODUCT[pack])}
      priceLabel={`S$${PRODUCT_CATALOGUE[PACK_PRODUCT[pack]].amountSgd}`}
    />
  )
}
