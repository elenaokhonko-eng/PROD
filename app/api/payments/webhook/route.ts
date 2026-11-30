import { NextResponse, type NextRequest } from "next/server"
import Stripe from "stripe"
import { createServiceClient } from "@/lib/supabase/service"
import { fulfilCheckoutSessionCompleted } from "@/lib/payments/fulfil-checkout-session"
import { fulfilmentDeps, reconcilePaymentLifecycleEvents } from "@/lib/payments/stripe-fulfilment"
import { safeErrorText } from "@/lib/server/safe-error"

export const dynamic = "force-dynamic"

export async function POST(request: NextRequest) {
  // An unsigned request is refused before anything else, so it gets 400 even where Stripe is not configured yet
  // (production while paid stages are off had answered 500).
  const signature = request.headers.get("stripe-signature")
  if (!signature) {
    return new NextResponse("Missing stripe-signature header", { status: 400 })
  }

  const stripeSecret = process.env.STRIPE_SECRET_KEY
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
  if (!stripeSecret || !webhookSecret) {
    return NextResponse.json({ error: "Stripe not configured" }, { status: 500 })
  }

  const stripe = new Stripe(stripeSecret, { apiVersion: "2024-06-20" })

  const buf = await request.arrayBuffer()
  const rawBody = Buffer.from(buf).toString("utf8")

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret)
  } catch (err) {
    console.error("[payments] webhook signature error:", safeErrorText(err))
    return new NextResponse("Invalid signature", { status: 400 })
  }

  try {
    const supabase = createServiceClient()
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session
        const paymentIntentId =
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : session.payment_intent?.id ?? null

        const result = await fulfilCheckoutSessionCompleted(
          fulfilmentDeps(supabase),
          {
            eventId: event.id,
            sessionId: session.id,
            mode: session.mode,
            paymentStatus: session.payment_status,
            amountTotalCents: session.amount_total,
            currency: session.currency,
            paymentIntentId,
            clientReferenceId: session.client_reference_id,
            metadata: session.metadata,
          },
        )

        if (result.status === "failed") {
          console.error("[payments] checkout fulfilment failed:", result.error)
          return new NextResponse("Webhook handler failed", { status: 500 })
        }
        if (
          paymentIntentId &&
          (result.status === "processed" || result.status === "duplicate")
        ) {
          await reconcilePaymentLifecycleEvents(supabase, paymentIntentId)
        }

        break
      }
      case "payment_intent.succeeded": {
        const pi = event.data.object as Stripe.PaymentIntent
        const { error } = await supabase.rpc("record_payment_webhook_event", {
          p_payment_provider: "stripe",
          p_provider_event_id: event.id,
          p_event_type: event.type,
          p_case_purchase_id: null,
          p_case_id: null,
          p_processing_status: "processed",
          p_payload: { payment_intent_id: pi.id },
          p_error: null,
        })
        if (error) throw new Error(error.message)
        break
      }
      case "checkout.session.expired": {
        const session = event.data.object as Stripe.Checkout.Session
        const { data: ledger, error: ledgerError } = await supabase.rpc("record_payment_webhook_event", {
          p_payment_provider: "stripe",
          p_provider_event_id: event.id,
          p_event_type: event.type,
          p_case_purchase_id: session.metadata?.case_purchase_id ?? null,
          p_case_id: session.metadata?.case_id ?? null,
          p_processing_status: "received",
          p_payload: { session_id: session.id },
          p_error: null,
        })
        if (ledgerError || !ledger) {
          throw new Error(ledgerError?.message ?? "Failed to record expired Checkout session")
        }

        const paymentRowId = session.metadata?.payment_row_id
        const casePurchaseId = session.metadata?.case_purchase_id
        if (paymentRowId && casePurchaseId) {
          const { error } = await supabase.rpc("cancel_checkout_reservation_v1", {
            p_purchase_id: casePurchaseId,
            p_legacy_payment_id: paymentRowId,
            p_checkout_session_id: session.id,
          })
          if (error) throw new Error(error.message)
        }

        const ledgerId = (ledger as { id?: string }).id
        if (!ledgerId) throw new Error("Expired Checkout ledger has no id")
        const { error: processedError } = await supabase
          .from("payment_webhook_events")
          .update({
            processing_status: "processed",
            error: null,
            processed_at: new Date().toISOString(),
          })
          .eq("id", ledgerId)
        if (processedError) throw new Error(processedError.message)
        break
      }
      case "charge.refunded": {
        const charge = event.data.object as Stripe.Charge
        const paymentIntentId =
          typeof charge.payment_intent === "string"
            ? charge.payment_intent
            : charge.payment_intent?.id ?? null
        const { error } = await supabase.rpc("record_payment_webhook_event", {
          p_payment_provider: "stripe",
          p_provider_event_id: event.id,
          p_event_type: event.type,
          p_case_purchase_id: null,
          p_case_id: null,
          p_processing_status: paymentIntentId ? "received" : "ignored",
          p_payload: {
            charge_id: charge.id,
            payment_intent_id: paymentIntentId,
            amount_refunded: charge.amount_refunded,
            currency: charge.currency,
          },
          p_error: paymentIntentId ? null : "Refunded charge has no PaymentIntent",
        })
        if (error) throw new Error(error.message)
        if (paymentIntentId) {
          await reconcilePaymentLifecycleEvents(supabase, paymentIntentId)
        }
        break
      }
      case "charge.dispute.created": {
        const dispute = event.data.object as Stripe.Dispute
        const paymentIntentId =
          typeof dispute.payment_intent === "string"
            ? dispute.payment_intent
            : dispute.payment_intent?.id ?? null
        const { error } = await supabase.rpc("record_payment_webhook_event", {
          p_payment_provider: "stripe",
          p_provider_event_id: event.id,
          p_event_type: event.type,
          p_case_purchase_id: null,
          p_case_id: null,
          p_processing_status: paymentIntentId ? "received" : "ignored",
          p_payload: {
            dispute_id: dispute.id,
            charge_id: typeof dispute.charge === "string" ? dispute.charge : dispute.charge.id,
            payment_intent_id: paymentIntentId,
            disputed_at: new Date(event.created * 1000).toISOString(),
            amount: dispute.amount,
            currency: dispute.currency,
          },
          p_error: paymentIntentId ? null : "Dispute has no PaymentIntent",
        })
        if (error) throw new Error(error.message)
        if (paymentIntentId) {
          await reconcilePaymentLifecycleEvents(supabase, paymentIntentId)
        }
        break
      }
      default:
        break
    }

    return NextResponse.json({ received: true })
  } catch (err) {
    console.error("[payments] webhook handler error:", safeErrorText(err))
    return new NextResponse("Webhook handler failed", { status: 500 })
  }
}
