# ADR-013: Regular Price Returns to $49.99

**Status:** Accepted (2026-12-06), effective 2026-12-18 00:00 Pacific (moved from Dec 17 when the sale was extended a day)
**Supersedes:** the price in ADR-009 ("every unit sells at $39.99, permanently").
ADR-009's offer structure, shipping rule and the $39.99 floor stay.
**Related:** ADR-012 (Holiday Sale 2026), the LITFAM10 repeat-purchase code

## Context

ADR-009 set every unit at $39.99 on 2026-10-05 and showed $49.99 only as a
struck-through MSRP. Matt treats $49.99 as the retail price and $39.99 as a
promotional price. The deciding constraint is the LITFAM10 card printed in
every box: "$10 off" is meant to bring a repeat buyer from $49.99 to $39.99,
and at a $39.99 everyday price it charged $29.99 instead.

## Decision

**Price.** From the moment the Holiday Sale ends (2026-12-18 00:00 Pacific),
the Silver variant sells at **$49.99** in Shopify, with no compare-at price.

| Offer | Price | Anchor | Shipping |
|---|---|---|---|
| Single | $49.99 | none | + $5.99 |
| Two Pack ("Most popular") | $99.98 | none | Free |

An anchor is only shown when it is above the price, so none shows while the
price equals MSRP. `BASE_UNIT_PRICE` in `lib/cart/pricing.ts` is $49.99.

**Floor.** `PRICE_FLOOR` stays $39.99 (MAP). Any later promotion can go down to
it and no further, the same guard as before.

**LITFAM10.** $10 off the order, repeat customers, once each, combines with
nothing. A repeat single is $39.99 (plus shipping) and a repeat Two Pack is
$89.98, both at or above the floor.

**Cutover.** One scheduled step at 2026-12-18 00:00 Pacific: merge this change
to `main`, wait for the production deploy, then set the Shopify price. In that
order, a shopper in the gap sees $49.99 and is charged $39.99, never the
reverse. If the step fails, both sides stay at $39.99 and agree.

**Reference-price copy.** The disclaimer now states $49.99 as the price and
that a struck-through figure next to a lower price is the regular price. It no
longer says the struck figure was never charged.

## Consequences

- Contribution per unit rises by $10; the weekly agent's targets (Supabase
  `litsaber_targets`) and its n8n prompt, tuned for $39.99 in October, need a
  retune.
- Ads, landing copy and any creative that states $39.99 must change at the
  cutover.
- Retail partners keep the $49.99 MSRP, so D2C no longer undercuts them by $10.
