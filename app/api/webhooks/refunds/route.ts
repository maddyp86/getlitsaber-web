// SERVER ONLY — Shopify refunds/create webhook receiver.
// Verifies HMAC signature, then fires a PostHog `rebate_refund_granted` event
// when the refund is a $5 rebate payout, so PostHog can report total rebates
// granted and their total value.
//
// Detecting a rebate refund: the refund is treated as a rebate payout when its
// note contains "rebate" (case-insensitive — the reliable, explicit signal ops
// should use) OR its amount equals REBATE_AMOUNT ($5.00, the fixed program
// payout). Add "rebate" to the Shopify refund note to be unambiguous; the
// amount fallback catches un-noted $5 refunds but will also match any unrelated
// exactly-$5 refund, so the note is preferred.

import { createHmac, timingSafeEqual } from "crypto";
import { PostHog } from "posthog-node";
import { getOrderByShopifyId } from "@/supabase/client";
import { syncPackInventoryForRestock } from "@/lib/inventory/packSync";

export const dynamic = "force-dynamic";

// The fixed rebate payout. Kept in sync with the "$5 off" offer.
const REBATE_AMOUNT = 5;

interface ShopifyRefundTransaction {
  amount: string;
  kind: string;
  status: string;
  currency?: string;
}

interface ShopifyRefundLineItem {
  quantity: number;
  /** "no_restock", "cancel", "return" or "legacy_restock". */
  restock_type?: string | null;
  line_item?: { sku?: string | null } | null;
}

interface ShopifyRefund {
  id: number;
  order_id: number;
  note: string | null;
  created_at?: string;
  transactions?: ShopifyRefundTransaction[];
  refund_line_items?: ShopifyRefundLineItem[];
}

/** Lines this refund put back in stock, by SKU. */
function restockedLines(refund: ShopifyRefund): Array<{ sku: string; quantity: number }> {
  return (refund.refund_line_items ?? [])
    .filter((l) => l.restock_type && l.restock_type !== "no_restock" && l.quantity > 0)
    .map((l) => ({ sku: l.line_item?.sku ?? "", quantity: l.quantity }));
}

function verifyShopifyHmac(rawBody: string, headerHmac: string, secret: string): boolean {
  const computed = createHmac("sha256", secret).update(rawBody, "utf8").digest("base64");
  try {
    return timingSafeEqual(Buffer.from(computed), Buffer.from(headerHmac));
  } catch {
    // buffers differ in length — definitely not equal
    return false;
  }
}

// Sum refund transactions — the money returned to the customer. Include both
// "success" and "pending": Authorize.Net can report a refund as pending at
// refunds/create time (it settles later), and a pending rebate refund has still
// been granted, so it should count toward the value. Excludes failure/error.
function refundAmount(refund: ShopifyRefund): number {
  return (refund.transactions ?? [])
    .filter(
      (t) => t.kind === "refund" && (t.status === "success" || t.status === "pending")
    )
    .reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);
}

export async function POST(req: Request): Promise<Response> {
  const secret = process.env.SHOPIFY_WEBHOOK_SECRET;
  if (!secret) {
    console.error("[webhook/refunds] SHOPIFY_WEBHOOK_SECRET is not set");
    return new Response("Server misconfiguration", { status: 500 });
  }

  // 1. Read raw body BEFORE any parsing — HMAC is computed over the exact bytes
  const rawBody = await req.text();

  // 2. Verify signature
  const headerHmac = req.headers.get("x-shopify-hmac-sha256") ?? "";
  if (!verifyShopifyHmac(rawBody, headerHmac, secret)) {
    return new Response("Unauthorized", { status: 401 });
  }

  // 3. Parse only after verification passes
  let refund: ShopifyRefund;
  try {
    refund = JSON.parse(rawBody) as ShopifyRefund;
  } catch (err) {
    console.error("[webhook/refunds] Failed to parse refund JSON", err);
    // Return 200 so Shopify doesn't retry a malformed payload
    return new Response("Bad payload", { status: 200 });
  }

  // A restocked 2-Pack goes back to Shopify as one 2-Pack; its two Singles
  // must go back to the pool (ADR-013). Idempotent per refund id.
  const restocked = restockedLines(refund);
  if (restocked.length > 0) {
    try {
      const sync = await syncPackInventoryForRestock(String(refund.id), restocked);
      if (sync.status !== "skipped") {
        console.info("[webhook/refunds] 2-Pack inventory sync:", refund.id, JSON.stringify(sync));
      } else if (sync.reason !== "no restocked Litsaber lines") {
        console.warn("[webhook/refunds] 2-Pack inventory sync skipped:", refund.id, sync.reason);
      }
    } catch (err) {
      console.error("[webhook/refunds] 2-Pack inventory sync failed, check Singles for refund:", refund.id, err);
    }
  }

  const amount = refundAmount(refund);
  const noteHasRebate = (refund.note ?? "").toLowerCase().includes("rebate");
  const amountMatches = Math.abs(amount - REBATE_AMOUNT) < 0.001;
  const isRebateRefund = noteHasRebate || amountMatches;

  // Not a rebate payout — acknowledge and ignore (this topic fires on ALL refunds).
  if (!isRebateRefund) {
    return new Response(JSON.stringify({ received: true, rebate: false }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  const orderId = String(refund.order_id);
  const matchedBy = noteHasRebate ? "note" : "amount";

  // Recover the stitched distinct_id and order number from the mirrored order.
  // No email: personal data never goes to PostHog.
  const order = await getOrderByShopifyId(orderId);
  const stitchedId = order?.distinct_id?.trim();
  const canStitch = !!stitchedId && !stitchedId.startsWith("order_") && !stitchedId.includes("@");
  const distinctId = canStitch ? (stitchedId as string) : "order_" + orderId;
  const currency = refund.transactions?.[0]?.currency || order?.currency || "USD";

  const posthogToken = process.env.NEXT_PUBLIC_POSTHOG_TOKEN;
  const posthogHost = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com";

  if (posthogToken) {
    const posthog = new PostHog(posthogToken, { host: posthogHost });
    try {
      posthog.capture({
        distinctId,
        event: "rebate_refund_granted",
        properties: {
          order_id: orderId,
          order_number: order?.order_number ?? null,
          refund_amount: amount,
          currency,
          matched_by: matchedBy,
          source: "rebate-page",
        },
      });
      // Flush before the serverless function freezes — unflushed events are lost
      await posthog.shutdown();
    } catch (err) {
      console.error("[webhook/refunds] PostHog capture failed:", err);
      // Continue — analytics failure must not surface as a non-200 to Shopify
    }
  } else {
    console.warn("[webhook/refunds] NEXT_PUBLIC_POSTHOG_TOKEN not set — skipping event");
  }

  return new Response(JSON.stringify({ received: true, rebate: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
