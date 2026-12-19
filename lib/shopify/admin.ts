// SERVER ONLY. Shopify Admin GraphQL client, used by the 2-Pack inventory
// sync (lib/inventory/packSync.ts).
//
// Auth, either of:
//   SHOPIFY_ADMIN_CLIENT_ID + SHOPIFY_ADMIN_CLIENT_SECRET (preferred): the
//     Dev Dashboard app "litsaber-checkout-functions". The client credentials
//     grant swaps them for an access token that lasts 24 hours; it is cached
//     here and renewed before it expires. Shopify no longer creates admin
//     custom apps, so this is the supported route for our own store.
//   SHOPIFY_ADMIN_API_TOKEN: a static token from an older admin custom app.
//
// The app needs read_products, read_inventory and write_inventory. Without
// credentials adminConfigured() is false and callers skip their work.

const ADMIN_API_VERSION = "2026-10";

/** Renew this long before Shopify's stated expiry, so a slow request never carries a dead token. */
const RENEW_EARLY_MS = 5 * 60 * 1000;

interface CachedToken {
  token: string;
  expiresAt: number;
  /** Scopes Shopify says the token carries: what the store granted, not what the app asks for. */
  scope?: string;
}

let cached: CachedToken | null = null;

function storeDomain(): string | undefined {
  return process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN;
}

function clientCredentials(): { id: string; secret: string } | null {
  const id = process.env.SHOPIFY_ADMIN_CLIENT_ID;
  const secret = process.env.SHOPIFY_ADMIN_CLIENT_SECRET;
  return id && secret ? { id, secret } : null;
}

export function adminConfigured(): boolean {
  return Boolean(storeDomain() && (clientCredentials() || process.env.SHOPIFY_ADMIN_API_TOKEN));
}

/** For tests: forget the cached token. */
export function resetAdminTokenCache(): void {
  cached = null;
}

interface TokenResponse {
  access_token?: string;
  scope?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

async function fetchClientCredentialsToken(domain: string, id: string, secret: string): Promise<CachedToken> {
  const res = await fetch(`https://${domain}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret }).toString(),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as TokenResponse;
  if (!res.ok || !json.access_token) {
    // Never include the secret or a token in the message.
    const reason = json.error_description ?? json.error ?? `HTTP ${res.status}`;
    throw new Error(`Shopify Admin token request failed: ${reason}`);
  }
  const lifetimeMs = (json.expires_in ?? 86399) * 1000;
  return { token: json.access_token, expiresAt: Date.now() + lifetimeMs - RENEW_EARLY_MS, scope: json.scope };
}

async function accessToken(domain: string, forceNew = false): Promise<string> {
  const creds = clientCredentials();
  if (!creds) {
    const token = process.env.SHOPIFY_ADMIN_API_TOKEN;
    if (!token) throw new Error("Shopify Admin API is not configured");
    return token;
  }
  if (!forceNew && cached && cached.expiresAt > Date.now()) return cached.token;
  cached = await fetchClientCredentialsToken(domain, creds.id, creds.secret);
  return cached.token;
}

interface AdminResult<T> {
  data?: T;
  errors?: Array<{ message: string }>;
}

async function postGraphql(domain: string, token: string, query: string, variables?: Record<string, unknown>) {
  return fetch(`https://${domain}/admin/api/${ADMIN_API_VERSION}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": token },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });
}

function isAccessDenied(json: AdminResult<unknown>): boolean {
  return Boolean(json.errors?.some((e) => /access denied/i.test(e.message)));
}

export async function adminFetch<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  const domain = storeDomain();
  if (!domain || !adminConfigured()) throw new Error("Shopify Admin API is not configured");

  const usingCachedToken = Boolean(clientCredentials() && cached && cached.expiresAt > Date.now());
  let res = await postGraphql(domain, await accessToken(domain), query, variables);
  // A cached client-credentials token can be revoked early (secret rotated,
  // app reinstalled). Get a fresh one and try once more.
  let refreshed = false;
  if (res.status === 401 && clientCredentials()) {
    res = await postGraphql(domain, await accessToken(domain, true), query, variables);
    refreshed = true;
  }
  if (!res.ok) throw new Error(`Shopify Admin API returned HTTP ${res.status}`);

  let json = (await res.json()) as AdminResult<T>;
  // A token carries the scopes granted when it was issued, so one cached from
  // before a scope approval is denied the new scopes for up to a day. A fresh
  // token picks the approval up; try once more with one.
  if (isAccessDenied(json) && usingCachedToken && !refreshed) {
    res = await postGraphql(domain, await accessToken(domain, true), query, variables);
    if (!res.ok) throw new Error(`Shopify Admin API returned HTTP ${res.status}`);
    json = (await res.json()) as AdminResult<T>;
  }
  if (json.errors?.length) {
    // On a denial, name the scopes the store actually granted (names only,
    // never the token): a scope the app asks for but the store has not
    // approved shows up here as missing.
    const granted = isAccessDenied(json) && cached?.scope !== undefined ? ` (token scopes: ${cached.scope || "none"})` : "";
    throw new Error(`Shopify Admin GraphQL errors: ${json.errors.map((e) => e.message).join("; ")}${granted}`);
  }
  if (!json.data) throw new Error("Shopify Admin API returned no data");
  return json.data;
}
