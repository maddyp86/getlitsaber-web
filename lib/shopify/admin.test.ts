import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { adminConfigured, adminFetch, resetAdminTokenCache } from "./admin";

const DOMAIN = "example.myshopify.com";
const fetchMock = vi.fn();

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  resetAdminTokenCache();
  vi.stubEnv("NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN", DOMAIN);
  vi.stubEnv("SHOPIFY_ADMIN_CLIENT_ID", "");
  vi.stubEnv("SHOPIFY_ADMIN_CLIENT_SECRET", "");
  vi.stubEnv("SHOPIFY_ADMIN_API_TOKEN", "");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("adminConfigured", () => {
  it("is false with no credentials", () => {
    expect(adminConfigured()).toBe(false);
  });

  it("is true with a client ID and secret, or a static token", () => {
    vi.stubEnv("SHOPIFY_ADMIN_CLIENT_ID", "id");
    vi.stubEnv("SHOPIFY_ADMIN_CLIENT_SECRET", "secret");
    expect(adminConfigured()).toBe(true);
    vi.stubEnv("SHOPIFY_ADMIN_CLIENT_SECRET", "");
    expect(adminConfigured()).toBe(false);
    vi.stubEnv("SHOPIFY_ADMIN_API_TOKEN", "shpat_x");
    expect(adminConfigured()).toBe(true);
  });
});

describe("client credentials", () => {
  beforeEach(() => {
    vi.stubEnv("SHOPIFY_ADMIN_CLIENT_ID", "id");
    vi.stubEnv("SHOPIFY_ADMIN_CLIENT_SECRET", "secret");
  });

  it("swaps the ID and secret for a token, then reuses it", async () => {
    fetchMock
      .mockResolvedValueOnce(json({ access_token: "tok1", expires_in: 86399, scope: "read_inventory" }))
      .mockResolvedValueOnce(json({ data: { ok: 1 } }))
      .mockResolvedValueOnce(json({ data: { ok: 2 } }));

    expect(await adminFetch("{ a }")).toEqual({ ok: 1 });
    expect(await adminFetch("{ b }")).toEqual({ ok: 2 });

    const [tokenUrl, tokenInit] = fetchMock.mock.calls[0];
    expect(tokenUrl).toBe(`https://${DOMAIN}/admin/oauth/access_token`);
    expect(String(tokenInit.body)).toBe("grant_type=client_credentials&client_id=id&client_secret=secret");
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[1][1].headers["X-Shopify-Access-Token"]).toBe("tok1");
    expect(fetchMock.mock.calls[2][1].headers["X-Shopify-Access-Token"]).toBe("tok1");
  });

  it("renews the token before it expires", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-18T00:00:00Z"));
    fetchMock
      .mockResolvedValueOnce(json({ access_token: "tok1", expires_in: 86399 }))
      .mockResolvedValueOnce(json({ data: {} }))
      .mockResolvedValueOnce(json({ access_token: "tok2", expires_in: 86399 }))
      .mockResolvedValueOnce(json({ data: {} }));

    await adminFetch("{ a }");
    vi.setSystemTime(new Date("2026-12-18T23:58:00Z"));
    await adminFetch("{ b }");

    expect(fetchMock.mock.calls[3][1].headers["X-Shopify-Access-Token"]).toBe("tok2");
  });

  it("gets a fresh token once on a 401", async () => {
    fetchMock
      .mockResolvedValueOnce(json({ access_token: "old", expires_in: 86399 }))
      .mockResolvedValueOnce(json({ errors: "Invalid API key or access token" }, 401))
      .mockResolvedValueOnce(json({ access_token: "new", expires_in: 86399 }))
      .mockResolvedValueOnce(json({ data: { ok: true } }));

    expect(await adminFetch("{ a }")).toEqual({ ok: true });
    expect(fetchMock.mock.calls[3][1].headers["X-Shopify-Access-Token"]).toBe("new");
  });

  it("gets a fresh token once when a cached one is denied a scope", async () => {
    const denied = { errors: [{ message: "Access denied for inventoryLevels field. Required access: `read_inventory` access scope." }] };
    fetchMock
      .mockResolvedValueOnce(json({ access_token: "before", expires_in: 86399 }))
      .mockResolvedValueOnce(json({ data: { warm: true } }))
      .mockResolvedValueOnce(json(denied))
      .mockResolvedValueOnce(json({ access_token: "after", expires_in: 86399 }))
      .mockResolvedValueOnce(json({ data: { ok: true } }));

    await adminFetch("{ warm }");
    expect(await adminFetch("{ inventory }")).toEqual({ ok: true });
    expect(fetchMock.mock.calls[4][1].headers["X-Shopify-Access-Token"]).toBe("after");
  });

  it("does not retry an access-denied answer on a token it just fetched", async () => {
    fetchMock
      .mockResolvedValueOnce(json({ access_token: "fresh", expires_in: 86399 }))
      .mockResolvedValueOnce(json({ errors: [{ message: "Access denied for inventoryLevels field." }] }));
    await expect(adminFetch("{ inventory }")).rejects.toThrow("Access denied");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("names the scopes the store granted when access is denied", async () => {
    fetchMock
      .mockResolvedValueOnce(json({ access_token: "tok", expires_in: 86399, scope: "write_products,write_delivery_customizations" }))
      .mockResolvedValueOnce(json({ errors: [{ message: "Access denied for inventoryLevels field." }] }));
    const err = (await adminFetch("{ inventory }").catch((e: Error) => e)) as Error;
    expect(err.message).toContain("(token scopes: write_products,write_delivery_customizations)");
    expect(err.message).not.toContain("tok,");
  });

  it("reports a refused token request without leaking the secret", async () => {
    fetchMock.mockResolvedValueOnce(
      json({ error: "shop_not_permitted", error_description: "Client credentials cannot be performed on this shop." }, 400)
    );
    const err = await adminFetch("{ a }").catch((e: Error) => e);
    expect((err as Error).message).toContain("Client credentials cannot be performed on this shop.");
    expect((err as Error).message).not.toContain("secret");
  });
});

describe("static token", () => {
  it("sends SHOPIFY_ADMIN_API_TOKEN as is", async () => {
    vi.stubEnv("SHOPIFY_ADMIN_API_TOKEN", "shpat_x");
    fetchMock.mockResolvedValueOnce(json({ data: { ok: 1 } }));
    expect(await adminFetch("{ a }")).toEqual({ ok: 1 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1].headers["X-Shopify-Access-Token"]).toBe("shpat_x");
  });
});
