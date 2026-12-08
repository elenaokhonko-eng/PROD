import Stripe from "stripe"
import { confirmPendingCheckouts } from "@/lib/payments/confirm-pending-checkouts"
import { fulfilmentDeps, reconcilePaymentLifecycleEvents } from "@/lib/payments/stripe-fulfilment"
import { safeErrorText } from "@/lib/server/safe-error"
import type { createUserClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"

/**
 * For the cases still waiting for their story: asks Stripe about any pending checkout and records a paid one. The
 * purchases are read with the person's own client, so only their cases are ever asked about. Returns the cases to treat
 * as cases (paid, or Stripe could not be asked). Call it before reading the purchases.
 */
export async function confirmWaitingCheckouts(
  supabase: Awaited<ReturnType<typeof createUserClient>>,
  caseIds: readonly string[],
): Promise<ReadonlySet<string>> {
  if (!caseIds.length) return new Set()
  const { data, error } = await supabase
    .from("case_purchases")
    .select("case_id, provider_checkout_session_id")
    .in("case_id", [...caseIds])
    .eq("payment_status", "pending")
  // A failed read is not "no payment".
  if (error) throw new Error("The case list could not be loaded.")
  if (!data?.length) return new Set()

  return confirmPendingCheckouts(
    {
      retrieveSession: async (sessionId) => {
        const secret = process.env.STRIPE_SECRET_KEY
        if (!secret) throw new Error("Stripe not configured")
        const stripe = new Stripe(secret, { apiVersion: "2024-06-20", timeout: 5000, maxNetworkRetries: 0 })
        return stripe.checkout.sessions.retrieve(sessionId)
      },
      fulfilment: () => fulfilmentDeps(createServiceClient()),
      afterPaid: (paymentIntentId) => reconcilePaymentLifecycleEvents(createServiceClient(), paymentIntentId),
      report: (message, cause) => console.error(`[payments] ${message}`, safeErrorText(cause)),
    },
    data as Array<{ case_id: string; provider_checkout_session_id: string | null }>,
  )
}
