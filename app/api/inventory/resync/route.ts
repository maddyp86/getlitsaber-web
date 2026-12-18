// SERVER ONLY. Resets the 2-Pack's stock to floor(Singles / 2) (ADR-013).
//
// Orders and refunds already resync through their webhooks; this catches
// stock edits made in the Shopify admin (receiving a shipment, a count
// correction), which fire no webhook we listen to. Run daily by Vercel Cron
// (vercel.json; daily is the most Hobby allows, Pro can tighten it); Vercel
// sends `Authorization: Bearer $CRON_SECRET`. Hit it by hand after a stock
// edit: curl -H "Authorization: Bearer $CRON_SECRET" <site>/api/inventory/resync
//
// Every call is logged, success included: a quiet "unchanged" run used to
// leave no trace, so a run that never arrived looked the same as one that did.

import { resyncTwoPack } from "@/lib/inventory/packSync";

export const dynamic = "force-dynamic";

const TAG = "[inventory/resync]";

export async function GET(req: Request): Promise<Response> {
  const host = req.headers.get("host") ?? "unknown host";
  const via = req.headers.get("user-agent")?.startsWith("vercel-cron") ? "cron" : "manual";

  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.error(TAG, "CRON_SECRET is not set");
    return new Response("Server misconfiguration", { status: 500 });
  }
  if (req.headers.get("authorization") !== `Bearer ${secret}`) {
    console.warn(TAG, `unauthorized (${via}, ${host})`);
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const result = await resyncTwoPack();
    const log = result.status === "skipped" ? console.warn : console.info;
    log(TAG, `${result.status} (${via}, ${host})`, JSON.stringify(result));
    return Response.json(result);
  } catch (err) {
    console.error(TAG, `failed (${via}, ${host}):`, err instanceof Error ? err.message : err);
    return Response.json({ status: "failed" }, { status: 500 });
  }
}
