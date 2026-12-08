import { fulfilCheckoutSessionCompleted, type CheckoutSessionCompletedInput, type FulfilmentDeps } from "@/lib/payments/fulfil-checkout-session"

// A payment Stripe has taken but whose confirmation has not reached us (1 Dec 2026). We ask Stripe about the checkout;
// a paid one is recorded exactly as the webhook records it, so the pack works as paid. Recording is safe to repeat,
// and the real confirmation may still arrive afterwards.

export type PendingCheckout = { case_id: string; provider_checkout_session_id: string | null }

/** The parts of a Stripe Checkout Session this needs. */
export type RetrievedSession = {
  id: string
  mode: string | null
  status: string | null
  payment_status: string | null
  amount_total: number | null
  currency: string | null
  payment_intent: string | { id: string } | null
  client_reference_id: string | null
  metadata: Record<string, string | undefined> | null
}

export interface ConfirmDeps {
  retrieveSession: (sessionId: string) => Promise<RetrievedSession>
  fulfilment: () => FulfilmentDeps
  /** A refund or dispute that arrived before the payment was recorded. */
  afterPaid: (paymentIntentId: string) => Promise<void>
  report: (message: string, error: unknown) => void
}

export function completedCheckoutInput(session: RetrievedSession, eventId: string): CheckoutSessionCompletedInput {
  return {
    eventId,
    sessionId: session.id,
    mode: session.mode,
    paymentStatus: session.payment_status,
    amountTotalCents: session.amount_total,
    currency: session.currency,
    paymentIntentId: typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null,
    clientReferenceId: session.client_reference_id,
    metadata: session.metadata,
  }
}

/**
 * The cases that must be treated as cases: Stripe says their checkout was paid, or Stripe could not be asked (a paid
 * case is never hidden). A reservation without a checkout page was never offered to the person.
 */
export async function confirmPendingCheckouts(deps: ConfirmDeps, pending: readonly PendingCheckout[]): Promise<ReadonlySet<string>> {
  const shown = new Set<string>()
  for (const purchase of pending) {
    if (!purchase.provider_checkout_session_id) continue
    let session: RetrievedSession
    try {
      session = await deps.retrieveSession(purchase.provider_checkout_session_id)
    } catch (error) {
      deps.report("Stripe could not be asked about a pending checkout", error)
      shown.add(purchase.case_id)
      continue
    }
    if (session.status !== "complete" || session.payment_status !== "paid") continue
    shown.add(purchase.case_id)
    try {
      const input = completedCheckoutInput(session, `reconcile:${session.id}`)
      const result = await fulfilCheckoutSessionCompleted(deps.fulfilment(), input)
      if (result.status === "failed" || result.status === "ignored") {
        deps.report("A paid checkout could not be recorded", result.status === "failed" ? result.error : result.reason)
      } else if (input.paymentIntentId) {
        await deps.afterPaid(input.paymentIntentId)
      }
    } catch (error) {
      deps.report("A paid checkout could not be recorded", error)
    }
  }
  return shown
}
