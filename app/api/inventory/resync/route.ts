// SERVER ONLY. Resets the 2-Pack's stock to floor(Singles / 2) (ADR-013).
//
// Orders and refunds already resync through their webhooks; this catches
// stock edits made in the Shopify admin (receiving a shipment, a count
// correction), which fire no webhook we listen to. Run daily by Vercel Cron
// (vercel.json; daily is the most Hobby allows, Pro can tighten it); Vercel
// sends `Authorization: Bearer $CRON_SECRET`. Hit it by hand after a stock
// edit: curl -H "Authorization: Bearer $CRON_SECRET" <site>/api/inventory/resync

import { resyncTwoPack } from "@/lib/inventory/packSync";

export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.error("[inventory/resync] CRON_SECRET is not set");
    return new Response("Server misconfiguration", { status: 500 });
  }
  if (req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const result = await resyncTwoPack();
    if (result.status === "skipped") console.warn("[inventory/resync] skipped:", result.reason);
    return Response.json(result);
  } catch (err) {
    console.error("[inventory/resync] failed:", err);
    return Response.json({ status: "failed" }, { status: 500 });
  }
}
