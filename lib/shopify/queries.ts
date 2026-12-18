import { shopifyFetch } from "./client";
import type { ShopifyProduct, ShopifyProductResponse } from "./types";
import { resolvePackOffers, type PackOffer } from "@/lib/cart/catalog";

export const GET_PRODUCT_BY_HANDLE = `
  query GetProductByHandle($handle: String!) {
    product(handle: $handle) {
      id
      title
      handle
      variants(first: 10) {
        edges {
          node {
            id
            title
            sku
            availableForSale
            price {
              amount
              currencyCode
            }
            compareAtPrice {
              amount
              currencyCode
            }
          }
        }
      }
    }
  }
`;

export async function getProductByHandle(
  handle: string
): Promise<ShopifyProduct | null> {
  if (!process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN) return null;
  const data = await shopifyFetch<ShopifyProductResponse>(
    GET_PRODUCT_BY_HANDLE,
    { handle }
  );
  return data.product;
}

/** The Litsaber OG product handle. */
export const LITSABER_HANDLE = "litsaber-og";

/**
 * The PDP offers (Single, 2-Pack) for Litsaber OG, plus the product. Without
 * Shopify configured (local dev) the offers fall back to catalog prices and
 * show as available, so the buy UI still renders.
 */
export async function getLitsaberOffers(): Promise<{ product: ShopifyProduct | null; offers: PackOffer[] }> {
  const shopifyConfigured = Boolean(process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN);
  const product = await getProductByHandle(LITSABER_HANDLE);
  const variants = product?.variants.edges.map((e) => e.node) ?? [];
  return { product, offers: resolvePackOffers(variants, { shopifyConfigured }) };
}
