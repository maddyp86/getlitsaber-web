# ADR-013: The 2-Pack Is a Shopify Variant, and Shipping Goes by Order Value

**Status:** Accepted (2026-12-17)
**Supersedes:** the per-unit price floor, the "free shipping on 2+" rule and the
screen-reader-only MSRP label of ADR-009, and the multi-unit pricing exception
of ADR-012 (`multiUnitDiscount` / `multiUnitSaving`, removed from the campaign
types). The rest of ADR-009 (MAP, MSRP anchor, copy bans) and ADR-012 (the
campaign switch) stand.

## Context

Matt's requirements doc (`litsaber-2pack-variant-requirements.md`, 2026-12-17)
asks for the Holiday Sale's $69.99 two-pack to become the regular price, sold
as its own product option, so TikTok Shop, the Meta catalog and creator links
can sell it. Until now the "Two Pack" was quantity 2 of the one Silver variant,
which no catalog channel can list, and the $69.99 price only existed as a
Shopify automatic discount that ended with the campaign.

At the same time Shopify Standard shipping went to $6.99 and the free rate moved
from "two or more units" to "orders of $50 or more", matching TikTok Shop's
threshold.

## Decision

**Two variants on one product, options Color (Silver) and Pack (Single, 2-Pack).**
Created 2026-12-17: the 2-Pack is `gid://shopify/ProductVariant/46885289885903`.
The requirements asked to rename Color to Pack, but Shopify refused: Color is
linked to the category color metafield the catalogs read. Pack was added as a
second option instead, which also leaves room for Gold.

| Pack   | SKU            | Price  | MSRP (struck, labeled) | Shipping |
|--------|----------------|--------|------------------------|----------|
| Single | `LTS-OG-SLV`   | $39.99 | $49.99                 | $6.99 |
| 2-Pack | `LTS-OG-SLV-2` | $69.99 | $99.98                 | Free (order is $50+) |

Free at $50+ applies everywhere in the US. Under $50, Hawaii, Alaska and US
territories pay $12.99 instead of $6.99. (Free there was added the same night,
on Matt's call: Ground Advantage to HI/AK runs $9 to $10, a few dollars over a
lower-48 label, and one rule with no asterisk keeps the cart's "FREE" true
before the address is known. Free orders ship Ground Advantage, never Priority,
which runs $16 to $18.)

- The Single keeps its variant GID, so pixel ids, URLs and the Meta catalog
  item hold.
- The PDP shows the two packs and no stepper. Each pack adds one line of its own
  variant. A cart line is capped at 5 physical units (5 Singles, 2 x 2-Pack).
- **Floor guard is per pack.** A line may never display below N x its pack's
  regular price ($39.99 a Single, $69.99 a 2-Pack). The 2-Pack's per-unit price
  ($35) is below $39.99 by design: this replaces ADR-009's "no displayed unit
  price below $39.99". The storefront never states the per-unit figure.
- **MSRP is labeled.** The struck price reads "MSRP ~~$49.99~~"; the label is
  visible, only the amount is struck. Prices are regular prices: no "Save",
  "Sale" or countdown wording.
- **Shipping by subtotal.** `lib/shipping.ts` mirrors Shopify: under $50 pays
  Standard, $50 or more ships free. Carts are stamped
  `_shipping_variant=threshold`, a value the old `shipping-surcharge-gate`
  Function does not act on, so Shopify's rate conditions alone decide. (Under
  `surcharge` the Function would charge a lone 2-Pack, a one-unit cart.)
- **Shared stock.** The 2-Pack is a normal tracked variant. The orders webhook
  takes two Singles per 2-Pack sold and resets the 2-Pack to floor(Singles / 2);
  refunds with restock reverse it; a daily cron resyncs
  (`lib/inventory/packSync.ts`, Admin API, idempotency keys). Needs
  Admin API credentials (`SHOPIFY_ADMIN_CLIENT_ID` + `SHOPIFY_ADMIN_CLIENT_SECRET`
  of the Dev Dashboard app litsaber-checkout-functions, via the client
  credentials grant; or a static `SHOPIFY_ADMIN_API_TOKEN`) and `CRON_SECRET`;
  without them the sync is a no-op.
- **Analytics carry the SKU.** `offer_selected` is `two_pack` only for one
  2-Pack line; two Singles are now `custom_qty` (they were `two_pack` before
  today). `item_count` counts physical units.
- **Deployable ahead of Shopify.** Until the 2-Pack variant exists, the 2-Pack
  card falls back to two Singles on one line at $79.98, and structured data
  lists only the Single.

## Alternatives rejected

- **Shopify native Bundles.** Not exposed as a variant through the Storefront
  API, does not publish to TikTok Shop or the Meta catalog, and splits into
  component lines at fulfillment (14 oz in Shippo instead of the 11 oz box).
- **Keep a cart discount on quantity 2.** Invisible to catalog channels, and a
  shopper adding two Singles would get it while TikTok could not.

## Known gap

A shopper who adds a Single twice pays $79.98, not $69.99. The cart nudges a
lone Single toward the 2-Pack (one `cartLinesUpdate` swap) once
`TWO_PACK_VARIANT_ID` is set in `lib/cart/catalog.ts`, but does not merge two
Single lines.
