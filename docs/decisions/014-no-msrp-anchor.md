# ADR-014: No MSRP. The Only Struck Price Is the As-Singles Price

**Status:** Accepted (2027-01-01)
**Supersedes:** the MSRP anchor of ADR-009 and the visible "MSRP" label of
ADR-013. Prices, packs, shipping and copy bans from ADR-013 stand.

## Context

The storefront showed a struck-through "MSRP" next to both packs: $49.99 on
the Single and $99.98 on the 2-Pack. Neither figure is a price the product has
sold at since August 2026, and the business does not plan to sell at $49.99
again: $39.99 is the regular price.

On 2027-01-01 TikTok Shop refused the same figures as a strikethrough. Its
Strike-through Pricing Policy only shows a list price it can verify against a
sale at that price within the last 90 days, and Litsaber's only provable price
is $39.99 (seven paid orders, Nov 12 to Dec 28). A struck figure the product
never sells at is the pattern the FTC's reference-price guidance is written
against, whatever it is labeled. Keeping it on the website while TikTok shows
none was also inconsistent across channels.

## Decision

1. **No MSRP anywhere in D2C copy.** The word is gone from the PDP, the cart,
   the disclaimer and page metadata. Wholesale's B2B "$49.99 MSRP" is separate
   and unchanged.
2. **The Single shows $39.99 alone.** Nothing is struck next to it.
3. **The 2-Pack shows $69.99 with $79.98 struck through and no label.** $79.98
   is what the same two units cost bought as Singles, a real current price,
   not a former one. Screen readers get "Bought as Singles:" as hidden text.
   The disclaimer explains the comparison in one sentence.
4. The `PackSpec.msrp` field keeps its name (a rename touches the cart store,
   the offers quote and five test files for no behavior change) but now means
   "units x the Single's regular price". `MsrpPrice` still hides the anchor
   when it is not above the price, which is what hides it on the Single.

## Consequences

- TikTok Shop, Meta and the website now show the same prices with the same
  reference: $39.99, and two-for-$69.99 against $79.98. On the TikTok/Meta
  product the $79.98 is the Shopify compare-at, which the TikTok app syncs as
  the list price and TikTok verifies against a real two-Singles order.
- A future real sale (a time-boxed deal) can strike the regular $39.99,
  because that price is provable. Raising the regular price back to $49.99
  would need real sales at $49.99 first; see TikTok's 90-day rule.
- `components/storefront-copy.test.ts` and the BundleAndCTA tests guard the
  absence of "MSRP" on the PDP.
