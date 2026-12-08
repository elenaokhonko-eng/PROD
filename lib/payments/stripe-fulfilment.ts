import type { FulfilmentDeps } from "@/lib/payments/fulfil-checkout-session"
import { reconcilePaymentLifecycleEvents as reconcilePaymentLifecycle } from "@/lib/payments/reconcile-payment-lifecycle"
import type { createServiceClient } from "@/lib/supabase/service"

// The database side of recording a payment, shared by the Stripe webhook and by the check that asks Stripe about a
// checkout whose confirmation has not arrived, so both record it the same way.

export async function reconcilePaymentLifecycleEvents(
  supabase: ReturnType<typeof createServiceClient>,
  paymentIntentId: string,
): Promise<void> {
  await reconcilePaymentLifecycle(
    {
      loadPurchase: async (intentId) => {
        const { data, error } = await supabase
          .from("case_purchases")
          .select("id, case_id")
          .eq("provider_payment_intent_id", intentId)
          .maybeSingle()
        if (error) throw new Error(error.message)
        return data
      },
      loadEvents: async (intentId) => {
        const { data, error } = await supabase
          .from("payment_webhook_events")
          .select("id, event_type, payload")
          .in("event_type", ["charge.refunded", "charge.dispute.created"])
          .in("processing_status", ["received", "failed"])
          .contains("payload", { payment_intent_id: intentId })
          .order("created_at", { ascending: true })
        if (error) throw new Error(error.message)
        return (data ?? []) as Array<{
          id: string
          event_type: "charge.refunded" | "charge.dispute.created"
          payload: Record<string, unknown>
        }>
      },
      markLedger: async (ledgerId, patch) => {
        const { error } = await supabase
          .from("payment_webhook_events")
          .update(patch)
          .eq("id", ledgerId)
        if (error) throw new Error(error.message)
      },
      recordRefund: async (args) => {
        const { error } = await supabase.rpc("record_case_purchase_refund_v1", {
          p_purchase_id: args.purchaseId,
          p_payment_intent_id: args.paymentIntentId,
          p_refunded_amount: args.refundedAmount,
          p_currency: args.currency,
        })
        if (error) throw new Error(error.message)
      },
      recordDispute: async (args) => {
        const { error } = await supabase.rpc("record_case_purchase_dispute_v1", {
          p_purchase_id: args.purchaseId,
          p_payment_intent_id: args.paymentIntentId,
          p_disputed_at: args.disputedAt,
        })
        if (error) throw new Error(error.message)
      },
      nowIso: () => new Date().toISOString(),
    },
    paymentIntentId,
  )
}

export function fulfilmentDeps(supabase: ReturnType<typeof createServiceClient>): FulfilmentDeps {
  return {
    recordWebhookEvent: async (args) => {
      const { data, error } = await supabase.rpc("record_payment_webhook_event", {
        p_payment_provider: "stripe",
        p_provider_event_id: args.providerEventId,
        p_event_type: args.eventType,
        p_case_purchase_id: args.casePurchaseId,
        p_case_id: args.caseId,
        p_processing_status: args.processingStatus,
        p_payload: args.payload,
        p_error: null,
      })
      if (error || !data) {
        throw new Error(error?.message ?? "record_payment_webhook_event failed")
      }
      return data as { id: string; processing_status: string }
    },
    markLedger: async (ledgerId, patch) => {
      const { error } = await supabase
        .from("payment_webhook_events")
        .update(patch)
        .eq("id", ledgerId)
      if (error) throw new Error(error.message)
    },
    completeLegacyPayment: async (args) => {
      const { data, error } = await supabase.rpc("complete_legacy_payment_v1", {
        p_payment_id: args.paymentRowId,
        p_case_id: args.caseId,
        p_owner_user_id: args.ownerUserId,
        p_amount: args.amountSgd,
        p_currency: args.currency,
        p_service_type: args.serviceType,
        p_payment_intent_id: args.paymentIntentId,
      })
      if (error || !data) {
        throw new Error(error?.message ?? "legacy payment identity mismatch")
      }
    },
    loadCase: async (caseId) => {
      const { data, error } = await supabase
        .from("cases")
        .select("id, user_id")
        .eq("id", caseId)
        .maybeSingle()
      if (error) throw new Error(error.message)
      return data
    },
    loadPurchase: async (args) => {
      const { data, error } = await supabase
        .from("case_purchases")
        .select(
          "id, user_id, case_id, product_code, payment_status, amount, currency, provider_checkout_session_id, fulfilment_provider_event_id",
        )
        .eq("id", args.purchaseId)
        .maybeSingle()
      if (error) throw new Error(error.message)
      return data
    },
    upsertPaidPurchase: async (args) => {
      const { data, error } = await supabase.rpc("mark_case_purchase_paid_v1", {
        p_purchase_id: args.purchaseId,
        p_case_id: args.caseId,
        p_product_code: args.productCode,
        p_amount: args.amount,
        p_currency: args.currency,
        p_checkout_session_id: args.checkoutSessionId,
        p_payment_intent_id: args.paymentIntentId,
        p_fulfilment_event_id: args.fulfilmentEventId,
        p_metadata: {
          checkout_product_key: args.checkoutProductKey,
          stripe_event_id: args.fulfilmentEventId,
        },
      })
      if (error || !data) {
        throw new Error(error?.message ?? "upsert_case_purchase_from_provider failed")
      }
      return data as {
        id: string
        user_id: string
        case_id: string
        product_code: string
        payment_status: string
      }
    },
    // The bank pack is generated after the person confirms its facts (run_bank_pack_v1), not here.
    grantReportEntitlement: async (args) => {
      const { error } = await supabase.rpc("grant_self_serve_report_capability_v1", {
        p_case_id: args.caseId,
        p_purchase_ref: args.idempotencyKey,
      })
      if (error) throw new Error(error.message)
    },
    upsertEscalationPackEntitlement: async (args) => {
      const { error } = await supabase.rpc("grant_fidrec_pack_capability_v1", {
        p_case_id: args.caseId,
        p_purchase_ref: args.purchaseRef,
      })
      if (error) throw new Error(error.message)
    },
    nowIso: () => new Date().toISOString(),
  }
}
