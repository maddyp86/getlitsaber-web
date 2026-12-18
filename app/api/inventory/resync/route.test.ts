import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const resyncTwoPack = vi.fn();
vi.mock("@/lib/inventory/packSync", () => ({ resyncTwoPack: () => resyncTwoPack() }));

import { GET } from "./route";

function req(auth?: string, ua = "vercel-cron/1.0") {
  const headers: Record<string, string> = { host: "www.getlitsaber.com", "user-agent": ua };
  if (auth) headers.authorization = auth;
  return new Request("https://www.getlitsaber.com/api/inventory/resync", { headers });
}

let info: ReturnType<typeof vi.spyOn>;
let warn: ReturnType<typeof vi.spyOn>;
let error: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.stubEnv("CRON_SECRET", "s3cret");
  resyncTwoPack.mockReset();
  info = vi.spyOn(console, "info").mockImplementation(() => {});
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  error = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("GET /api/inventory/resync", () => {
  it("rejects a missing or wrong secret, and logs it", async () => {
    const res = await GET(req("Bearer nope"));
    expect(res.status).toBe(401);
    expect(resyncTwoPack).not.toHaveBeenCalled();
    expect(String(warn.mock.calls[0])).toContain("unauthorized (cron, www.getlitsaber.com)");
  });

  it("logs a quiet unchanged run too", async () => {
    resyncTwoPack.mockResolvedValue({ status: "unchanged", singles: 2825, twoPack: { from: 1412, to: 1412 } });
    const res = await GET(req("Bearer s3cret", "curl/8"));
    expect(res.status).toBe(200);
    expect(String(info.mock.calls[0])).toContain("unchanged (manual, www.getlitsaber.com)");
  });

  it("logs a skip as a warning and a failure as an error", async () => {
    resyncTwoPack.mockResolvedValueOnce({ status: "skipped", reason: "Shopify Admin API credentials not set" });
    await GET(req("Bearer s3cret"));
    expect(String(warn.mock.calls[0])).toContain("credentials not set");

    resyncTwoPack.mockRejectedValueOnce(new Error("Shopify Admin token request failed: shop_not_permitted"));
    const res = await GET(req("Bearer s3cret"));
    expect(res.status).toBe(500);
    expect(String(error.mock.calls[0])).toContain("shop_not_permitted");
  });
});
