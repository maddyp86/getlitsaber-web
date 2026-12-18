// SERVER ONLY. Shopify Admin GraphQL client, used by the 2-Pack inventory
// sync (lib/inventory/packSync.ts). Needs SHOPIFY_ADMIN_API_TOKEN: a custom
// app token with read_products, read_inventory and write_inventory. Without it
// adminConfigured() is false and callers skip their work (and log why).

const ADMIN_API_VERSION = "2026-10";

export function adminConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN && process.env.SHOPIFY_ADMIN_API_TOKEN);
}

interface AdminResult<T> {
  data?: T;
  errors?: Array<{ message: string }>;
}

export async function adminFetch<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  const domain = process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN;
  const token = process.env.SHOPIFY_ADMIN_API_TOKEN;
  if (!domain || !token) throw new Error("Shopify Admin API is not configured");

  const res = await fetch(`https://${domain}/admin/api/${ADMIN_API_VERSION}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": token },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Shopify Admin API returned HTTP ${res.status}`);

  const json = (await res.json()) as AdminResult<T>;
  if (json.errors?.length) {
    throw new Error(`Shopify Admin GraphQL errors: ${json.errors.map((e) => e.message).join("; ")}`);
  }
  if (!json.data) throw new Error("Shopify Admin API returned no data");
  return json.data;
}
