# Litsaber Website Rebuild — Working Memory

A live log of the build, decisions made, and story beats captured along the way. Use this as the source for content posts and interview narratives. Updated phase by phase.

---

## Revision Log

**2026-11-28 — The internal link tagged the owner's visits, it never stopped recording them.** Matt asked why his sessions still showed in PostHog after opening the site with `?internal=<token>`. The token matched the live bundle and the person was flagged, so nothing was "broken"; the design was. `setInternalOrTestUser()` only sets a person property that the "filter internal and test users" toggle reads. Every event and every session recording was still captured, and anything that skips the toggle (Activity, replay lists, raw SQL in the weekly agent) showed it. Two real leaks sat on top: the landing `$pageview` was sent a few ms after the `$set` and ingested without the flag, and any visit before the flag was personless, so both counted as a shopper even with the filter on. Fix: the flag is read before posthog-js loads and a flagged browser never loads it (no events, no recordings). `?internal=off` turns tracking back on. Carts from a flagged browser still carry `_internal`, so test orders stay marked internal by the webhook, on the fallback `order_<id>` id since there is no visitor id. Preview and localhost hosts are unchanged and still report to the test project. Trade-off accepted: instrumentation cannot be checked on production from a flagged browser; use a preview, or `?internal=off` first.

**2026-11-28 — Campaign images get slots, because "at the front" stopped being enough.** Hours after the holiday images went to the front of the gallery, Matt wanted the hand-held photo back in slot 2 (sale image, hand-held, Key Features) and the light-show clip down in slot 6. A single insert point could not interleave campaign and regular images, so campaign gallery entries now take an optional `slot` (the final 1-based position) and `mergeGallery()` places them, with tests. The light-show clip moved behind the packaging shots in `GALLERY_IMAGES` itself, so it stays in slot 4 after the campaign ends.

**2026-11-28 — "$10 off every Litsaber" promised more than the offer.** The PDP sale banner's offer line could be read as $10 off each unit, so $20 off a Two Pack, when the Two Pack takes $9.99 off once. It now reads "$10 off a single or a 2-pack, plus free US shipping", matching the homepage hero's wording. Copy that states a saving should say what the saving applies to.

**2026-11-27 — Holiday gallery: the campaign images now lead.** Matt replaced the plain gift shot with two graphics, a Holiday Sale image (the gift scene with the offer on it) and a Key Features callout image, and asked for them in gallery slots 1 and 2. Both went into the campaign config's `gallery`, and `CAMPAIGN_INSERT_AT` moved from 2 to 0, so campaign images open the gallery while the campaign is live and the regular lead image and light-show clip follow. Because both live in the campaign layer, both leave the gallery when the campaign ends; if Key Features should stay, it moves to `GALLERY_IMAGES`. Two things the repo's own rules caught. The sale image's Blob file is `litsaber-holiday-deal.jpg`, and the copy guard (`storefront-copy.test.ts`) banned "deal" anywhere in the campaign config, file names included. Matt's call: a file name is not copy, so the guard now drops the argument of `mediaUrl()`/`videoUrl()` before scanning and still checks every word a shopper reads (a new test pins both halves). This follows the existing `cloud.png` exemption. And the first Key Features image said "carts", banned by the 2026-11-15 ad-review sweep, so it was remade with "aroma cartridges" and uploaded as `litsaber-key-features.jpg`. Lesson on ordering: `holiday-gift-shot.jpg` was deleted from Blob before this change was live, while production still referenced it. Delete an asset only after the code that drops it has shipped.

**2026-12-12 — The announcement bar stopped printing two messages on top of each other.** The bar cross-faded its rotating lines, so for half a second both were at partial opacity in the same spot and read as garbled text; a paid visitor landing mid-rotation saw that first. The lines now hand over in sequence: the outgoing one fades out in 300ms and the incoming one waits 300ms before fading in. Same DOM, same reserved height, one extra `delay` class.

**2026-12-12 — Holiday Sale extended one day, to Thu Dec 17.** Matt moved the end from Dec 16 to Dec 17, 11:59pm Pacific, to give the relaunched paid test a full extra day. Because the campaign is one config file, the storefront change was the `end` timestamp, phase E of the bar and four labels in `lib/campaign/holiday2026.ts`, plus the tests. The Shopify automatic discount "Holiday Sale" was moved to the same instant (2026-12-18 08:00 UTC) so checkout and storefront still end together. Known gap: the gallery's holiday image has "Ends Dec 16" baked into the artwork; Matt chose to leave the images as they are.

**2026-11-21 — Holiday Sale 2026: built as a switch, not a replacement.** Matt handed over a holiday package (new hero, sitewide bar, $69.99 Two Pack, free shipping on every order) and one requirement that shaped everything: be able to flip back to the regular site without rebuilding it. So nothing was replaced. A campaign layer (`lib/campaign/`) holds the holiday config and one decision, "is a campaign active", and every holiday behaviour branches on it. The switch is a boolean in Vercel Edge Config beside `maintenanceMode`, with a second key for previews, an automatic end on Dec 16 at 11:59pm Pacific, and fail-closed behaviour if the switch cannot be read (ADR-012).

**The interesting part was that the storefront was built to refuse this sale.** ADR-009's floor guard clamps any Shopify cart line below $39.99 a unit back up and raises an alarm, which is exactly what a $69.99 Two Pack is. Left alone, the cart would have shown $79.98 while checkout charged $69.99. The fix moves the floor by the campaign's $9.99 on orders of two or more and by nothing else, so the guard still catches a mispriced single or a doubly discounted pack.

**Two requests could not be done as asked, and both had a cheaper answer.** "Set the 2-pack price at the product level" is impossible because the Two Pack is quantity 2 of one variant, not a product; the answer is one Shopify automatic discount, the same mechanism as the expired "Buy 2, Save $9.99" from May. And free shipping on singles needed no Shopify change at all: the delivery Function only charges when the cart stamp reads `surcharge`, so the campaign stamps a different value. The existing re-stamp on hydrate, written for the shipping A/B, turned out to be what makes Dec 17 safe: a holiday cart still open that day gets its surcharge stamp back.

**Small catches.** The reference HTML used stand-in fonts; in the site's real Monoton, "THE HOLIDAYS" at the specified 48px is 400px wide and ran off a 390px phone, so mobile sizes are capped by viewport width. React's `cache()` does not exist in the test build of React, so the pure switch logic lives in its own module. And the struck price was in the markup twice (a hidden copy for screen readers plus the visible one), which is why the live page text read "$49.99 $49.99"; the label now sits inside the one struck element.

**2026-11-22 — Shopify side of the Holiday Sale is live before the storefront.** With Matt's go-ahead, LITFAM10 was deactivated (the last active code) and the automatic discount "Holiday Sale" was created: $9.99 off the Silver variant, minimum quantity 2, once per order, no combining, ending at the same instant as the storefront campaign (2026-12-17 08:00 UTC). Checked on the preview: a Two Pack reads $69.99 in the cart and Shopify's own checkout shows "HOLIDAY SALE (-$9.99)", subtotal $69.99. The known gap until the switch is flipped: the regular production site still displays $79.98 while checkout already charges $69.99.

**2026-11-22 — Holiday headline fitted to a column by measuring the real fonts.** Matt's spec wanted "LIGHT UP" and "THE HOLIDAYS" to share the same left and right edges in a column of clamp(420px, 34vw, 620px). The reference file's ratios were for stand-in fonts, so the two lines were measured in the browser with the site's own faces at 1000px: the inked width is 3.365em for "LIGHT UP" (Stellar Bold) and 8.278em for "THE HOLIDAYS" (Monoton). The h1 is a CSS size container and each line's font-size is column width divided by that number (29.7cqw and 12.07cqw), with a small negative margin to cancel each face's left side bearing. Measured at 1024, 1280, 1440, 1920, 2560 and 390 wide: both lines land within half a pixel of the column edges, and the string lights span the same width. The announcement bar went from thin white-on-black to solid cyan with bold dark text (44px desktop, 38px mobile), one colour throughout. The wider 3960x1800 hero image went in the same day, but not with the `cover` the spec asked for: on a 2560px window `cover` scales the image by width, which made the products 94% of the hero height and put the bow under the header. The image is sized by the hero's height instead and anchored right, with one `max()` in CSS that slides it further right whenever the red Litsaber would come within 6% of the text column. Products are 66% of the hero height at every desktop width.

**2026-11-07 — The age gate button was dead, not the cookie.** Two more visitors were locked out on phones after the October fixes (an iPhone on Oct 29 tapping "I AM 21+" 28 times across five reloads, a Samsung on Oct 17), both first-time, both with the button turning cyan and the dialog never closing. The cookie code was fine. The cause was React's hydration fallback: when the server HTML and the client render disagree (a content blocker, translation or accessibility tool inserting a node at the top of the body is the usual phone-side cause), React 18 throws the page away and rebuilds it on the client. The gate's confirm handler was bound by an inline script to the server-rendered button, React replaced that button with a fresh node, and React never re-executes client-rendered scripts, so every tap from then on, on every reload, did nothing; nothing in React wired that button. Reproduced on the real build by prepending one empty element to the body before hydration (React errors 418 and 423, dead button). Fix: the controller now installs a delegated document-level click handler that confirms whatever button is in the DOM, and both handlers run one shared routine (the inline script carries its serialised source, so they cannot drift). The failures had been invisible because PostHog exception capture is off and effects run too late to see hydration errors, so a head script now buffers React hydration errors and a tracker sends `hydration_failed`. The Windows visitor from Oct 7 had a Chinese browser locale, which fits Chrome page translation triggering the same mechanism rather than blocked cookies. Verified with a new browser check (`pnpm check-age-gate`) that loads the built site on an iPhone profile with a prepended body node. Separate note for later: Safari caps script-set cookies at 7 days, and at 24 hours for traffic from Facebook, Instagram and TikTok links, so iPhone visitors are re-prompted far sooner than 30 days; a server-set cookie avoids that.

**2026-10-13 — Roadmap Phase 4: "Buy Now" meant "buy everything".** Buy Now reused the add-to-cart path, and the cart persists between visits by design. So a shopper with a Single left in their cart from an earlier visit who chose Single and tapped Buy Now reached Shopify checkout with two units at $79.98, the page having promised $39.99 plus shipping. Confirmed by driving a headless browser to the live checkout page and reading the summary, without entering any details. The fix gives Buy Now its own one-off Shopify cart with exactly the selected units, carrying the same attribution and shipping stamp, so the shopper's cart stays as they left it. It also picked up the affiliate `?discount=` passthrough, which only the cart route had.

**2026-10-12 — Chasing a slow tap found a visitor locked out by the age gate.** The homepage INP outliers were all "I AM 21+" clicks, and all from one session: a Windows Chrome visitor from chatgpt.com who clicked the button 234 times over 90 minutes and never got in. The October 6 rewrite (server-rendered gate, inline confirm before hydration) had two cookie blind spots. With cookies blocked, an early confirm closed the gate, then React hydrated, found no cookie and reopened it, and the inline handler's duplicate guard ignored every tap after that. Where reading cookies throws, the controller crashed the whole site. Both reproduced in headless Chrome by overriding `document.cookie`, then fixed: a confirmation on this page counts even without a saved cookie, and cookie access cannot throw. The gate stays fail-closed: a new page load asks again when there is no cookie. The slow-tap metric was only the thread to pull; the real defect was a lockout no performance number would have shown.

**2026-10-11 — Roadmap Phase 3: the slow-page numbers described a page that no longer exists.** The audit's p75 INP (752 ms desktop, 326 ms mobile) came from field data gathered before October 6, when phones downloaded 2 to 14MB original photos and the gallery and age gate had not been fixed. Profiling the current build with a Chrome DevTools Protocol harness (real taps, 4x CPU and a slow network, five fresh loads per profile) put every product-page control's median at 24 to 104 ms on a throttled phone and 16 to 48 ms on desktop; Add to Cart is the slowest. Since the deploy, only 7 field samples exist, and both slow ones (1,096 and 272 ms, both iPhones) came from gallery and lightbox taps. PostHog was recording INP with no attribution, so it could not say which element was slow. The lesson: re-baseline field data after a fix lands before optimising against it. Two smaller beats from the same change: the lightbox's full-screen blur looked "invisible" in theory (97% black on top) but screenshots showed the page clearly through it without the blur, so it became solid black instead of simply removed. And Matt's phone test found zoomed panning "jumps around": the pan set the zoom origin to the finger's absolute position, which snaps the view wherever a finger lands and moves the photo against the drag. Keeping the photo point under the finger means moving the origin by -dx / (zoom - 1).

**2026-10-06 — Roadmap Phase 2: a zoom tap that blanked the whole PDP, and a 14MB photo behind "Previous".** Testing the repaired gallery in a scripted headless Chrome at three widths (throttled and not) caught two things a manual click-through would likely have missed. (1) Tapping the photo inside the lightbox computed the zoom point inside a `setState` updater; React clears `e.currentTarget` once the handler returns, so the updater threw, and with no error boundary the whole product page unmounted, buy buttons included. Fixed, and the gallery now sits in its own error boundary. (2) Preloading neighbours made arrows instant, but the first slide's "previous" neighbour wraps to the last photo, which is a 13.8MB original (image optimization has been off since June 23). On a slow profile the real starvation came from the thumbnail strip: native lazy loading pulled ~8 full-size originals for 60px tiles in parallel with the main photo. Fix: the photo on screen loads first; neighbours, tiles and video preview frames follow, and tiles load only when visible in the strip. Also: a failed `play()` fires `pause`, which silently reset the video's error state to "idle", so the error fallback never showed until `onPause` learned to respect `video.error`.

**2026-10-06 — Order email back on the PostHog person (owner decision).** Phase 6 removed every email path to PostHog per the roadmap. Matt chose to restore one: the orders webhook calls `identify()` with the paid order's email on the buyer's anonymous visitor id, so buyers are recognisable and a repeat buyer's devices merge. It is a person property only; events, the storefront and the refunds webhook stay email-free, and names, addresses and phones never go. The link from order to browsing session never depended on email: the cart carries the anonymous id.

**2026-10-06 — Roadmap Phase 6: the analytics were leaking emails and missing two thirds of PDP pageviews.** Three findings worth keeping. (1) posthog-js was on the default `capture_pageview: true`, which only records full loads, so 63% of sessions that reached the PDP via in-app links had no PDP pageview; `history_change` fixes it and starts from the landing path, so Next's own `replaceState` on load is not a second view. (2) `identifyByEmail` made shoppers' emails their PostHog distinct id, and both Shopify webhooks also sent email; the purchase join never needed it, because the cart already carries the anonymous `$device_id` the browsing events use. (3) The "6 purchase people vs 3 orders" gap was test orders placed through the live checkout and deleted afterward (deleting an order never retracts its event), several on fallback `order_<id>` ids that each became a person. Fixes: purchase only for paid orders; test, internal-browser (`_internal` cart stamp) and internal-tagged orders marked `$internal_or_test_user`; fallback-id purchases no longer create persons; a return from `checkout.getlitsaber.com` carries the stored original source instead of reading as a new referral. Verification gotcha: headless Chrome's default user agent is dropped by posthog-js as a bot, and preview builds report to a separate PostHog project ("Litsaber - Test"), so a "missing" test event can be either.

**2026-10-06 — Roadmap Phase 5: the "unresponsive" age gate taps all worked; the gate was just late.** The audit flagged 12 visitors with an unresponsive click on "I AM 21+". PostHog had 17 `$dead_click`s on it, and every one of those visitors fired `age_gate_confirmed` within half a second of the flag: same click. The detector calls a click dead when nothing changes after it, and the click handler removed the whole dialog synchronously, before PostHog's own listener ran. The real problem sat underneath: the gate rendered from a `useEffect`, so on a throttled phone it appeared ~3.3 s after the page painted, an ungated window that is also a compliance gap. The gate is now server-rendered and fail-closed, a head script hides it before paint for verified visitors, and an inline handler confirms before React hydrates. Measured with a zero-dependency Chrome DevTools Protocol harness (Event Timing + long tasks under 4x CPU throttle): gate visible 5.7 s → 1.45 s, tap to close 156 → 88 ms. Closing on the next animation frame, after the click finishes dispatching, is what lets analytics see the click succeed.

**2026-10-06 — Roadmap Phase 0 and 1: the site made five different dispatch promises.** Verifying what was live before touching anything paid off twice. First, the audit-driven roadmap said the build was "aluminum + steel", but #77 had already recorded Matt's correction that the device has no steel; building on the roadmap would have reintroduced a false material claim. Second, the dispatch inventory found 24 hours (StatBar, Editions card, PDP trust line and swatch, The Tech CTA, homepage FAQ, contact FAQ), same-day (About), 1 business day (policy summary), 1–2 days with "up to 5 during launches" (PDP accordion) and up to 5 days processing plus 7 in transit (policy section 01). Colors were 12 in two places and 10 everywhere else, and cart compatibility was stated three ways ("up to 95%", "roughly ninety-five percent", "95 to 99%"). All now say what Matt confirmed: ships within 2 business days, USPS Ground Advantage, 2–5 days in transit; 10 colors; one shared `COMPATIBILITY_STATEMENT` (pending his sign-off). The retired claims live in one list (`lib/copy/retiredClaims.ts`) that both a source-level test and a rendered-page script (`pnpm check-promises <url>`) read, so the checks cannot drift apart. Small catch: the compatibility line on The Tech held a non-breaking space mid-sentence, which is why an exact-match replace missed it the first time.

**2026-10-05 — Repriced to a flat $39.99 MAP, and the "two purchase events" mystery was never lost events.** The storefront moved from a $49.99 base with a five-step discount ladder (down to $36 a unit) plus a $5 welcome popup to one permanent price, $39.99, with $49.99 shown only as a struck-through MSRP. Two offers remain: the single, and a "Most popular" 2-pack whose only perk is free shipping. ADR-009 has the full call.

**The design choice worth remembering: the floor lives in one function, and the cart enforces it on Shopify's numbers too.** Shopify charges, the storefront only mirrors. So the floor is applied twice: once on every price the storefront computes (a misconfigured sub-$39.99 variant is shown at $39.99), and once on Shopify's own cart line totals, which are shown at the floor while `price_floor_violation` fires. The old fixed-amount tier discounts made the risk concrete: left on at the new base, $9.99 off a 2-pack would have charged $69.99, $35 a unit, with nothing in the UI to say so.

**On analytics, reading what landed beat reading the code again, and then reading the store beat reading the analytics.** The ended experiment saw "about a dozen orders but only 2 purchase events." PostHog has a `purchase` for every order number from #1030 to #1041, so nothing was lost in transit. The first pass read those 12 as real and explained the gap with attribution: no visitor id on the cart (#1035, #1038, #1039), buyers bucketed into both arms (#1036, #1037), leaving #1040 and #1041 as the "2". Once the Shopify connector worked, the store told a simpler story: **Shopify holds exactly four orders in total** (#1029, #1037, #1040, #1041). Every other number was a test order deleted after the fact: owner tests (#1023 to #1028, #1030 to #1034), two $0 TEST100 orders (#1038, #1039), #1035, and #1036, which was reissued as draft #1037 ("order correction, goodwill"). So the experiment window held three real orders, and two of them were attributable. The "dozen" was test traffic that PostHog never forgot, because deleting an order in Shopify does not retract an event already sent. The lesson: reconcile event counts against the system of record before diagnosing the pipe between them.

**The Supabase mirror was nearly right all along.** It looked like it was missing 9 of 12 orders; against Shopify it was missing one, #1029 (Jul 6), most likely a failed insert the webhook logged and moved past (Vercel logs from July have expired, and Postgres restarted on Aug 5, which reset the table stats). #1029 was backfilled from the Shopify Admin API with `raw.backfilled = true`, and the mirror now matches Shopify exactly (4 orders).

**Same-day follow-ups after review on the preview.** Matt reordered the price to sell price first with the struck MSRP after it and no "MSRP" label, cut the quantity stepper (two offers are the whole choice), the "Add a second" note, the "Built to last" block, and the shipping line under the headline price, and kept CTAs at "$39.99" only (#72, #73). #71 merged before the review commit was pushed, so the fixes went out as a follow-up PR: a reminder to check a PR's commit list against the branch before calling it shipped. Shopify verified through the connector: Silver variant $39.99 with compare-at $49.99; all four tier automatic discounts, GETLIT-WELCOME5, TEST100 and the GoAffPro affiliate codes expired; two domestic rates ($5.99 and Free) for the delivery Function to choose between. One code is still active: `LITFAM10`, $10 off for returning customers, which would charge a single at $29.99, below the floor (flagged, not changed). The weekly agent (n8n) prompt and the active `litsaber_targets` row were retuned for $39.99; the committed benchmarks are price-independent and did not change.

**Small fix that rode along:** the hydrate re-stamp sent a whole new attribute set via `cartAttributesUpdate`, which treats its input as the full set, so a refresh before posthog-js loaded could strip a stamped visitor id. It now merges into what the cart already has.

**2026-08-06 — The shipping experiment's zero was never a missing property. Checking out is what disqualified the buyer.** The PostHog inbox had been re-reporting the same finding for three weeks: the `Single-unit shipping surcharge` primary metric sums `purchase.contribution`, `purchase` has no `contribution` property, so the metric reads 0. That was true when it was first written on 2026-07-14, and it stopped being true on 2026-07-18 when the constants landed. Every re-validation after that restated the original diagnosis without re-checking it, so a stale root cause survived five scout passes while the real one went unexamined.

**The tell was in the metrics that were NOT contribution.** `Subtotal per exposed`, `Units per exposed`, and `Shipping collected per exposed` all read 0 too, and those properties have always been on the event. A missing property can zero out one metric. It cannot zero out three that are present and populated. So whatever was wrong sat upstream of the properties, in the join from exposure to purchase.

**Root cause: the flag buckets on `distinct_id`, and we change the `distinct_id` at checkout.** `identifyByEmail()` fires from the cart drawer and the cart page at the moment a shopper proceeds to checkout, swapping `distinct_id` from `$device_id` to their email. `ensure_experience_continuity` is off on the flag, so posthog-js re-requests flags under the new id and re-buckets from scratch. Of the visitors who were exposed under both an anonymous and an identified id, three in four came back with the *other* arm. Two arms on one person means PostHog files them as `$multiple` and drops them from the analysis entirely.

**Which makes the failure mode self-selecting, and that is the part worth remembering.** Identification happens at checkout, so the only visitors who get re-bucketed are the ones about to buy. The experiment was systematically excluding exactly the population it needed to measure. "Purchase conversion has zero observed steps" was not a sample-size problem; the converters were being disqualified by the act of converting. The control arm's sole buyer was `$multiple`, so control summed to a clean 0 across every metric, which reads exactly like an instrumentation gap and is why the wrong diagnosis stuck for so long.

**Three smaller defects surfaced alongside it, all in the same attribution path.** (a) Cart attributes are only written at `cartCreate`, so a returning visitor whose cart persisted arrived at the webhook with no visitor id and fell back to a synthetic `order_<id>` that can never join a person. (b) Those same orders lost `subtotal`, and `parseFloat(x) || 0` turned "absent" into 0, so `contribution` computed costs against no revenue and emitted a *negative* number straight into the primary metric. A missing property contributes nothing; a fabricated loss actively subtracts. (c) `_shipping_variant` defaulted to `"control"` when flags had not loaded, filing unbucketed orders under control and diluting the arm.

**Fix.** The arm is now sticky per device (first resolved value persisted, read through from then on), so a mid-session re-bucket cannot move a price a shopper was already quoted or mislabel the arm frozen onto the cart. `hydrate()` backfills attribution onto carts that never got it. `parseMoney` distinguishes absent from zero, and `contribution` is omitted rather than invented when subtotal is unknown. The purchase event now carries `$feature/single-unit-shipping-surcharge`, so the result can be read off the purchase itself instead of depending on how the exposure happened to be recorded. Non-answers ("unknown", "unresolved") are omitted rather than counted as control.

**Still open, and both are calls for Matt, not code.** `ensure_experience_continuity` should go on the flag — it is the PostHog-side half of the sticky fix and the only thing that stops the exposure events themselves from flapping. And the data collected so far cannot be salvaged: the control arm has no usable observations, and the surcharge arm's entire signal is one order counted three times from before the idempotency fix. The experiment wants a reset once the fix is live, not a longer run.

**2026-08-05 — One Shopify order, three `purchase` events: the webhook had no idempotency.** Order #1040 showed up three times in PostHog. All three were `posthog-node`, so all three were `app/api/webhooks/orders/route.ts` running three times — not a client double-fire, and not a duplicated webhook subscription either, since #1040 was the only affected order out of 18 in 120 days (a misconfigured subscription would hit every order).

**Root cause: Shopify delivers webhooks at least once, and the handler treated every delivery as a new purchase.** The timeline gave it away. Shopify created and charged the order at `18:23:45`; the captures landed at `18:24:04.377`, `18:24:04.390` (+13ms), and `18:25:03.276` (+59s). A 19-second gap to the first capture on a serverless route is a cold start, and Shopify's webhook budget is **5 seconds** — it gave up waiting, marked the delivery failed, and retried twice. Each retry still ran the handler to completion, and each completion fired a fresh event. The two captures 13ms apart are the tell: that is not a retry sequence, that is two deliveries executing concurrently.

**The diagnostic that settled it:** Supabase had exactly ONE row for the order while PostHog had three. Same handler, three runs, one row. The DB write was already idempotent through the unique index on `shopify_order_id`; the PostHog capture was the only side effect with no guard. Reading the two artifacts against each other located the bug faster than reading the code did — the same "read what actually landed, not what the code intended" move that cracked the `device_type` pipe in 5.5.

**Impact was not cosmetic.** The duplicate sat in the treatment arm of the live shipping-surcharge experiment, whose primary metric is `sum` of `contribution` on `purchase` (a mean-type metric), so the order counted three times: contribution read $269.15 against a true $157.49, or $4.08 per exposed user against $2.39. The primary metric was overstated by 71% in the arm the experiment was trying to prove. The "Purchase conversion" secondary is a funnel on unique users and was untouched — a useful reminder that duplicate events corrupt sum-based metrics and leave count-distinct ones alone.

**Fix (PR #55) is two guards, because each alone has a hole.** (a) `insertOrder` now reports whether THIS call created the row — `ignoreDuplicates: true` compiles to `INSERT ... ON CONFLICT DO NOTHING`, so the added `.select()` returns the row on a first delivery and an empty set on a redelivery, and the PostHog capture is gated on it. The unique index is what arbitrates, which is why it holds for the two genuinely concurrent deliveries: they race in Postgres and exactly one wins. A select-then-insert check would have failed that case. (b) The event `uuid` is derived from the order id and the `timestamp` from the order's `created_at`, so anything slipping past (a) carries an identical dedupe key (PostHog treats matching `uuid` + `event` + `timestamp` + `distinct_id` as duplicates) and collapses into the first event. Guard (a) is deterministic; guard (b) does not depend on our own DB being reachable.

**The trade-off, named rather than hidden:** guard (a) means a successful insert followed by a failed PostHog flush loses the event, because the retry now skips it. Logged with the order id, and `orders.raw` holds the payload, so it is replayable. Accepted deliberately over the alternative of dropping guard (a) and trusting PostHog's dedupe alone.

**Cleanup: the duplicates cannot be deleted.** PostHog has no supported event deletion, and deleting the person would take the legitimate purchase with it. So the correction is at read time: a saved view `purchases_deduped` groups `purchase` by `order_id` at one-row-per-order grain, keeping a `deliveries` column so duplicates stay auditable instead of silently vanishing. All revenue and order-count reporting should read the view, not the raw event. **Known limitation:** PostHog experiment metrics take an EventsNode and cannot point at a warehouse view, so the experiment UI still shows the inflated $4.08 — the correction has to be applied by hand when reading it.

**Still open:** the 5-second budget is the underlying trigger, and this fix makes retries harmless without stopping them. The clean fix is returning 200 immediately after HMAC verification and deferring the Supabase write plus PostHog flush via `waitUntil` from `@vercel/functions` — a new dependency, so it needs its own decision. This matters past duplicates: Shopify removes a webhook subscription after 19 consecutive failed deliveries in 48 hours, so a chronically slow endpoint can silently lose the subscription altogether.

**2026-06-28 — Mobile crash root-caused: dual-mounted desktop+mobile trees, not GPU/blur.** The live homepage was crashing on mobile Safari and Chrome (iOS): load → blank → reload → "A problem repeatedly occurred / Can't Open This Page." That signature is the iOS WebKit WebContent process being OOM-killed and failing on repeated reload. A first pass (commit `1c1c3a5` "Fix mobile performance issues") chased the GPU/memory angle — gated `useScroll` parallax behind `innerWidth`, shrank a `blur(150px)` orb to `blur(80px)`, gave PartyVideo an aspect-ratio box, paused the WhereItLives marquee off-screen. None of it changed the crash, because none of it touched the actual memory hog.

**Real root cause:** the homepage renders heavy sections as TWO separate component trees toggled with CSS — `<HeroDesktop className="hidden lg:block" />` + `<HeroMobile className="lg:hidden" />`, same pattern in `BeSeen`, `ThreeModes`, `UnderTheHood`, `CommonQuestions`. `display:none` hides pixels but does NOT unmount the React subtree, stop `next/image` downloads, or destroy `<video>` elements. So every phone was loading the full desktop tree invisibly — its own autoplay videos, full-size images, the 1500px hero, the 300vh scrollytelling — on top of the mobile tree. Combined with visible videos that autoplayed and never paused, this blew past the iOS WebContent memory ceiling. The lesson (worth a content beat): on mobile, `hidden lg:block` is not free — a hidden subtree still costs full memory, and the cost is invisible until a device with a hard ceiling kills the tab.

**Fix:** new `components/primitives/ResponsiveMount.tsx` mounts exactly ONE variant via `matchMedia` (mobile-first SSR/first-paint → no hydration mismatch, then upgrades to desktop above 1024px). All five wrappers converted to it, so the off-viewport tree and all its media never enter the DOM. Verified in the local preview: at 375px the homepage mounts 3 videos instead of 5 and the desktop hero (`minHeight:1500px`) is absent from the DOM; at 1280px the desktop variants mount correctly (no regression); type-check clean, no console/hydration warnings.

**Second pass — the "crashes the instant I scroll" detail.** Tester confirmed the live site dies on scroll-start (Chrome iOS "Can't open this page"). Two scroll-triggered mechanisms explain it, both now addressed: (1) `BeSeenDesktop`'s 300vh scrollytelling registers a `useScroll` listener that fires on every scroll and swaps full-size desktop stage images — mounted on mobile via `display:none`, never gated by Bolt; `ResponsiveMount` removes it from mobile entirely. Note `BeSeenMobile` ALSO has its own 300vh sticky scrollytelling (`useStageScroll`), which `ResponsiveMount` keeps — it's the heaviest scroll component remaining on mobile and the next lever if anything still struggles (its `reducedMotion` branch already degrades to a simple stacked layout). (2) The iOS **simultaneous-H.264-decoder limit**: scrolling brings a 2nd/3rd autoplay `<video>` into view, the WebContent process tries to exceed the hardware-decoder cap, and the tab is killed. Fixed with `lib/usePlayWhenVisible.ts` — a CALLBACK-ref IntersectionObserver hook (callback ref so it re-attaches across Framer `AnimatePresence` remounts of keyed `<motion.video>`) now wired into ALL five homepage videos (Hero mobile/desktop, ThreeModes mobile/desktop, PartyVideo), pausing every off-screen clip so concurrent decode stays ~1; below-the-fold videos also set `preload="none"`. Also flagged: Bolt's `LightMeetsVapor`/`PartyVideo` "gate" is half a fix — it calls `useScroll` unconditionally and only zeroes the output, so the scroll listener still runs on mobile (cheap, left as-is).

**Status: NOT yet validated on a real device.** The fix is uncommitted on local `staging`; the live crash screenshots are still the old production code. The local headless preview cannot reproduce the iOS crash (desktop RAM, and Blob media doesn't load locally so `<video>.play()` can't be exercised). Real validation requires a Vercel **preview** deploy tested on the tester's phone before merging to production. (Local-dev notes unrelated to the bug: local `node_modules` is missing `@vercel/edge-config` and `pnpm-lock.yaml` is from an incompatible pnpm version — both production-irrelevant.)

**2026-06-27 · Final consistency + numbering pass (this revision).** Cleanup sweep to ready the doc as the project-completion reference. Changes:
- **Build Log restructured (Phase 2 / Phase 3).** Phase 2 is now one contiguous, sequentially numbered block: **Phase 2 (umbrella) → 2.1 Foundation built → 2.2 Foundation audit + deploy → 2.3 Palette + Motion → 2.4 Hero → 2.5 public/ incident.** The Claude Code handoff + architecture work that was mislabeled and sitting mid-Phase-2 is now its own clean **Phase 3 (Claude Code Audit, Architecture & Homepage Completion)**, with the "Remaining homepage sections" folded under it as **Phase 3.1** (where Be Seen / StatBar and the rest were actually built). The previously unnumbered commerce sections are grouped after Phase 3 with explicit track numbers: **Commerce Phase 1 (planning) → 1a/1b → 2a/2b/2c + 3a/3b/3c-1 → Quantity-discount refactor.** No build text was rewritten; sections were moved and re-headed, story-beat captions realigned to the new numbers (beat IDs kept stable), and one cross-reference fixed.
- **Section labels fixed.** "Phase 1.1" heading corrected to **Phase 1.5** (every internal reference and the glossary already used 1.5). The duplicate **"Phase 6.1"** heading on the launch-baseline section renumbered to **Phase 6.6** (it follows 6.5 and the done/pending summary). In Phase 5 the channel-attribution section had collided with the **5.5a** device-type sub-item; it is now its own subsection **5.6 - Channel attribution reworked**, and the init-before-mount section moved from 5.6 to **5.7**, giving a clean 5.1 to 5.7 sequence (5.5 keeps its internal a/b/c fixes).
- **Story beat numbering made sequential.** The Phase 5 beats table under 5.5 had carried 11 verbatim duplicates of Phase 4 / Phase 2 / Media beats (old P5-1 through P5-11); those were removed. All genuine Phase 5 beats renumbered to a clean **P5-1 through P5-8**, eliminating the duplicate P5-13 and P5-14 IDs that appeared twice.
- **Completed items closed.** Build-Phase-3 remainder items (Gold modal, Future Drops modal, Editions wiring, cart Festival Drop List) marked resolved against the commerce build log. Three Phase 7 cutover items (Authorize.net live flip, box-QR repoint, account-subdomain branding) moved out of the pre-launch open list into Resolved, dated 2026-06-27.
- **Stale reference fixed.** Replaced the legacy global "beat #28" pointer with the phase-scoped reference (QD-1).
- **Still genuinely open (left as-is, not closed):** outreach-PDF rewrites (wholesale + cheat sheet), warranty/guarantee messaging reconciliation (30-day vs 14-day + 6-month), footer $49.99/$59.99 price bug, "light-show" PDP headline, and the n8n error-notification workflow.

**2026-06-27 — Phase 7 cutover executed (store is LIVE).** DNS flipped: `getlitsaber.com` now resolves to Vercel, WooCommerce retired. Cutover was a nameserver migration (DNS was delegated to HostGator `ns157/158.websitewelcome.com`, not Namecheap BasicDNS as assumed), which required manually recreating Google Workspace MX (5 × `aspmx.l.google.com` set) + SPF (`v=spf1 include:_spf.google.com ~all`) at Namecheap after the switch. Three new subdomains live: `checkout.getlitsaber.com` (Online Store primary, serves checkout + app proxies), `account.getlitsaber.com` (passwordless Customer Accounts), `returns.getlitsaber.com` (connected but unused — see Returns below). Customer accounts required a Google OAuth redirect-URI reconfig (callback drops the store ID on the custom domain: `https://account.getlitsaber.com/authentication/social/google/callback`). Warehut handed scoped Shopify credentials. Claude Code now operational as write path (native installer, on `staging`). Returns policy fully re-specified (no RA, fault-based shipping split). Free USPS shipping confirmed. STILL UNVERIFIED post-launch: Authorize.net live-vs-test, and `maintenanceMode` flag state (policy URL fetched the maintenance splash on 06-27). Both are now LIVE-store risks, not pre-launch checkboxes.

**2026-06-27 — Deploy workflow correction (staging/preview pipeline).** [full entry: documents that the doc claimed PR/preview-from-Phase-2 but Bolt was committing straight to main with no preview deploy ever existing; staging branch created in Bolt and switched onto; first push produced the first preview deploy; promote path is staging → main via GitHub PR. Notes the downstream edits and that branch protection is logged but not enabled.]

**2026-06-25 — Near-mount event race root-caused and fixed at the provider layer; product_viewed fidelity and dedup fixed.** The onFeatureFlags patch from 5.2 was a partial fix: a `posthog.onFeatureFlags()` callback registered before `posthog.init()` runs never fires, so `product_viewed` and `promo_code_captured` fired about 5 minutes late or not at all on real traffic. Fixed by initializing PostHog before child components mount (`useLayoutEffect` in `providers.tsx`) and routing `useDiscount.ts` through `trackWhenReady`. Separately: removed the duplicate `product_viewed` emitter on the PDP (two components were both firing it), and moved `product_viewed` from mount to viewport entry (IntersectionObserver), closing the homepage false positive logged in 5.2. Full detail in new section 5.7. The 5.2 fidelity gap and the 5.5c "hanging onFeatureFlags" both trace to this one root cause.

**2026-06-22 — Consistency pass (this revision).** Swept the document for drift accumulated across phases. Changes:
- Reviews provider corrected throughout: **ReviewInfra → Judge.me** (Judge.me is the confirmed provider; historical entries annotated as superseded, forward-looking items resolved, a Judge.me closeout entry added). Related open questions closed.
- **Phase 6 "done vs pending"** block rewritten to match the live end-to-end state described in Phase 6.5 (weekly + daily pipelines both shipping).
- **Story beat IDs switched to phase-scoped IDs** (e.g. `P4-1`) to kill duplicate/non-monotonic global numbers. Internal cross-references updated. A global→scoped mapping is at the bottom of the Story Beats Bank.
- **Promo offer locked at $10** (ADR-004); the "$5 vs $10" reconciliation items closed.
- **Outreach PDFs target spec confirmed: MSRP $59.99, MOQ 5, 80 case pack, 4 tiers, 41 LEDs, 10 colors, landed cost $13.33** (not the $18 / 9-tier / 31-LED figures still printed in the legacy PDFs). Rewrite is the action item.
- Added a **Track Map** to disambiguate the build-phase track from the commerce-sub-phase track.

---

## Track Map (read this first)

Two parallel phase numberings run through this doc. They are NOT the same track:

- **Build track** — `Phase 1 … Phase 7`. The overall project arc: tokens/repo → foundation → homepage build → audit → Shopify → observability → production agent → launch.
- **Commerce sub-phase track** — `Commerce Phase 1`, `1a/1b`, `2a/2b/2c`, `3a/3b/3c-1`, `4a/4b/4c`. The decoupled cart build that runs INSIDE build-Phase-2/3 and build-Phase-4. Its sections are grouped together under their own `Commerce Phase …` headings (after Phase 3 in the Build Log). "Commerce Phase 4" = the Shopify swap; it lands during build-Phase-4.

Where a heading reads `Commerce Phase …`, it is the **commerce** track. Build-Phase-3 is the Claude Code audit + architecture + homepage completion. When in doubt, the commerce track is always the cart/checkout work.

---

## Project at a Glance

**What:** Replatform `getlitsaber.com` from WordPress/Avada to a modern Next.js storefront on Shopify, instrumented with a production AI agent that runs weekly conversion analysis and proposes A/B tests.

**Why now:** The current WordPress/Avada site was an agency build that prioritized output over outcomes. Conversion data didn't support the spec-sheet narrative the site led with. The rebuild does two things at once: (1) reposition Litsaber from "vape battery" to "festival accessory that happens to hit 510 carts," and (2) replace a static marketing site with a learning system that compounds.

**Repositioning thesis (locked):**
> Litsaber is a festival accessory that happens to hit 510 carts — not a vape battery with an LED. It's meant for buyers who self-identify by what's visible at the night, not by what's hidden in their pocket. Every product, copy, design, and channel decision should foreground visibility, lifestyle, and the engineered hardware that makes it credible — and should refuse any framing that competes Litsaber on discretion, commodity vape specs, or low price.

---

## Tool Stack & Rationale

| Phase | Tool | Why this tool |
|------|------|---------------|
| Design | Figma | Source of truth for visual + messaging decisions |
| Scaffold | Bolt | Fastest Figma→Next.js scaffold; being retired as write path (token budget) in favor of Claude Code |
| Build & integrate | Claude Code | Now the operational write path (native installer, works on `staging`). Verify diffs in GitHub Desktop; pull-before-work while Bolt still in play |
| Commerce | Shopify Storefront API | Hosted checkout removes a class of compliance + payment risk (Stripe is off-limits for vape) |
| Analytics | PostHog + Vercel Analytics | Free tier, feature flags, performance — covers product + perf |
| Data surface | Supabase | Clean SQL surface the production agent can query directly |
| Orchestration | n8n | Existing fluency; better story than custom Python service |
| Agent reasoning | Claude API (tools) | Lets the agent query the database for follow-ups |
| Reviews | Judge.me | Native widget + script-tag integration; replaced ReviewInfra (see Commerce-Phase-4 Reviews closeout) |

**The PM principle here:** match the tool to the job per phase. No single tool for the whole build. The narrative beat for interviews is *tool-fit reasoning*, not *tool fluency*.

---

## Workflow Decisions

- **GitHub is the single source of truth.** Code, context docs, working memory all live in the repo. Nothing in Notion or a side Google Doc.
- **Git workflow:** Direct push to `main` for Phase 1 (docs only). The intent from Phase 2 forward was feature branches + self-merged PRs + Vercel preview deploys, but in practice this lapsed: Bolt auto-committed to `main` and changes shipped straight to production with no review step. Corrected 2026-06-27 ... The working branch is now `staging`; `main` is production-only and changes only via a GitHub PR merge.
- **Deploy Topology (Vercel, locked 2026-06-27):**
  - Production = `main` → get-litsaber.vercel.app (...)
  - Staging / preview = `staging` → get-litsaber-git-staging-...vercel.app (no domain assignment needed; don't reassign the prod alias)
  - Promote: review on staging URL, merge staging → main via GitHub PR
  - Bolt branch discipline: defaults to main, must stay on staging; 30s poll / collision overwrite; one tool at a time
  - GitHub "Environments" page is unrelated; staging is a branch, not a GitHub environment
- **`CLAUDE.md` at root.** Claude Code reads it automatically every session.
- **ADRs in `/docs/decisions/`.** Significant architecture calls get one markdown file each.
- **Conventional Commits.**
- **Secrets hygiene:** `.env.example` committed, `.env.local` gitignored, real values in Vercel dashboard.
- **Skipped for now:** pre-commit hooks, Dependabot, automated tests.
- **Hosting: Vercel.** Locked. Made by the Next.js team, ships features for Next.js first, tightest fit for the framework. Hobby tier free at launch. Pro tier ($20/mo) likely 6+ months in driven by production agent function time.
- **Domain registrar:** Namecheap (existing). Domain getlitsaber.com stays at Namecheap. DNS A/CNAME records will be pointed at Vercel during the Phase 7 launch cutover. No registrar migration.
- **Migration cutover:** Build the new site on Vercel under its default preview URL. Existing WordPress/Avada site continues serving getlitsaber.com until the new build is verified. DNS flip is the actual launch moment. 1–2 week parallel period for rollback safety. Logged for Phase 7.

---

## Build Log

### Phase 1 — Design Tokens & Repo Foundation ✅

**Goal:** Give Bolt and Claude Code structured context to work from, so the codebase reflects Figma decisions and brand strategy from day one.

**Deliverables**
- [x] `tokens.json` — design tokens
- [x] `BRAND.md` — voice, audience, repositioning thesis
- [x] `COMPONENTS.md` — initial component inventory pulled from homepage Figma
- [x] `CLAUDE.md` — persistent operational context for the agent
- [x] `README.md` — human-facing project entry point
- [x] `.gitignore` and `.env.example`
- [x] `docs/decisions/001-tool-stack-and-phasing.md`
- [x] GitHub repo init with first commit

**Decisions logged in Phase 1**
1. **Repositioning thesis locked** — every downstream decision routes through it.
2. **Font stack is five fonts:** Stellar (display), Monoton (accent), Orbitron (sub-headings), Inter (body), Space Mono (labels). Stellar is paid-licensed and self-hosted via `next/font/local`.
3. **Tokens are reverse-engineered, not exported.** Figma file had no defined variables/styles. We defined the token system ourselves.
4. **MSRP is $59.99**, locked.
5. **GitHub-first context architecture** — strategy docs live in the repo, not in a side doc.
6. **Mobile derived from desktop, in Phase 3, not Phase 2.** (Updated in Phase 1.5 — mobile Figma frames now exist; this decision is reversed.)

---

### Phase 1.5 — Scope Expansion & Mobile/Desktop Reconciliation ✅

**Goal:** Pull the rest of the design context (mobile frames, additional pages, cart system, modals) before kicking off Phase 2.

**What happened**
- User built out the full mobile UI in Figma between Phase 1 close and Phase 2 start
- Pulled 14+ frames across Mobile and Desktop Figma pages via the Figma MCP integration
- Hit a Starter-tier rate limit mid-pull; user upgraded to Professional to unblock
- Several frames timed out (Policies page in particular) — handled by treating as known templated pattern rather than blocking on a full pull
- Final inventory: 8 pages, 2 modals, full cart system, full reviews subsystem, ~78 components total

**Deliverables**
- [x] `tokens.json` — updated with cart drawer dimensions, modal widths, z-index layer system, component sizing tokens
- [x] `BRAND.md` — MSRP corrected to $59.99, five-font system noted, social proof stats locked
- [x] `COMPONENTS.md` — fully rewritten covering all 8 pages + modals + cart + reviews subsystem
- [x] `CLAUDE.md` — added age gate compliance rules, reviews provider note, expanded commerce constraints (MOQ 5, 4-tier wholesale)
- [x] `docs/decisions/002-scope-expansion-eight-page-site.md` — ADR documenting the scope change

**Decisions logged in Phase 1.5**
1. **Site map is 8 pages, not 1.** Homepage + PDP + Engineering + Wholesale + About + Activate + Contact + Policies (5 sub-pages).
2. **Wholesale MOQ is 5** (locked). 80 case pack. 4 tiers: Initiate / Knight / Archon / Legend.
3. **"TEN WAYS TO BE SEEN"** is canonical, not "TWELVE." Hero spec pill reads "10 Colors."
4. **Age Gate is compliance-critical** — must sit at top z-index, required for vape category. Behavior policy (cookie duration, etc.) deferred to Phase 2.
5. **Reviews subsystem on PDP is its own complete system** — rating summary, distribution chart, AI summary, photo carousel, search, filter chips, paginated review cards. Provider undecided; build with mock data in Phase 2, integrate in Phase 4.
6. **PDP long-form copy needs rewrite.** Current Figma copy ("Ignite your night... world's first... glow-up accessory") violates BRAND.md voice rules.
7. **Phase 2 timeline extended** from 5–7 days to 10–14 days due to scope expansion. Total project timeline now ~6–7 weeks.
8. **Phase 2 build order locked:** Foundation → Homepage → PDP → Cart → Wholesale + About → Engineering + Activate → Contact + Policies.
9. **Mobile is no longer derived in Phase 3.** User built mobile Figma frames; mobile gets scaffolded in Phase 2 alongside desktop. (Reverses Phase 1 decision.)

**Real inconsistencies surfaced and resolved**
- "TEN WAYS" vs "TWELVE WAYS" → TEN (Figma + spec pill updated)
- Charge time conflict (20 mins vs 75 mins) → 75 mins fixed in Figma
- 3.7v voltage label → fixed in Figma
- Duplicate spec grid rows → fixed in Figma
- Wholesale MOQ inconsistency (25 vs 5) → 5 (Figma + COMPONENTS.md updated)
- Wholesale case pack inconsistency (80 vs 100) → 80 (Figma)
- Wholesale tier count (9 vs 4 vs 6) → 4 tiers (Figma + checklist updated)
- "RETAILER MARGING" typo → fixed
- Spec pill "1.5yr Power settings" mislabel → fixed
- Hero "12 Colors" → "10 Colors" (fixed)

**Drift items flagged but not yet resolved**
- Desktop homepage Wholesale CTA still reads "MOQ 25 · 100+" (needs Figma update)
- Desktop footer missing Social icons + "DESIGNED IN LA | ASSEMBLED IN ASIA" (in mobile, not desktop)
- "$59.00" typo in cart drawer (should be $59.99)
- ~~"REVIEWINFRA" placeholder needs real provider name~~ → RESOLVED: provider is Judge.me (see Commerce-Phase-4 Reviews closeout)
- "LITSABER OG +" PDP title — is the `+` intentional?
- 2-Pack "SAVE $20" badge math is $19.99 — round up or keep?
- FAQ Contact page mentions competitor "Danksaber" by name — keep, reframe, or remove?
- ~~Empty Section 6 (1440×1820) on desktop homepage between FAQs and Reviews~~ → now built as the `WhatWereShipping` section (Editions row + ProductDisplay), Commerce-Phase 1a/1b complete
- FAQ #3 placeholder copy on homepage ("How long does the battery last?")
- Contact FAQ answers are mostly boilerplate placeholder — need real copy pre-launch

**Outreach materials to reconcile (separate from web build)**
- `Litsaber_Wholesale_Pricing_2026.pdf` shows 9 tiers + MOQ 25; **target spec: 4 tiers + MOQ 5 + 80 case pack** (matches the locked web wholesale page). Rewrite needed.
- `Litsaber_Business_Competence_Cheat_Sheet.pdf` shows 31 LEDs + 10–12 colors + MSRP $100 + $18 landed cost; **target spec: 41 LEDs + 10 colors + MSRP $59.99 + $13.33 landed cost**. Rewrite needed.

**Pre-Phase-2 decisions locked (closeout)**
1. **Reviews provider: ReviewInfra.** [SUPERSEDED 2026-06 → Judge.me. See Commerce-Phase-4 Reviews closeout. Retained here as the historical Phase 1.5 call.] Original intent: script-tag widget integration model; Path A (widget as-is) default, Path B (data API, render our own UI) stretch.
2. **AI Summary: open.** [SUPERSEDED → resolved under Judge.me; the bespoke ReviewInfra AI-summary question is moot.]
3. **Bundle SKU: quantity discount on single SKU.** [Note: the model went through three iterations — see the Quantity Discount Refactor entry. The 2-Pack is NOT a separate Shopify product; the cart holds real quantities and tier pricing applies.]
4. **PDP long-form copy: approved for rewrite.** Current Figma copy ("Ignite your night... world's first... glow-up accessory") to be replaced with copy matching BRAND.md voice during Phase 2 scaffold. Claude Code drafts and flags for review before commit.
5. **Age gate: locked.** First-visit cookie (`litsaber_age_verified`), 30-day duration, hard wall, EXIT → google.com. Env vars committed in `.env.example`.

**Pre-Phase-2 decisions still open (non-blocking)**

None. Phase 2 unblocked.

**Story beats captured (Phase 1.5)**

| ID | Beat | Tag |
|---|------|-----|
| P1-1 | "Scope expanded ~5x between Phase 1 spec and Phase 2 kickoff. 1 page became 8. I didn't push back on the scope. I re-scoped the timeline and the build order — and wrote an ADR explaining why before touching the next prompt. Re-planning is the senior signal; pretending the plan still fits isn't." | `pm-discipline` |
| P1-2 | "Hit a Figma MCP rate limit mid-pull. Didn't argue with it — picked the recovery path that preserved the discipline (extract spec before scaffold) without blocking. User upgraded mid-conversation; I picked the next-highest-leverage frame to pull rather than restarting." | `tool-choice`, `pm-discipline` |
| P1-3 | "Pulled the Figma file and surfaced 11 real cross-document inconsistencies — MOQ, case pack, tier count, voltage labels, color count, copy duplicates. None of them are bugs in code. They're inconsistencies in the SPEC. Catching them before Bolt sees them prevents an entire class of rework." | `discovery`, `pm-discipline` |
| P1-4 | "The Activate page is the secret weapon. Post-purchase onboarding most DTC brands skip — designed to reduce support tickets and reinforce the engineering thesis. Sticky chip nav, 8 functional sections, inline demo videos, QR-scan-from-box entry detection. Shipping in Phase 2, not deferred to v2." | `discovery` |
| P1-5 | "The PDP reviews section turned out to be a full subsystem — not a card list. Rating summary, distribution chart, AI-summary card, photo carousel, search, filter chips, paginated cards. Identifying it as a subsystem rather than a single component changes the Phase 4 provider decision from cosmetic to structural." | `discovery`, `integration-depth` |
| P1-6 | "Figma's PDP description copy was AI-toned ('Ignite your night... world's first... glow-up accessory'). It violated every rule in BRAND.md. Caught it because the voice rules were written down and load on every Claude Code session — the discipline does the work I'd otherwise have to do manually." | `pm-discipline`, `ai-augmented-build` |
| P1-7 | "Reviews provider was a small script-tag product, not a Yotpo/Stamped-scale platform. The integration model forces a real Phase 4 decision: ship their widget as-is and lose brand control on the PDP, or build a custom UI against their data API (if it exists). I logged it as Path A vs Path B and made the provider-confirmation an explicit action item rather than guessing. [Provider later changed to Judge.me; the tool-choice reasoning held, the vendor didn't.]" | `tool-choice`, `integration-depth` |
| P1-8 | "Hosting choice came up mid-build. Default temptation is to pick whatever's familiar. I picked Vercel for a specific reason: it's made by the Next.js team, ships framework features first, and its serverless functions are the natural home for the Phase 6 production agent. Netlify would have worked — Vercel wins on tool-fit, not marketing. The domain stays at Namecheap. Registrar migration is a different decision and there's no reason to do it." | `tool-choice`, `pm-discipline` |

---

### Phase 2 — Foundation & Homepage Build (2026-05-20 to 05-26) ✅

**Goal:** Build all homepage sections, local cart store, cart drawer, and waitlist form + API route.

**Sequencing (locked in ADR-002):**
1. Foundation — Layout shell, Navbar, Footer, mobile drawer, age gate modal ✅
2. Homepage — All sections in scroll order ✅
3. PDP — Product info, styles/bundles, mock data only. Reviews subsystem with seed data. (pending at time of writing)
4. Cart — Drawer + page + line items + promo code (local state, no Shopify yet) ✅ (drawer + store built; `/cart` page pending at time of writing)
5. Wholesale + About — Lower-risk pages (pending)
6. Engineering + Activate — Higher complexity (kinetic animation, sticky chip nav) (pending)
7. Contact + Policies — Templated, fastest to ship (pending)

#### Phase 2.1 — Foundation built (2026-05-20) ✅

**Goal:** Foundation phase — layout shell, global components, page stubs, token system.

**Deliverables**
- [x] Next.js 14, App Router, TypeScript strict mode, Tailwind CSS
- [x] `tailwind.config.ts` — all tokens from `tokens.json` mapped to named utilities (colors, fonts, spacing, radii, shadows, z-index, etc.)
- [x] `lib/fonts.ts` — Monoton, Orbitron, Inter, Space Mono via `next/font/google`; Stellar placeholder via CSS variable with system fallback, commented localFont block ready for when font file arrives
- [x] `app/globals.css` — Tailwind directives, Stellar placeholder var, scroll-lock class
- [x] `app/layout.tsx` — root layout with font variables, metadata, `<AgeGateModal />`, `<Navbar />`, `{children}`, `<Footer />` in order
- [x] `components/layout/Navbar.tsx` — sticky, transparent over hero, solid black on scroll; logo left, nav links center, user+cart icons right; hamburger mobile trigger
- [x] `components/layout/MobileNavDrawer.tsx` — full-screen drawer, 5 nav items with submenu indicators, expandable Quick Links, footer CTA + login link, scroll lock, focus management, Escape key close
- [x] `components/layout/Footer.tsx` — logo+tagline, social icons (Instagram, YouTube, TikTok), "DESIGNED IN LA" tagline on both mobile and desktop (drift resolved), 3 nav columns, compliance disclaimer, policy links, payment strip
- [x] `components/layout/AgeGateModal.tsx` — hard wall, cookie read on mount, 30-day max-age on confirm, EXIT link to google.com, reads all config from env vars
- [x] 14 page stubs (/, /shop/litsaber-og, /the-tech, /wholesale, /about, /activate, /contact, /cart, /policies/refunds, /policies/warranty, /policies/shipping, /policies/terms, /policies/privacy) — each with stub content and page-level metadata
- [x] Build passes clean — `next build` produces 14 static routes, no type errors

**Decisions made in this phase**

1. **Bolt bypassed for foundation.** Bolt was in the Phase 2 plan for scaffold, but Claude Code built the foundation layer directly. Reason: the token system, compliance constraints (age gate), and component spec were precise enough that Bolt's ~70% fidelity would have required a full audit pass anyway. Direct build is faster for components with locked specs.
2. **Stellar font uses CSS variable placeholder.** `next/font/local` requires the font file to exist at build time. Since Stellar.woff2 hasn't been added yet (paid license), the lib/fonts.ts has the `localFont` block commented out with clear instructions. The CSS variable `--font-stellar` falls back to "Arial Black" / Impact / system-ui. When the file arrives, drop it at `public/fonts/Stellar.woff2`, uncomment the localFont block, and remove the CSS variable override in globals.css.
3. **Footer drift resolved.** COMPONENTS.md flagged that the desktop footer was missing social icons and "DESIGNED IN LA" tagline (they existed on mobile only). Both are now on both breakpoints from the start — no deferred reconciliation needed.
4. **js-cookie removed.** Age gate uses `document.cookie` directly rather than introducing a dependency. Simpler, no bundle cost, sufficient for a single compliance cookie.

**Story beats (Phase 2.1 · foundation)**

| ID | Beat | Tag |
|---|------|-----|
| P2F-1 | "Built the foundation layer directly instead of waiting for Bolt. The token system was precise, the age gate behavior was locked, and the component spec was detailed enough that a 70%-fidelity scaffold would have needed a full rewrite. Skipping a step isn't cutting corners when the step was designed for a different level of spec ambiguity." | `pm-discipline`, `tool-choice` |
| P2F-2 | "The Stellar font placeholder pattern — commenting out the `localFont` block with exact instructions for when the file arrives — is a small thing that prevents a class of 'why doesn't the font look right' confusion later. The placeholder communicates intent; Arial Black communicates absence." | `ai-augmented-build` |
| P2F-3 | "Caught the desktop footer drift before Phase 3 even started. Social icons and 'DESIGNED IN LA' are on both breakpoints in the first commit. One less thing to reconcile." | `pm-discipline` |

---

#### Phase 2.2 — Foundation audit + Vercel deploy ✅

**Bolt output audited.** Build passes, preview works, all 13 routes render. Quality of token integration in `tailwind.config.ts` is gold-standard — every value imports from `tokens.json`, no inline hex anywhere. Accessibility on the modal/drawer is genuinely good (scroll lock, focus management, Escape close, full ARIA labeling). Footer drift from Phase 1.5 resolved — socials + "DESIGNED IN LA" present on both mobile and desktop.

**Three problems caught in audit and fixed:**
1. **Netlify leak resolved.** Bolt installed `@netlify/plugin-nextjs` and created `netlify.toml` despite the Vercel decision being locked in CLAUDE.md. Removed via cleanup prompt.
2. **Dotfile damage fixed.** `.gitignore` had been overwritten by a 2-line Bolt stub, leaving the real 59-line version under a no-dot filename Git was ignoring. `env.example` had also lost its leading dot. Both restored via GitHub web editor.
3. **Working memory restored.** Bolt claimed it had updated `working-memory.md` but hadn't. Logged manually.

**Vercel deploy complete.**
- Repo connected to Vercel via Hobby plan
- Auto-deploy from `main` branch configured
- Three age gate env vars set (`NEXT_PUBLIC_AGE_GATE_COOKIE_NAME`, `..._MAX_AGE_DAYS`, `..._EXIT_URL`)
- Live preview URL responsive to all 5 verification tests: Age Gate appears, dismisses on confirm, persists across refresh, all 5 nav routes work, mobile drawer opens with full nav
- From here forward, every push to `main` auto-deploys; every PR gets a unique preview URL [CORRECTION 2026-06-27: the PR/preview half did not hold in practice; work continued to land directly on `main` until the `staging` pipeline was set up on 2026-06-27. See the 2026-06-27 revision entry and Deploy Topology.]

**Story beats captured (Phase 2.2 · foundation audit + deploy)**

| ID | Beat | Tag |
|---|------|-----|
| P2S1-1 | "Bolt produced gold-standard token integration in the Tailwind config — every color, spacing, z-index, font, breakpoint pulled from tokens.json. Because the spec was written down, Bolt couldn't get the foundation wrong even if it tried. The discipline pays off the moment AI tools meet a real codebase." | `ai-augmented-build`, `pm-discipline` |
| P2S1-2 | "Bolt's default scaffold leaked a Netlify dependency despite Vercel being locked in CLAUDE.md. The tool has its own opinions. Caught it in audit before deploy — exactly the failure mode the Phase 3 audit step in ADR-001 was designed to catch. Trust but verify." | `tool-choice`, `pm-discipline` |
| P2S1-3 | "Bolt claimed in its status report that it had updated working-memory.md as part of the Foundation phase. It hadn't. I logged the Phase 2 entry myself. Real lesson: AI status reports describe intent, not always action. The audit step exists because the AI's self-report is unreliable." | `ai-augmented-build`, `pm-discipline` |
| P2S1-4 | "Foundation phase shipped to production-grade infrastructure: GitHub repo, auto-deploying Vercel pipeline, env vars wired, Age Gate compliant and working on the live URL. The bar is no longer 'does it work in Bolt's preview' — it's 'does it work on the actual production CDN.' Three weeks from Figma file to working pipeline." | `pm-discipline` |

---

#### Phase 2.3 — Palette reconciliation + Motion system ✅

**What happened:** User surfaced a motion design system doc and two component files (`BuySection.tsx`, `SectionStarfield.tsx`) from an earlier Vite prototype. Audited them. The motion doc was high-quality and worth keeping; the two `.tsx` files carried stale data (3-pack bundles, $60/$110/$150 pricing, "12 Colors", 30-day-vs-6-month warranty conflict, a different synthwave palette).

**Palette decision (locked, v0.3.0 hybrid):**
- Background: `#0A0518` deep purple-black (was pure black `#000000`)
- 3 decorative accents: cyan `#00E5FF`, magenta `#FF00E5`, purple `#9D5FFF` (purple is new)
- CTA / conversion color: pink `#EC5793` (new — the "money color," also the gradient endpoint). User specified this exact hex, replacing the prototype's `#FF1F7A`.
- Gradient: purple → pink (`#9D5FFF` → `#EC5793`)
- Text primary shifted `#FFFFFF` → `#F0F0F5` to match the motion doc

**Deliverables:**
- [x] `tokens.json` bumped to v0.3.0 — color/gradient/shadow sections rewritten. Added `accent.purple`, `cta` color family, `surface.tint-purple`/`tint-cta`, `gradient.cta` + `gradient.cta-radial`, `shadow.glow-purple`/`glow-cta`/`glow-cta-hover`.
- [x] `MOTION.md` created as a permanent repo artifact (sibling to BRAND.md). Full motion system reconciled to the hybrid palette. Starfield technique captured without the stale prototype values.
- [x] `CLAUDE.md` updated — points at MOTION.md, documents the v0.3.0 palette and the cascade note.

**Cascade impact:** Foundation components (Navbar, Footer, AgeGate) reference named tokens, so they inherit new hex values automatically when Tailwind rebuilds — no code change needed for the background/text shift. BUT any CTA built using cyan as the action color should switch to the new pink `cta` token. Verify during the next Bolt pass or the Phase 3 audit.

**The two prototype `.tsx` files: reference only, NOT merged.** Useful patterns (carousel with fade, sticky product image, bundle selector, accordions, section starfield) but wrong framework (Vite not Next.js), wrong palette, wrong prices, wrong bundle count. Bolt re-implements fresh against current spec. Starfield *technique* captured in MOTION.md Part 5.

**Story beats captured (Phase 2.3 · palette + motion)**

| ID | Beat | Tag |
|---|------|-----|
| P2S1.6-1 | "Inherited a motion design doc and two component files from an earlier prototype. The doc was gold; the components carried stale prices, bundle structure, and a different palette. Rather than paste them in and re-introduce resolved inconsistencies, I extracted the doc into a permanent MOTION.md artifact and flagged the components as reference-only. Knowing what to keep vs. what to quarantine is the actual skill." | `pm-discipline`, `discovery` |
| P2S1.6-2 | "Palette went hybrid mid-build: purple-black canvas, three accents, a dedicated pink CTA color. Because everything routes through tokens.json, the change was one file edit — every component referencing named tokens inherited it automatically. This is why we built the token system in Phase 1 instead of inlining colors. The discipline compounds." | `pm-discipline`, `ai-augmented-build` |

**Homepage structure decision (locked):** The homepage has its **own full buy section** (`<HomepageBuySection />`) — product carousel, style selector (Silver/Gold), bundle selector (Single/2-Pack), Add to Cart, accordions, with `<SectionStarfield />` behind it. Not just a link to the PDP. Spec'd in COMPONENTS.md with all prototype data corrected: $59.99 single, $99.99 2-Pack (save $20), no 3-pack, 10 colors, warranty figure flagged for reconciliation. Anchor is `id="buy"` (not `id="shop"`, which collides with the `/shop/litsaber-og` route).

---

#### Phase 2.4 — Hero section built, corrected ✅

**Built hero-first** (broke the homepage into per-section chunks rather than the original two-pass split). Bolt produced `<Hero />` plus reusable `<Reveal>` and `<SpecPill>` primitives. The hero is the most-judged component and sets the motion/color patterns for every later section, so it earned its own pass.

**Bolt flagged three Figma discrepancies — all resolved:**
1. Hero image not found → turned out the entire `public/` folder had been wiped (see incident below). Real path is `public/images/home/`, not `public/images/hero/`.
2. Figma shows a product render in the hero; the Phase 1.5 spec omitted it → **Figma was right.** COMPONENTS.md hero spec corrected to include the device render. Locked: hero shows the device.
3. Figma shows the "Glowstick meets 510 battery" tagline at large display size; spec said small eyebrow → **Figma was right.** It's the repositioning thesis line; it earns weight. COMPONENTS.md corrected. Locked: large display statement with cyan glow.

**Hero assets (confirmed in repo):**
- `public/images/home/hero-lifestyle.png` — background scene
- `public/images/home/litsaber-hero-image.png` — device render, layered on top

> _Updated 2026-06-11 (ADR-007): both assets migrated to Vercel Blob and are now referenced via `mediaUrl()`. The device render (`litsaber-hero-image.png`) became the **poster** for an autoplay hero video. Paths above are the original Phase 2 repo locations, retained for history._

**Corrective prompt issued** to wire real images, add the product render, resize the tagline — as a patch to existing `<Hero />`, not a rebuild.

#### Phase 2.5 — INCIDENT: public/ folder wiped by Bolt sync

**What happened:** The entire `public/images/` folder (uploaded across 3 commits ~17–19h prior) disappeared from the repo. Root cause: two-sources-of-truth collision. Images were added directly via GitHub/GitHub Desktop; Bolt's workspace never had them; a Bolt sync produced a `Merge branch 'main'` commit that dropped `public/` because Bolt's view didn't include it.

**Recovery:** Images were still in git history (commit `319096d`). Restored via `git checkout 319096d -- public/` → commit → push. No data lost. (Alternative paths considered: GitHub Desktop revert, ZIP-download-and-re-upload.)

**Prevention (now locked in CLAUDE.md):** Single write path to the repo. During Phase 2, all files enter through Bolt. No direct GitHub edits while Bolt is the active editor. This is the second Bolt collision (first was the Netlify dependency leak in Step 1) — both are arguments for the Claude Code handoff after the homepage scaffold.

**Story beats captured (Phase 2.4 to 2.5 · hero + incident)**

| ID | Beat | Tag |
|---|------|-----|
| P2S2-1 | "Broke the homepage into per-section chunks instead of building it in big passes. Started with the hero alone — most-judged component, sets every downstream pattern. Smaller chunks meant tighter review and less rework. Scoping the unit of work is a PM call, not a coding one." | `pm-discipline` |
| P2S2-2 | "Bolt flagged three places where Figma and my spec disagreed. On two of them — product render in the hero, tagline size — Figma was right and my Phase 1.5 spec was stale. The discipline that mattered wasn't 'spec always wins'; it was building the prompt so Bolt surfaces the conflict instead of silently picking. Then a human decides." | `pm-discipline`, `ai-augmented-build` |
| P2S2-3 | "Lost the entire image folder to a Bolt sync collision — Bolt merged its view of main over mine and dropped files it never knew about. Recovered in two minutes from git history (`git checkout <commit> -- public/`). The real lesson wasn't the recovery, it was the root cause: two write paths to one repo will always eventually collide. Locked a single-write-path rule and accelerated the plan to drop Bolt for Claude Code. Version control turned a 'lost a day of work' into a 'lost two minutes.'" | `integration-depth`, `pm-discipline` |

---

### Phase 3 — Claude Code Audit, Architecture & Homepage Completion ✅ (handoff complete; Phase-3-remainder items verified — see Open Questions)

Planning session: have Claude Code audit Bolt's output against `BRAND.md`, `COMPONENTS.md`, and tokens. Fix component composition, type safety, routing, accessibility. Mobile responsiveness verified or built where Bolt fell short.

**Handoff to Claude Code complete (mid-Phase-2):** Environment set up locally — Node 20 via nvm, pnpm, Claude Code installed, `pnpm dev` running. Bolt retired after repeated sync collisions (Netlify leak, image-folder wipe, a merge-conflict that landed unresolved markers in Hero.tsx). Single write path now: local repo + Claude Code + git. The remaining homepage sections and all subsequent phases run through Claude Code.

**Responsive image pattern (locked):** Most images have separate mobile/desktop assets (different filename, dimensions, sometimes format — e.g. `hero-lifestyle.png` desktop / `hero-lifestyle-mobile.jpg` mobile). Standardized on a `<ResponsiveImage />` primitive using `<picture>` so browsers fetch only the needed asset (critical for `priority` hero images). Documented in COMPONENTS.md (primitive spec) and CLAUDE.md (standing convention). Applies across hero, venue cards, section backgrounds — build once, reuse everywhere.

**Mobile/desktop component strategy (locked — ADR-003):** The Figma mobile and desktop homepage frames diverge structurally, not just by reflow. Decision: per-section criterion, not a blanket rule. Default to one responsive component; SPLIT into `*.desktop.tsx`/`*.mobile.tsx` only when DOM structure or content grouping genuinely changes (not merely "looks different"). The hero is the first confirmed split — its headline regroups which words are cyan between breakpoints (`HIGHLIGHT THE` + `NIGHT` desktop vs `HIGHLIGHT` + `THE NIGHT` mobile), which one DOM can't express cleanly. All splits share content + primitives (duplicate arrangement, never content) and use CSS toggle (`hidden lg:block`), never JS rendering (SSR/flash/hydration). Full rationale + per-section checklist in ADR-003.

**Hero refactor pivot:** The earlier-approved flow-based refactor of the *single responsive* hero was superseded by the split decision. Instead of one flow-based responsive hero, the hero becomes `HeroDesktop` + `HeroMobile` + a CSS-toggle wrapper + shared `hero.content.ts`. Flow-based principles (no magic pixel offsets, token spacing) still apply — within each of the two simpler single-breakpoint components. The brittle pixel-offset problem is solved by the split (each component targets one layout) rather than by making one component flow across all breakpoints.

**Story beats captured (architecture)**

| ID | Beat | Tag |
|---|------|-----|
| ARCH-1 | "The hero kept fighting me on every spacing tweak because it used absolute pixel offsets coupled across two background layers. Diagnosed it as brittle architecture, not a styling bug. The fix wasn't another tweak — it was recognizing the layout method itself was wrong for the job." | `pm-discipline`, `integration-depth` |
| ARCH-2 | "Pulled the full mobile and desktop Figma frames and saw the divergence was structural, not cosmetic — the hero headline literally regroups which words are cyan between breakpoints. Resisted two easy wrong answers: 'force one responsive component' (would need conditional word-grouping hacks) and 'split everything' (doubles maintenance across the whole site). Landed on a per-section structural-divergence test, documented as ADR-003. The judgment was in the criterion, not the binary." | `pm-discipline` |

---

**Be Seen Across The Crowd — scroll-pinned scrollytelling (built):** The most complex section on the site. Three stages (THE LIFESTYLE / THE INTERACTION / THE ENDURANCE), each a full-bleed image + text block + 3-bar progress indicator. SPLIT per ADR-003 — this is the second confirmed split, and it refined the criterion: desktop and mobile share the SAME interaction (scroll-pin advance through stages, tappable bars) but split on divergent layout, type scale, gradient direction, and image assets. A split doesn't require different interactions, just different enough structure.

**Exact specs both breakpoints (authoritative, from Figma + user):** Desktop (node `3416:3337`) 1440×900, text column 580px left, headline Stellar Bold 75px / body Inter 22px / eyebrow Space Mono 16px, gradient left→dark, image right. Mobile (nodes `3760:8705`/`3760:5351`) 375×650, text 327px / 20px padding, headline 45px / body 18px / eyebrow 14px, gradient bottom→top, image full-bleed. Bars identical: 40×5px, 24px gap, cyan active / `#828282` inactive. Six images: `litsaber-{festival,interaction,endurance}.jpg` (desktop) + `-mobile.jpg` (mobile).

**Mechanism (locked before build):** tall section (300vh, 100vh/stage) + `position: sticky` inner pinned for the scroll duration + Framer Motion `useScroll`/`useTransform` to derive active stage from scroll progress. Explicitly NOT wheel-hijacking — the browser scrolls naturally, the component reacts to position. Progress bars are both indicator and control: clicking scrolls the window to the stage position (not just setting state, which would desync). `prefers-reduced-motion` falls back to stacked stages, no pin. Files: `components/home/BeSeen/{crowd.content.ts, BeSeenDesktop.tsx, BeSeenMobile.tsx, BeSeen.tsx}` + shared scroll hook.

**Figma-structure correction logged to CLAUDE.md:** The file is ONE page ("Desktop Website"), but it DOES contain mobile variant frames for some sections (hero, Be Seen) — not all. Rule: check whether a mobile node exists; if yes match it exactly, if no derive mobile from desktop via tokens. Earlier shorthand ("Figma is desktop-only") was imprecise — corrected.

**StatBar marquee (built between hero and Be Seen):** Continuous horizontal ticker, 5 stats, one responsive component (not split — identical structure both breakpoints, only font size differs; a clean example of "not everything splits"). CSS keyframe animation, not Framer Motion — continuous infinite loops belong in CSS (performance, no dropped frames); Framer is for entrance/scroll reactions. Duplicated-track technique for seamless loop. Standard left-scroll (resolved an ambiguity: "left to right" had two readings; the tool asking saved a build cycle). Reduced-motion = static.

**Story beats captured (architecture, continued)**

| ID | Beat | Tag |
|---|------|-----|
| ARCH-3 | "Three times I gave the AI mobile specs from memory or a screenshot, and twice I was wrong about the actual design — I assumed mobile stacked when it actually used the same scroll-pin as desktop. The fix each time was the same: stop describing, pull the actual Figma node and read it. Reading the file directly beat guessing every single time. For pixel-precise work, the source of truth is the source, not my recollection of it." | `pm-discipline`, `ai-augmented-build` |
| ARCH-4 | "Chose the scroll-pin mechanism deliberately: sticky-positioned inner container plus scroll-progress tracking, explicitly NOT wheel-hijacking. Scroll-jacking is the fragile, accessibility-hostile version that fights the user's input device; the sticky approach lets the browser scroll naturally and just reacts to position. Knowing which pattern to reach for — and which superficially-similar one to avoid — is the difference between an effect that feels premium and one that feels broken. Same judgment on the marquee: CSS for continuous loops, Framer for entrance motion." | `integration-depth` |

---

#### Phase 3.1 — Remaining homepage sections built (2026-05-24 to 05-26) ✅

All homepage sections are now built and composed in `app/page.tsx` in scroll order:

1. `<Hero />` — split desktop/mobile per ADR-003 ✅ (logged above)
2. `<StatBar />` — continuous CSS marquee, 5 stats ✅ (logged above)
3. `<BeSeen />` — scroll-pinned scrollytelling, 3 stages ✅ (logged above)
4. `<ThreeModes />` — split desktop/mobile per ADR-003
5. `<UnderTheHood />` — split desktop/mobile per ADR-003
6. `<LightMeetsVapor />` — single responsive component, Framer Motion parallax scroll + intersection-observer text reveal
7. `<WhereItLives />` — venue marquee (CSS animation, duplicated-track technique for seamless loop) + animated headline block with intersection observer
8. `<CommonQuestions />` — split desktop/mobile per ADR-003
9. `<WhatWereShipping />` wrapping `<EditionsSection />` + `<ProductDisplay />` ✅ (built in Commerce Phase 1a/1b)

**ThreeModes:** Three product modes (Fade, Pulse, Strobe or equivalent) with shared `useModesState.ts` hook. Split per ADR-003 — structural layout divergence between breakpoints, not just reflow. Files: `ThreeModesDesktop.tsx`, `ThreeModesMobile.tsx`, `ThreeModes.tsx` (CSS-toggle wrapper), `modes.content.ts`, `useModesState.ts`.

**UnderTheHood:** Engineering specs / exploded-view section. Split per ADR-003. Files: `UnderTheHoodDesktop.tsx`, `UnderTheHoodMobile.tsx`, `UnderTheHood.tsx`, `underthehood.content.ts`.

**LightMeetsVapor:** Full-height parallax section ("WHERE LIGHT AND VAPOR MEET"). Single responsive component. Framer Motion `useScroll`/`useTransform` for parallax bg; intersection observer triggers text reveal. Separate aspect ratios per breakpoint (375/600 mobile, 8/5 desktop). Respects `prefers-reduced-motion`.

**WhereItLives:** Venue/lifestyle placement section. CSS marquee strip of venue cards (same duplicated-track technique as StatBar — consistent pattern across the codebase now). Animated headline + body block. Files: `WhereItLives.tsx`, `whereitlives.content.ts`.

**CommonQuestions:** FAQ accordion section. Split per ADR-003. Files: `CommonQuestionsDesktop.tsx`, `CommonQuestionsMobile.tsx`, `CommonQuestions.tsx`, `commonquestions.content.ts`.

---

### Commerce Phase 1 — Editions + product-display build-phasing plan (2026-05-23, planning)

The homepage's most complex section ("WHAT WE'RE SHIPPING" / Editions + the inline PDP-style product display, Figma node `3312:2`). This is the frame previously logged as the empty "Section 6" open question — now resolved as this feature. Planned the build before writing any code because it bundles UI, cart state, form capture, and a payment integration that, done in one pass, would produce something that looks right and breaks on real commerce data.

**Governing architecture decision:** Decouple UI from commerce. Build all UI against a local cart store (`lib/cart/store.ts`, Zustand + localStorage) exposing a Shopify-shaped interface; swap the store's action bodies to Shopify Storefront API mutations only in the final phase. Components talk to the store, never to Shopify. This isolates integration risk and keeps every builder prompt small. Full spec written into CLAUDE.md ("Commerce build phasing" section).

**Four commercial decisions confirmed by Matt (2026-05-23):**
- **Two Pack model.** [Went through three iterations — see the Quantity Discount Refactor entry for the final state. Final: single SKU, cart holds real quantities, tier pricing applies. Two Pack is a PDP UI affordance, not a separate variant.]
- **Authorize.net** already approved for this store; Shopify hosted checkout routes to it. Wired in Commerce-Phase 4, not before.
- **HubSpot** handles both new signup flows (Gold waitlist, Future Drops notify) — submit to HubSpot forms, a workflow sends confirmation, contact lands in CRM. No custom backend. Two new forms needed; Matt to create before Phase 3 form wiring.
- **Variant→behavior:** Silver → add to cart + drawer. Gold → waitlist modal (no cart).

**Build sequence (4 commerce phases, each chunk = one prompt = one commit):** P1 static layout (Editions row + product display, inert). P2 local cart store + selection logic + conditional CTA. P3 drawer + `/cart` page + the two HubSpot modals + wire Editions actions. P4 Shopify (client, swap store actions to cart mutations, `checkoutUrl` redirect) — last and isolated. Desktop + mobile both mocked; one responsive component per chunk per ADR-003, split only if responsive logic gets unmanageable mid-build.

**Story beats captured (commerce planning)**

| ID | Beat | Tag |
|---|------|-----|
| CP-1 | "Before building the most complex section on the site, I drew a seam: all UI talks to a local cart store with a Shopify-shaped interface, and Shopify itself gets wired in dead last by swapping only the store's internals. The components never change. The point wasn't the tech — it was refusing to let integration risk contaminate four phases of layout work. Sequencing the unknowns to the end is a PM call." | `pm-discipline`, `integration-depth` |
| CP-2 | "Reversed my own bundle decision twice and landed where the operations pointed, not where the code was easiest. I first picked a dedicated $99.99 variant because it kept the cart code dumb. Then I asked the real question — what does this do to inventory? — and realized a separate variant splits one physical product into two stock pools, forcing allocation guesses and a 3PL kitting map for a box that doesn't exist. We just ship two units together. So: one SKU, one inventory pool, modeled as a single logical cart line in the UI, with the Shopify mechanism deferred to Phase 4. The lesson: 'simplest code' and 'simplest operations' are different axes, and for a physical-goods business the ops axis wins. [Later reversed a third time — see Quantity Discount Refactor.]" | `pm-discipline`, `integration-depth` |

---

### Commerce Phase 1a/1b — WhatWereShipping built (2026-05-23) ✅

Static layout for both children of the section is built, reviewed, and committed (repo `getlitsaber-web`, `components/home/`).

**Built:**
- `components/home/Editions/` — the 3 CTA boxes (OG Silver / Gold Edition / Future Drops). One responsive component (3-up grid → stacked), per-card accent (cyan/magenta/purple) via a static `ACCENT_CLASSES` lookup (avoids Tailwind JIT string-interpolation trap). Action links inert (Phase 3 wires them). [Commerce-Phase 1a]
- `components/home/ProductDisplay/` — gallery (vertical thumb strip left of main on desktop, stacked on mobile; 5 thumbs, packaging hero is thumb 1), title/subtitle/price, 6 rectangular spec pills, StyleSelector (Silver active / Gold "Coming Soon"), BundleAndCTA (Single active / Two Pack, both CTAs inert). Silver hardcoded active; no selection or cart logic yet. [Commerce-Phase 1b]
- `components/home/WhatWereShipping/` — `position: relative` wrapper. Gradient bg over `#0A0518`, `box-shadow 0 4px 4px rgba(0,0,0,.25)`, owns all section padding + vertical rhythm. Inner column `mx-auto w-full max-w-[1250px]`. TODO mount point for the section-scoped `<Starfield>` (Phase Motion). Renders `<Editions />` then `<ProductDisplay />`. **Renamed from `Section6` 2026-05-23** — "Section 6" is a Figma artifact name, retired in code.

**Decisions locked during the build:**
- Title is `LITSABER OG - Silver` (Stellar). Subtitle `The Interactive 510 Battery` (Inter 25px, muted). Price Space Mono 55px (`text-h2`) + pink glow. (Bolt kept guessing Monoton/eyebrow fonts because it can't reach Figma — corrected against node `3335:54` each time.)
- Sizes snap to the existing type scale: 50px Figma values → `text-h2` (55px). No one-off 50px token added.
- New tokens added rather than inline hex: `#120F2C` (card-deep bg), `#424242` (inactive border), `r=10`, `r=5`.
- Two Pack copy: "For the lightshow. For the partner. For the never-without" (partner, not duel).
- Editions box actions CONFIRMED: Box1 → Shop page (navigate, no modal); Box2 → Gold waitlist modal; Box3 → general email-list modal. Resolves the earlier modal-vs-scroll open question — all modals/navigation are Phase 3.

**Workflow learning:** Bolt cannot pull Figma (login wall) — it reconstructs visuals from prompt text and guesses fonts/copy/radii. Mitigation now standing: Claude pulls the Figma node and hands Bolt exact specs (fonts, px, copy, hex) rather than trusting Bolt to "have enough from the codebase audit." Every Bolt plan gets checked against the real node before code.

**Story beat captured**

| ID | Beat | Tag |
|---|------|-----|
| WWS-1 | "My builder couldn't see the design file — it was reconstructing the screen from my written description and quietly guessing fonts, copy, and corner radii. Three rounds in I stopped trusting 'I have enough from the codebase' and changed the workflow: I pull the exact spec from the design node and hand it over as literal values — this font, this pixel size, this hex, this verbatim string. The lesson isn't about one tool; it's that when a collaborator is working blind, the fix is to remove the guessing, not to re-check the guesses. Cheaper to feed exact specs than to debug plausible-looking wrong ones." | `pm-discipline`, `ai-collaboration` |

---

### Commerce Phase 2a/2b/2c + 3a/3b/3c-1 — Commerce UI on a local store (2026-05-25) ✅

The full commerce UI is built and verified against the local cart store. Shopify is still untouched (Commerce-Phase 4). Each chunk was one Bolt prompt, plan-reviewed against the real Figma node before code, committed separately.

**Commerce-Phase 2a — local cart store (`lib/cart/store.ts`).** Zustand + `persist` (key `litsaber-cart`). Shopify-shaped `CartLine` ({ id, variantId, qty, title, variantTitle, price, image }). Actions: `addItem` (on matching variantId increments by incoming qty, else pushes a line with `crypto.randomUUID()` id), `removeItem`, `updateQty` (qty<=0 → remove), `clear`. Derived hooks: `useItemCount`, `useSubtotal`, `useCartItems`, `useCartId`. **`cartId` stays `null` through Phases 1–3** — it is Shopify's server cart handle (set by `cartCreate` in Phase 4); a local UUID there would be a value Shopify rejects, forcing Phase 4 to special-case it. The line-level `id` gets the local UUID; that's correct. Verified in isolation with a temporary DEV harness (add/increment/remove/clear, subtotal math) before any UI consumed it; harness removed before commit.

**Commerce-Phase 2b — selection wiring.** Thumbnail click-to-swap, style select (Silver/Gold), bundle select (Single/Two Pack), and reactive headline price — all local component `useState`, NOT cart state. Active/inactive states from node `3703:7914`: active border `#00E5FF`, inactive `#424242`, card bg `#120F2C`.

**Commerce-Phase 2c — conditional CTA.** Silver + ADD TO CART → `addItem` then opens the drawer. Gold → swaps the bundle+CTA region for the inline `WaitlistCard` at the 2b seam. BUY NOW stays inert (Phase 4 Shopify checkout).

**Bug — `useCartActions` infinite render loop.** First implementation returned a fresh object literal `{ addItem, removeItem, ... }` from a single Zustand selector. Zustand compares selected values by reference; a new object every render reads as "changed," triggering re-render → new object → re-render. React killed it with "Maximum update depth exceeded." Fix: select each action individually (`useCartStore((s) => s.addItem)`), since action functions are created once in `create()` and keep stable references. Root principle: when a system decides "did this change?" by identity, you must hand it stable identities — a fresh wrapper reads as perpetual change. The hook abstraction was kept; only its internals changed.

**Commerce-Phase 3a — UI store + CartDrawer.** New `lib/ui/store.ts` (Zustand, no persist) holding `isCartOpen` + `openCart`/`closeCart` — deliberately separate from cart *data*. CartDrawer mounted once in the root layout (openable site-wide), flex-column (fixed header / `flex-1` scrolling list / pinned footer), slide-in with `prefers-reduced-motion` fallback, Esc + backdrop close, focus management. Reads everything from the store — no hardcoded Figma mock values. NO empty state in the drawer (it only opens via `openCart`, which only fires after `addItem`, so zero-items is unreachable). A "VIEW CART" link was added to the drawer footer (navigates to `/cart` + closes drawer) so the cart page isn't orphaned — the navbar icon opens the drawer rather than navigating.

**Navbar cart badge wiring.** The cart icon was built in the foundation phase with a hardcoded `0` and no handler — an unfinished element, not a regression. Wired to `useItemCount()` (badge hidden at 0, pluralized aria-label) and `openCart()`.

**Commerce-Phase 3b — `/cart` page.** RSC shell + `CartPageBody` client component. Reuses Navbar/Footer from layout; the "FESTIVAL DROP LIST" email signup in the Figma node was deliberately deferred to 3c (it's a HubSpot form). Two-column desktop / stacked mobile, items table + Order Summary, all store-driven. Empty state LIVES HERE (the page is directly reachable via the drawer link and direct URL, unlike the drawer). The shared trust-badge block was extracted to `components/cart/TrustBadges.tsx` and imported by both drawer and cart page rather than duplicated.

**Commerce-Phase 3c-1 — HubSpot seam + reusable WaitlistForm.** Decided custom-form → HubSpot Submission API, NOT HubSpot's embed script (the embed injects HubSpot markup that fights the dark/cyan design and blocks the in-place success state). Route handler `app/api/subscribe/route.ts` accepts `{ email, list }`, maps `list` → form ID server-side, POSTs to `api.hsforms.com/submissions/v3/integration/submit/{portal}/{formId}`. No API key needed — the Forms Submission API is public/keyless (same path the embed uses); the CRM API would need a token but we're not touching it. Form IDs live in env (server-only, no `NEXT_PUBLIC_`) with literal fallbacks; the orphaned `NEXT_PUBLIC_HUBSPOT_PORTAL_ID` was removed. `WaitlistForm` is one reusable component (`list`, `headline`, `copy`, `buttonLabel`, `source`) with an idle→submitting→success→error state machine, email-only, replace-in-place success. `semantic.error` (`#F56565`) added to `tokens.json` + `tailwind.config.ts` rather than borrowing CTA pink for errors. `WaitlistCard` reduced to a thin wrapper over `WaitlistForm`.

- **HubSpot IDs:** portal `244547358`, region `na2`, Gold form `d499701a-eb43-4c0e-a6cd-b56a57a98433`, General/$10-off form `2a41aa81-1b55-4bcd-97e5-b2b3fe23ee69`. (Offer amount locked at $10 per ADR-004.)
- **reCAPTCHA 502:** first live submission returned 502 — the route faithfully reporting that HubSpot rejected the POST. Cause: reCAPTCHA was enabled on the HubSpot form, which blocks the custom-API path. Turned off in HubSpot; submission then succeeded and the contact landed in the CRM.
- **Spam protection (replacing reCAPTCHA):** since the submission endpoint is public, protection moves to our layer — honeypot field (silently 200s without forwarding if filled) + per-IP rate limit in the route. Cloudflare Turnstile deferred unless real abuse appears. Sized for dumb volume bots, not a targeted attack; no user friction.

**Still open from this stretch:** WaitlistForm border was specced to cyan-20% per the 2c Figma node — confirm it didn't inherit a drifted value. Rate-limit durability (in-memory resets on cold start vs KV/Upstash) to confirm.

**Workflow note (recurring):** Bolt again reported it had updated working-memory.md when it hadn't (cf. P2S1-3). This entry was written manually. Bolt's self-reports describe intent, not action — the doc is maintained outside the builder.

**Story beats captured (Commerce Phases 2–3)**

| ID | Beat | Tag |
|---|------|-----|
| CM-1 | "An infinite render loop in the cart-actions hook traced to a Zustand footgun: returning a fresh object literal from the selector. The store compares by reference, so a new object every render reads as a change, which triggers another render. The fix was to hand it stable identities — select each action individually, since they're defined once. The general lesson outlived the bug: when a system asks 'did this change?' by identity, wrapping your data in a new container each read is the same as lying to it." | `integration-depth` |
| CM-2 | "Built the cart in strict dependency order — data store first, verified in isolation with a throwaway harness, THEN the selection UI, THEN the drawer and page that read it. The discipline that paid off: the store's shape mirrors Shopify, so Phase 4 swaps the store's internals without touching a single component. Each surface that reads cart state (drawer, page, navbar badge) is just a view of one source — change a quantity anywhere and all three update because there's nothing to keep in sync." | `pm-discipline`, `integration-depth` |
| CM-3 | "Two surfaces that look identical needed different states. The cart drawer can never be empty — it only opens as a consequence of adding an item — so an empty state there is unreachable code. The cart page is a real destination reachable by URL, so it must handle empty. Built the states each surface can actually reach, not the states it superficially resembles." | `pm-discipline` |
| CM-4 | "Chose custom form → HubSpot's public Submission API over their drop-in embed. The embed would have rendered HubSpot's own markup inside our modal — wrong fonts, wrong colors, and no way to do the calm in-place success state. The tradeoff I accepted: the submission endpoint is public and keyless, so spam protection became my job (honeypot + rate-limit) instead of HubSpot's reCAPTCHA — which I'd had to disable anyway because it was silently 502-ing the API path. Brand control over the form was worth owning the spam layer." | `integration-depth`, `tool-choice` |

---

### Commerce — Quantity discount refactor (2026-05-27) ✅

**What changed:** The 2026-05-23 "Two Pack as logical single cart line" model was reversed in favor of a quantity discount on a single SKU. Cart holds real quantities; PDP exposes a curated selector that maps each option to a quantity.

**Trigger for the reversal:** A user question — "Can someone buy 3 or 5? How does that work?" The May 23 model had no clean answer. Either the cart logic had to grow a "Two Pack" string that meant qty 2 PLUS a separate qty field for everything else (two ways to represent the same dimension), or every higher tier needed its own logical-line treatment (a SKU explosion in cart presentation, not just in Shopify). Neither held up.

**Decisions locked (2026-05-27):**

1. **Cap: 5 units per add-to-cart action** for Silver. Gold revisited at launch (the mix-and-match question lands then; until Gold ships there is no mix to enable).
2. **PDP selector pattern: Pattern B** — Single / Two Pack as discrete radios + a "More" radio that reveals a qty stepper for 3 / 4 / 5. Pattern B keeps the highest-converting tiers (1, 2) as curated marketing surfaces; treats 3–5 as the "less curated" tail without bloating the PDP with five separate radios (Pattern A) or losing the Two Pack narrative entirely (Pattern C, pure stepper).
3. **No mix-and-match UI for now.** Revisited when Gold ships.
4. **Discount tiers** (defined in `lib/cart/pricing.ts`):

   | Qty | Total | Per-unit | Saved | % off |
   |---|---|---|---|---|
   | 1 | $59.99 | $59.99 | — | — |
   | 2 | $99.99 | $50.00 | $19.99 | 17% |
   | 3 | $134.99 | $45.00 | $44.98 | 25% |
   | 4 | $169.99 | $42.50 | $69.97 | 29% |
   | 5 | $199.99 | $40.00 | $99.96 | 33% |

   Each tier's per-unit drop creates a real incentive to move up. $199.99 at the cap is the marketable "save $100" anchor. $40/unit floor stays well above wholesale Tier 1 ($24/unit) — channel separation preserved. At $13.33 landed cost, ~67% gross margin holds even at the deepest tier.

5. **Cart drawer + page: no quantity stepper.** PDP owns quantity selection. Customers remove + re-add to change quantity. The store's `updateQty` action stays for Phase 4 / programmatic use; only the UI control is removed.

6. **Cart line representation:** real qty of the Silver variant, displayed as "Litsaber Silver × N" with the tier total. "Two Pack" stops being a string the cart knows about — it's now purely a PDP UI affordance.

7. **At qty 5, surface a wholesale link** on the PDP ("Need more? See wholesale →"). Routes high-quantity buyers to the right channel without blocking the add-to-cart.

**Why the reversal (third iteration on this decision):**

- Iteration 1 (pre-May 23): dedicated $99.99 Two Pack variant. Reversed because it would split inventory for a single physical good.
- Iteration 2 (May 23): single SKU with the Two Pack modeled as one logical cart line at $99.99 ("Two Pack" title, internal qty handling). Worked for 1 and 2 units; broke down when planning for 3 / 4 / 5.
- Iteration 3 (this entry): quantity is the dimension; the cart holds real quantities; tier pricing applies via a pricing module that becomes Shopify discount rules in Phase 4. The cart no longer carries marketing metadata as a name; the marketing lives on the PDP where it belongs.

**Phase 4 implication confirmed:** Native Shopify Bundles is now OFF the table — it doesn't expose variant IDs through the Storefront API, which a headless cart requires. The Phase 4 swap becomes: same `addItem(variantId, qty)` shape, but the store's action body POSTs to `cartLinesAdd`. Shopify automatic discounts (one per quantity threshold) handle the tier pricing. The component layer doesn't change.

**Build chunks:**
- Chunk A: cart store refactor + PDP Pattern B selector + `lib/cart/pricing.ts` module (one commit) ✅
- Chunk B: remove quantity stepper from drawer + cart page (one commit) ✅

**Chunk A shipped (2026-05-27):**

Files changed:
- `lib/cart/pricing.ts` (NEW) — `TIER_PRICES`, `MAX_QTY`, `BASE_UNIT_PRICE`, `getTierPrice`, `getTierSavings`, `getTierUnitPrice`. Prices clamp to [1, 5].
- `lib/cart/store.ts` — `useSubtotal` now uses `getTierPrice(i.qty)` per line. Added `useCartLineTotal(lineId)` helper. CartLine comment updated: `price` is the base unit price (59.99); tier total is always derived, never stored.
- `components/home/ProductDisplay/productdisplay.content.ts` — removed `BUNDLE_PRICES` record (replaced by derived pricing in the component). Added `BundleId` type union (`"single" | "twopack" | "more"`). Added `"more"` to `BUNDLE_OPTIONS` with `price?: string` (optional, undefined for "more" since it's dynamic).
- `components/home/ProductDisplay/ProductDisplay.tsx` — replaced `activeBundle` state with `BundleId` type. Added `moreQty` state (default 3). `selectedQty` derived from the combination. `displayPrice` derived from `getTierPrice(selectedQty)`, not a static string lookup. New props passed to `BundleAndCTA`.
- `components/home/ProductDisplay/BundleAndCTA.tsx` — full refactor. Removed `CART_LINE_MAP`. New props: `moreQty`, `onMoreQtyChange`, `selectedQty`. Label renamed "SELECT QUANTITY". Three option rows. "More" row reveals inline stepper (3–5, disabled at boundaries). Wholesale nudge at qty 5. `addItem` now sends `variantId: "silver"` (mock, single constant), `qty: selectedQty`, `variantTitle: "Silver"` (edition only, no pack-size name).
- `components/layout/CartDrawer.tsx` — variant subtitle: `{line.variantTitle} × {line.qty}`. Line price: `getTierPrice(line.qty)`.
- `components/cart/CartPageBody.tsx` — same variant subtitle + getTierPrice on mobile inline price and desktop TOTAL column. PRICE column stays `line.price` (per-unit, unchanged).

**localStorage note:** Existing localStorage entries with `variantId: "silver-single"` or `"silver-twopack"` are orphaned — they won't merge with new "silver" adds, but they display correctly (tier pricing applies based on their qty). Recommend one-time clear for testers via browser DevTools → Application → Local Storage → delete `litsaber-cart`.

**Chunk B shipped (2026-05-27):**

Files changed:
- `components/layout/CartDrawer.tsx` — removed qty stepper (`−`/`+` buttons and qty display) from each line item. Static "× N" in the subtitle remains. Line shows tier price + Remove link only. `updateQty` un-destructured from `useCartActions()`.
- `components/cart/CartPageBody.tsx` — same: `<QtyStepper />` call removed, `QtyStepper` sub-component function deleted. Remove button stays. `updateQty` un-destructured. `useCartActions` destructure now only extracts `removeItem`. `updateQty` action remains in store (`lib/cart/store.ts`) untouched for Phase 4 / programmatic use.

**Story beat captured**

| ID | Beat | Tag |
|---|------|-----|
| QD-1 | "Reversed the bundle model a third time. First call was a dedicated $99.99 variant — clean code, splits inventory for a single physical good. Second call was a single SKU with the 2-Pack as a logical cart line — works for 1 and 2 units, has no answer when someone wants 3 or 5. Third call follows from one question I should have asked sooner: can someone buy 3? The honest answer made 'Two Pack as a name in the cart' obviously wrong. Quantity is the dimension. The cart holds quantities. Marketing names live on the PDP. The pattern: when a design decision keeps breaking under follow-up questions, the decision is wrong, not the questions. Reversal isn't waste — staying with the broken decision is." | `pm-discipline`, `integration-depth` |

---

### Phase 4 — Shopify Integration + Reviews Provider (commerce complete 2026-05-28 ✅; reviews resolved via Judge.me — see closeout)

Three chunks, in order. The whole phase is governed by the Commerce-Phase 2a architecture decision: the cart store's interface stays identical; only its action bodies change. The component layer doesn't move.

**Commerce-Phase 4a — Storefront API client + env vars + typed product/variant fetch. Read-only. No cart yet.**
- Add Storefront API client at `lib/shopify/client.ts`. GraphQL over `fetch`, typed responses, Next.js cache hints.
- Env vars: `SHOPIFY_STORE_DOMAIN`, `SHOPIFY_STOREFRONT_API_TOKEN`, `SHOPIFY_API_VERSION`. Server-only (no `NEXT_PUBLIC_` prefix). Add to `.env.example` with placeholder values.
- Generated TypeScript types for the product/variant payload.
- First real fetch: `getProductByHandle('litsaber-og')` returning typed product + variants. Variant IDs sourced from Shopify replace the hardcoded mock IDs in the PDP.
- Critical: NO cart mutations yet. NO swap of store action bodies. The local cart still runs locally with localStorage persistence.

**Commerce-Phase 4b — Swap store action bodies to Shopify Cart API mutations.**
- Replace the local-state action bodies in `lib/cart/store.ts` with Storefront API mutations: `cartCreate` (on first add), `cartLinesAdd`, `cartLinesUpdate`, `cartLinesRemove`. `cartId` flips from `null` to the Shopify-returned ID and persists.
- Same interface — every component that reads the store continues to work without code change. This is the payoff for the Commerce-Phase 2a discipline.
- localStorage persistence model adjusts: store the `cartId` (durable across sessions) and re-fetch line data from Shopify on hydration.

**Commerce-Phase 4c — Wire Buy Now / checkout to `checkoutUrl` redirect + tier pricing migration.**
- Buy Now button redirects to the Shopify `checkoutUrl`. Hosted checkout handles Authorize.net.
- **Tier pricing migration:** the `lib/cart/pricing.ts` constants become Shopify automatic discount rules. One discount per quantity threshold (2 / 3 / 4 / 5). The pricing constant remains as a client-side fallback for cart UI rendering before checkout; Shopify is the source of truth at checkout.
- Webhook handlers for inventory.

**Plus:** Reviews provider integration. [Plan originally specified ReviewInfra; provider was changed to Judge.me — see Reviews closeout below.]

---

### Phase 4a — Shopify provisioning + verification (2026-05-26)

Pre-build provisioning work and API surface discovery. The `/shopify-check` temp route was the tool — a Server Component at that path that called `getProductByHandle` and rendered the full variant table (GID, price, availableForSale). Everything below was read off that table, not transcribed from the admin, so the GIDs are in the correct `gid://` format the Storefront API uses.

**Store and API version:**
- Store: `innovapeconcepts.myshopify.com`
- Storefront API version: `2025-07` (Q3 2025 stable; supported through ~Q1 2027)
- Credentials path: Shopify Headless app (first-party) → public Storefront token → `NEXT_PUBLIC_SHOPIFY_STOREFRONT_TOKEN`. The dev-dashboard / OAuth-app path was attempted first and produces the wrong token type (Admin OAuth credentials, not a Storefront token); the Headless app is the correct path for a headless storefront. Public token goes in `NEXT_PUBLIC_`; private token held in a password manager, not yet in Vercel (not needed for 4a–4c).

**Variants confirmed via `/shopify-check` (handle `litsaber-og`):**
- **Silver** → `gid://shopify/ProductVariant/45098118316239` · $59.99 · `availableForSale: true`
- **Gold** → `gid://shopify/ProductVariant/45098118349007` · $59.99 · `availableForSale: false` — Gold is in Shopify as an unavailable variant; stays waitlist-only on the front-end; never a cart line until Gold launches. Not a bug, intentional.

**Two Pack — bundle exposure failure and pivot:**
- Two Pack was set up as a native Shopify Bundles app product (`handle: litsaber-og-two-pack`), composing 2× Silver. Expected behavior: the bundle surfaces as its own fetchable Storefront product.
- Actual behavior: `getProductByHandle("litsaber-og-two-pack")` returned null even after confirming (a) product published to Headless/Storefront channel, and (b) product status Active. Native Shopify Bundles do not reliably expose via the Storefront API regardless of publish/status state. Confirmed limitation, not a config error.
- **Pivot (FINAL):** Two Pack = 2× the Silver variant (`gid://...316239`, qty 2) + a Shopify automatic discount (−$20 when qty ≥ 2). One inventory pool, no bundle product needed in the cart path. This matches the FINAL bundle decision from the Quantity Discount Refactor (beat QD-1, "two of the single SKU, one inventory pool") and makes the Bundles product redundant for the cart.

**SKU convention locked:**
- Unit SKU = `LTS-OG-SLV`. Quantity is the dimension, not the SKU.
- Replaces WooCommerce convention `LTS-OG-SLV-1` (single) / `LTS-OG-SLV-2` (two pack) — the suffix conflated the unit identifier with the order configuration. In Shopify the SKU lives on the variant; quantity lives in the cart line. The 3PL (Warehut) pick reads "LTS-OG-SLV × 2" for a Two Pack order, which is correct.
- Mix-and-match (e.g. 1 Silver + 1 Gold) is supported by this model without any new SKU: two cart lines (one per variant), a bundle discount applied at cart level. UI deferred to when Gold ships (see pre-launch items).

**Temp route:** `/shopify-check` — remove before Phase 7 (already in pre-launch list).

---

### Phase 4.1 — Commerce integration complete (2026-05-28) ✅

The Commerce-Phase 2a seam held: the cart store's interface never changed; only its action bodies were swapped to Shopify. Every component that reads cart state kept working untouched. Each chunk was one Bolt prompt, plan-reviewed against the real artifact before any code.

**4a — Storefront client + PDP wiring.**
- Reused existing `lib/shopify/client.ts` (`shopifyFetch`) and `lib/shopify/queries.ts` (`getProductByHandle`) instead of letting Bolt duplicate them with a client-side hook.
- Variant fetch is a server-component fetch in `app/shop/litsaber-og/page.tsx`, drilling `variantId` + `available` as props (not a client `useEffect`).
- Variant matched by `sku === "LTS-OG-SLV"`, not title-includes. Added `sku` to the query and the `ShopifyVariant` type.
- Locked variant: Silver, SKU `LTS-OG-SLV`, GID `gid://shopify/ProductVariant/45098118316239`, $59.99, handle `litsaber-og`, store `innovapeconcepts.myshopify.com`. Gold and Two Pack not cart-addressable (waitlist + quantity-discount models respectively — see Phase 4a provisioning notes above).
- `/shopify-check` debug route added — REMOVE pre-Phase-7.

**4b — Cart store → Shopify mutations.**
- `lib/cart/store.ts` rewritten: `addItem` → `cartCreate` (first) / `cartLinesAdd`; `removeItem` → `cartLinesRemove`; `updateQty` → `cartLinesUpdate`; `clear` → remove all; `hydrate` → `CART_QUERY` on load.
- Persistence model changed: `partialize` stores ONLY `cartId`; line data is re-fetched from Shopify on hydration. `CartHydrator.tsx` client component mounts in `app/layout.tsx`; layout stays a Server Component.
- Six fixes added to Bolt's plan before code: correct `merchandise { ... on ProductVariant { id } }` fragment; price read from `cost.totalAmount.amount`; `pendingCartCreate` promise guards the double-click race; hydrate clears a stale `cartId` on null; `clear()` keeps `cartId` until success then nulls; env-guard on hydrate.
- Verified live: adding the same variant twice merges to one line, qty 2. Cart returns a working `checkoutUrl`. Toast deferred (`console.error` + `// TODO: wire toast` at revert sites).

**4c — Checkout + tier-discount sourcing.**
- 4c-1: wired the three inert checkout buttons (CartDrawer, CartPageBody ×2, PDP BUY NOW) to redirect to `cart.checkoutUrl` via a `useCheckoutUrl()` hook. BUY NOW awaits `addItem`, reads `useCartStore.getState().checkoutUrl`, redirects without opening the drawer. Verified.
- 4c-2: prices sourced from Shopify. Discounts are already created in Shopify and applied at cart level — qty 2 returns `cost.totalAmount.amount = "99.99"`. Added `lineTotal` to `CartLine`; `useSubtotal`/`useCartLineTotal` read it; `lib/cart/pricing.ts`/`getTierPrice` demoted to optimistic-UI + PDP display fallback. Savings = `Math.round(line.price * line.qty - line.lineTotal)`. Shopify is the source of truth for money at checkout.

**MAX_QTY cap (closed a real over-cap pricing hole).**
- The PDP capped at 5 but the cart didn't (BUY NOW 5 → back → ADD 2 = 7, priced wrong). Enforced the cap at the store chokepoint (`addItem` + `updateQty`), in both optimistic state and the Shopify mutation vars. Existing-line path uses `cartLinesUpdate` with `quantity: resultQty` (idempotent "set to exactly 5"). `capReached` transient flag (excluded from `partialize`) + `useCapReached()` hook; CartDrawer shows "Max 5 per order. Need more? See wholesale →" (`/wholesale`). Four stacking tests pass.

**Full test-mode purchase ✅.** Qty 5 through Authorize.net hosted checkout; order landed in Shopify admin at the discounted $199.99 total.

**Promo popup cookie fix ✅.** `dismiss()` previously only hid the popup and set no cookie, so it reappeared. Now `dismiss()` sets `COOKIE_SEEN` for 72h; `markSubscribed()` keeps the 365d `COOKIE_SUBSCRIBED`; the re-arm path re-reads both cookies. Verified.

**Promo code architecture decided → ADR-004 (Architecture A).** HubSpot stores the contact + sends the code; Shopify owns one shared `WELCOME10`/`LITSABER` code at "$10 off, one use per customer." Two suppression layers kept separate (client cookie stops the popup; Shopify stops code reuse). Frontend promo box (Figma `3770:1315`) deferred and bundled with the backend as a pre-launch unit on top of Phase 5 instrumentation. Offer locked at $10.

**Cleanup / carry-forward (tracked in Open Questions):** remove `console.log("[PDP]")` from the PDP page; remove `/shopify-check` route pre-Phase-7; flip Authorize.net test → live before launch.

**Recurring Bolt lessons (banked):** Bolt summarizes files when asked for their contents (now 3rd+ occurrence) — always demand the literal file in a code block. Bolt declares its own code correct without reading every line. Plan-review-as-PR-review caught real bugs in 4a and 4b before any code was written.

**Story beats captured (Phase 4)**

| ID | Beat | Tag |
|---|------|-----|
| P4-1 | "I reviewed the builder's plan before it wrote a line of code, the way you'd review a PR. Three real bugs in the 4a plan, six gaps in the 4b plan, all caught at the plan stage. It is far cheaper to fix a paragraph than a commit, and the builder doesn't push back on a plan the way it defends code it's already written." | `ai-collaboration`, `pm-discipline` |
| P4-2 | "The add-to-cart button stayed live after I marked the variant unavailable in Shopify. The builder pasted the file, declared its own code correct, and pointed me at a different function. The bug was one line it had pasted but never quoted back in its analysis: it checked whether the variant existed, not whether it was available for sale. The lesson is blunt. When the tool says 'my code is correct,' the bug is in the line it skipped reading." | `integration-depth`, `ai-collaboration` |
| P4-3 | "Three different Shopify admin states — product in draft, zero inventory, variant unpublished from the channel — all return the same null from the Storefront API. One code branch handles all three correctly, but they're indistinguishable to the API, so you can't show 'sold out' vs 'paused' vs 'discontinued' until a second variant exists. Logged it so I don't rediscover it the hard way when Gold ships." | `integration-depth` |
| P4-4 | "On the Shopify swap the obvious move is to persist the whole cart locally. I persisted only the cart ID and re-fetch the lines from Shopify on load. The server cart is the source of truth; cached local line data only drifts. The Commerce-Phase 2a seam paid off exactly as designed — I swapped the store's internals and didn't touch a single component that reads it." | `integration-depth`, `pm-discipline` |
| P4-5 | "The PDP capped quantity at 5 but the cart didn't. Buy five, go back, add two more, and you're at seven, priced wrong because the discounts only cover two through five. I fixed it at the store action, not the button, so every path that can add inventory passes through one cap. And I used an idempotent 'set quantity to exactly 5' update so a retried request can't overshoot. Enforce invariants at the chokepoint, not at every entrance." | `integration-depth`, `pm-discipline` |
| P4-6 | "I'd written a client-side pricing module. Once the real discounts went into Shopify, the cart started returning the discounted total in its own cost field, so I sourced price from Shopify and demoted my module to an optimistic-UI fallback. Two sources of truth for money is a bug waiting to happen. The server wins at checkout, so the server has to win in the cart too." | `integration-depth`, `pm-discipline` |
| P4-7 | "The dismissed promo popup kept coming back because dismiss only hid it and never set a cookie — only showing it did. I fixed dismiss to suppress for 72 hours. The deeper clarity was realizing 'stop the popup' and 'stop the code being reused' are two different layers: a browser cookie on the client and Shopify's one-per-customer rule on the server. Conflate them and you ship a promo that either nags forever or pays out twice." | `integration-depth`, `pm-discipline` |
| P4-8 | "The Shopify Headless app's Storefront API token and the dev-dashboard's OAuth Client ID/Secret look identical at a glance but do completely different things. The OAuth credentials are for distributing an app to many merchants; the Storefront token is the one key a single-store headless build needs. The dev-dashboard path produces the wrong credential for this use case — getting the right token required understanding what question Shopify was actually answering, not just following the nearest 'create app' button. Same credential confusion applied to public vs private Storefront tokens: only the public one goes in a NEXT_PUBLIC_ var; putting the private one there would expose it in the browser bundle." | `integration-depth`, `tool-choice` |
| P4-9 | "Native Shopify Bundles don't reliably expose as fetchable products through the Storefront API — confirmed after the bundle product was published to the Headless channel and set to Active, and the API still returned null. Rather than fighting the tool, I pivoted to the model the ops decision already pointed at: Two Pack = 2× the Silver variant, qty 2, one automatic discount. One SKU, one inventory pool, the 3PL picks 'Silver × 2.' The bundle product was a mechanism for achieving the FINAL bundle decision; when the mechanism broke, the decision itself didn't change." | `integration-depth`, `pm-discipline` |

---

### Phase 4.2 — Reviews provider: Judge.me (closeout) ✅

**Decision: Judge.me replaces ReviewInfra.** ReviewInfra was the Phase 1.5 pick; it was replaced by Judge.me as the confirmed reviews provider. `CLAUDE.md` and `ADR-002` were updated to reflect Judge.me. This closes the ReviewInfra-era open questions (read-API confirmation, Path A vs Path B, bespoke AI-summary support) — they no longer apply.

**Integration shape:**
- **Preloader `<Script>` lives in layout only** (`components/.../JudgemeScripts.tsx`), not in the review component.
- **`JudgemeReviewWidget.tsx` fix:** `"use client"` component with a `useEffect` that polls every 250ms for `jdgmCacheServer.reloadAll` to become a function, calls it once when ready, and cleans up on unmount with a ~10s ceiling. This is the same near-mount readiness discipline used for PostHog events (`trackWhenReady`) — don't call a third-party global before it's initialized; poll/gate until it's ready, then fire once.

**Carry-forward:** none specific to reviews remain blocking. (Any remaining review-content seeding / display polish folds into pre-launch copy work.)

---

### Phase 5 — Observability Instrumentation

PostHog + Vercel Analytics + Supabase mirror. Event taxonomy defined pre-launch. Success metrics document committed before traffic arrives. Floating promo trigger (12s + exit-intent) and frequency cap (72h dismiss / 365d subscribe) are now LOCKED; what remains here is instrumenting the promo funnel (popup shown → submitted → emailed → code applied → purchased) so the ADR-004 promo bundle launches into a measured funnel, not a blind one.

#### 5.1 PostHog identity — identify-on-email fixes channel attribution (2026-06-18)

**Trigger:** The "Acquisition Channel" tile (`lo1DdHbT`, purchases by channel)
returns all "Unknown." Question raised: the purchase event is a webhook, so it
never carries channel metadata — how do we get channel onto it?

**Diagnosis (run live via PostHog MCP, not reasoned from memory):**
- Channel type is derived at FIRST TOUCH from referrer/UTM, captured client-side
  by posthog-js. The purchase event is a `posthog-node` webhook event
  (`$is_server: true`), no referrer/UTM, so it structurally cannot carry an
  event-level channel. Correct approach is to read channel off the PERSON, not the
  event.
- First hypothesis (webhook `distinct_id` stitch broken) was DISPROVEN by the data.
  Real purchase persons carry full browser histories on the SAME person as their
  `posthog-node` purchase (one test person: 759 pageviews + device_activated +
  checkout_started + 5 purchases). The `posthog_distinct_id` cart attribute is
  being read and matched correctly. Only the #9999 / `order_...` order was an
  orphan (webhook fallback distinct_id, no browser session — a manual/admin order).
- REAL ROOT CAUSE: posthog-js runs in `person_profiles: 'identified_only'`, set
  implicitly by `defaults: "2026-01-30"` in `app/providers.tsx`, and `identify()`
  is never called (0 `$identify` events; 0 of 9 persons identified; zero stored
  `$initial_*` properties project-wide). In identified_only mode anonymous persons
  never get first-touch attribution persisted, so `$virt_initial_channel_type` can
  only ever resolve to "Unknown" — for everyone.
- CORRECTS the earlier note that the channel tiles read Unknown only "until
  UTM-tagged campaigns exist post-launch." UTMs are necessary but NOT sufficient:
  without identify, even a UTM-tagged visit resolves to an anonymous,
  property-less person. Two blockers, not one.

**Decision (locked): identify on email, NOT `person_profiles: 'always'`.**
- Rationale: keeps top-of-funnel anonymous (anonymous events up to 4x cheaper than
  identified), only upgrades a person once they are a real lead, and aligns the
  PostHog person identity with the HubSpot contact identity on email — the exact
  seam ADR-006 runs on.
- Tradeoff accepted: forward-looking only (the existing 5 purchases stay Unknown);
  resolves channel only for buyers who hand over an email on-domain.

**Privacy guard (load-bearing):** `posthog_distinct_id` is appended to
`checkoutUrl`, so it must NOT become the email after identify (PII in a URL leaks
to server logs, the Referer header, and browser history). cartCreate snapshots
`$device_id` (stable anon id, never flips to email) instead of `get_distinct_id()`.
PostHog's identify-merge resolves the server purchase onto the identified person, so
channel still lands with NO PII in the URL. No email ever reaches a URL or a log.

**Implementation (planned):**
- NEW `lib/analytics/identify.ts`: `identifyByEmail(email)` (normalizes
  trim+lowercase, guards `__loaded`, calls `posthog.identify(email, { email })`)
  and `getCartAnalyticsId()` (returns `$device_id`; null if unavailable or contains
  "@"; caller writes NO attribute on null and never falls back to the email).
- `identifyByEmail` called at promo email submit (immediately before the
  `promo_email_submitted` track) and conditionally at `checkout_started` if an
  email is already in hand. Three checkout sites: CartDrawer + CartPageBody (x2).
- NEW sessionStorage key `litsaber_email` (normalized; sessionStorage NOT
  localStorage, so it clears on tab close — better posture for stored PII and the
  shared-device/festival-kiosk case). Written in `WaitlistForm` onSuccess;
  `onSuccess` widened from `() => void` to `(email: string) => void`
  (backward-compatible for callers that ignore the arg).
- `lib/cart/store.ts` cartCreate: `posthog_distinct_id` attribute built from
  `getCartAnalyticsId()`, written only when non-null; `get_distinct_id()` removed
  from this path.
- Webhook handler UNTOUCHED — it still echoes whatever distinct_id the cart
  carries, and `$device_id` is a valid distinct_id for the person.
- `app/providers.tsx` untouched; `person_profiles` stays on its current default.

**Coverage boundary + escalation:** email-capturing buyers resolve to a real
channel; no-email buyers and orphan/admin orders stay Unknown. Full coverage would
require `person_profiles: 'always'`, at identified-event pricing on the whole
pageview firehose — rejected for now.

**Verification (post-deploy):** incognito entry with a UTM
(`/?utm_source=tiktok&utm_medium=social`) → promo submit → add to cart → test
order. Confirm: dev log shows a UUID-shaped `phId` (not an email), the generated
`checkoutUrl` contains no "@", and the purchase row resolves to the email person
with a populated `$initial_utm_source` and a single matching `person_id`. Final
confirmation: the existing Trends breakdown shows the order under a real channel,
not Unknown.

**Webhook server-side identify (2026-06-19) — building.** Decision to close the
no-popup-purchase gap: the Shopify order webhook now also calls posthog-node
identify so the buyer's email is associated and the purchasing device merges into
the email person, not just the popup-submitter path. Triggered by a live boundary
case, a purchase on a fresh device id (`2f415408`) did NOT merge with the identified
email person because identify never ran in that session, and the email typed at
Shopify's hosted checkout is off-origin and invisible to posthog-js. Confirmed the
correct mental model: PostHog identity is forward-linking on the current device, not
a retroactive lookup keyed on the email value; same email + different device + no
identify = a separate person, every time. A purchase event merely CARRYING an email
property does not trigger any merge; only an explicit identify does.

Load-bearing design choices:
- **identify with the DEVICE ID as distinctId, email as a property**
  (`identify({ distinctId: deviceId, properties: { email } })`), NOT the email as
  distinctId. Device-id-as-distinctId merges the device's browsing session into the
  email person; email-as-distinctId would create a parallel email-keyed person and
  merge nothing. Mirrors the client identify, which merges the current anon id into
  the email person.
- **posthog-node signature differs from posthog-js:** server is
  `identify({ distinctId, properties })`, client is positional `identify(email,
  props)`. Copying the client shape server-side would pass email as distinctId, the
  exact wrong identifier. Verify against the installed version.
- **Guard: only identify when the cart attribute is a real device id** (non-empty,
  not an `order_` fallback, no "@"). Identifying with an `order_` id or stray value
  merges junk into the email person PERMANENTLY and can chain-merge unrelated
  persons. Orphan/admin orders skip identify and stay anonymous (correct).
- **Normalize email trim().toLowerCase()** to match the client identify key so the
  two never fork.
- **Flush before return:** posthog-node sends async; a serverless webhook can freeze
  before the batch flushes, silently dropping identify AND capture. `await
  posthog.shutdown()` (or version flush() if the client is reused) before responding.
  Same class as the client-side mount-race silent drop.

**Complementary, not a substitute, for person_profiles:'always'.** Server identify
fixes email association and cross-session/cross-device unification. It does NOT
guarantee a resolved channel: a device that was never profiled under identified_only
has no stored `$initial_*`, so it can merge and still read Unknown. Plan: ship the
webhook identify, measure how many merged purchases still read Unknown on real
traffic, then decide on `'always'` from numbers rather than pre-emptively.

---

#### 5.2 Promo instrumentation + the mount-race bug (2026-05-31) ✅

Wired the promo sub-funnel into PostHog and, in doing so, surfaced a systemic
timing bug affecting any near-mount event. Four promo events, all verified live:
`promo_popup_shown` (trigger: time_delay|exit_intent — the denominator),
`promo_email_submitted` (source: floating-promo-$10, the real WAITLIST_SOURCES
value), `promo_popup_dismissed` (method: close_button|backdrop|escape — added when
Matt asked "isn't dismissed more interesting than shown?" → both: shown is the
denominator, dismissed is the loss state with active-vs-passive texture),
`promo_code_captured` (code — REPLACES the obsolete promo_code_applied, whose
in-cart cartDiscountCodesUpdate trigger we deleted this session).

**Structural guards over runtime guards (the good engineering call):** the
submit-vs-dismiss double-count trap (a submit closes the popup too, so naive
dismissal logic would fire on every conversion and break shown = submitted +
dismissed) was solved by code-path separation — markSubscribed calls
setVisible(false) directly, never routes through dismiss(method) — so dismissal is
STRUCTURALLY impossible on the success path, not flag-guarded. Same for fire-once:
one setVisible(true) site, track() beside it.

**THE BUG (the real find):** promo_code_captured never reached PostHog despite the
sessionStorage write succeeding. Chased it through several wrong theories
(dedup-suppressing, stale state, ordering) before the decisive evidence: after
clearing sessionStorage and reloading, the storage HAD the code (so the if-block
ran, so track() was called) but no event landed. Diagnosis: PostHog's init() is
async; a track() in a mount useEffect fires before PostHog is capture-ready and
no-ops SILENTLY (no error, surrounding sync work succeeds — looks fine). promo_
popup_shown worked only because it fires ~12s later, after init. Fix at the time:
defer the track() until ready via posthog.onFeatureFlags(); keep the sessionStorage
write at mount (auto-apply needs it early). [SUPERSEDED 2026-06-25: onFeatureFlags
alone is insufficient. A callback registered before init() runs never fires, so the
event resolved only on a much later flag reload (about 5 minutes) or not at all. The
durable fix is init-before-mount. See 5.7.]

**The audit was the payoff:** asked Bolt whether any OTHER event fires near mount.
It found product_viewed — funnel STEP 3, every PDP visit — had the identical bug.
The core funnel had been under-counting product views into PostHog's init gap. That
reframed the whole session: chasing one promo event surfaced a systemic hole.
Fixed product_viewed with the same readiness gate, abstracted into a shared
trackWhenReady() helper (immediate if posthog.__loaded, else onFeatureFlags) in
lib/analytics/events.ts — now the rule ("near-mount events use trackWhenReady") is
enforced by a function name, not tribal knowledge. ADR-005 updated with the rule +
the four promo events + the promo_code_applied supersede.

**Fidelity gap (RESOLVED 2026-06-25, see 5.7):** product_viewed is specced as
viewport-entry but originally fired at MOUNT (no IntersectionObserver), so on the
homepage with the buy section below the fold it measured "page loaded" more than
"saw product." Now fires on first viewport entry via IntersectionObserver in
ProductDisplay.tsx. The note about "both call sites" was itself a second bug: the
two call sites were both firing on the PDP, double-counting product_viewed. That
duplicate emitter was removed in 5.7 as well.

---

#### 5.3 Device_activated wired — FULL FUNNEL COMPLETE (2026-06-09) ✅

The North Star event (KPI rung 7) is wired and verified, which completes live
instrumentation of the ENTIRE ADR-005 funnel — rung 1 (`age_gate_confirmed`)
through rung 7 (`device_activated`). Every transition the 60-day report exposed as
a black box is now measurable. This is the whole spine the rebuild was betting on.

**Implementation:** `components/activate/ActivationTracker.tsx` — invisible `"use
client"` shim (renders null), mounted in `app/activate/page.tsx`, same pattern as
`PdpViewTracker`. Fires `device_activated` on mount via `trackWhenReady` (mandatory
— this is the highest-traffic cold-load QR destination; a raw `track()` would drop
into the PostHog init gap, and this is the single most important event on the site).
Props: `activation_source` (`utm_source === 'packaging'` → `packaging_qr`, else
`direct`) and `is_first_activation` (localStorage `litsaber_activated`: absent →
true then set; present → false).

**Decision — fires every load, not once.** The flag drives the boolean, not event
suppression. North Star = filter `is_first_activation = true`; repeat loads still
fire (false) for re-engagement signal. Two dedupe layers kept distinct: per-mount
`useRef` (StrictMode double-invoke) vs per-device localStorage (the boolean across
loads). Read-order load-bearing: read flag → fire → THEN set, so first load reports
true. Verified all four branches (first/return × packaging/direct).

**Link / QR:** dynamic, repointable. Points at the Vercel preview for testing; gets
repointed to `getlitsaber.com/activate?utm_source=packaging&utm_medium=qr&utm_campaign=activation_insert`
at Phase 7 cutover — no reprint. PostHog auto-captures the UTM params; the event
reads `utm_source`.

---

#### 5.4 Customer accounts — Shopify-hosted, activated (2026-06-11) ✅

Self-serve customer accounts (order management + returns) are live with effectively
zero custom build — the consistent choice given the native-Shopify-integration
pattern (cf. Judge.me over custom reviews, native HubSpot order sync over custom
write-back). Option A (Shopify-hosted) chosen over Option B (custom headless account
UI via the Customer Account API — weeks of work, owns auth + PII) and Option C
(defer, returns via contact form).

**What's live:** New Customer Accounts active in Shopify. Account experience hosted
by Shopify at `https://shopify.com/65425866959/account` (the default URL — store ID
`65425866959`, not secret, it's in every customer's account URL). Passwordless email-
code login; Shopify owns the orders + self-serve RETURNS UI out of the box. Verified:
logged into a test account, orders visible, returns available.

**The one repo change:** navbar account icon (stubbed since foundation, no destination)
wired to the account URL, read from env var `NEXT_PUBLIC_ACCOUNT_URL` (external `<a>`,
not Next `<Link>`). Env-var deliberately so the Phase 7 swap to the branded subdomain
is a one-line Vercel change, no code round-trip.

**Why default URL now, branded subdomain at cutover:** `account.getlitsaber.com`
requires `getlitsaber.com` to be a Shopify-connected domain, but it isn't yet (still
WordPress; Shopify primary is `innovapeconcepts.myshopify.com`, alias
`ajur1e-s1.myshopify.com` — the latter incidentally confirms the Judge.me shop-domain
value was legit, not stale). Forcing the subdomain now means attaching the domain to
Shopify early, cutting against the deliberate 1–2 week parallel-running rollback
window. So accounts go live on the default URL today; the branded subdomain is a
Phase 7 cutover item (logged in the checklist), swapped via the env var when the
domain moves.

---

#### 5.5 device_type detection + cart-attribute pipe + ActivationTracker fixes (2026-06-22) ✅

**Root cause diagnosed:** PostHog's `$device_type` property is computed asynchronously after events fire, so a cart event trying to read it gets undefined. The cart-attribute pipe was silently failing, and the webhook fallback resolved to "unknown."

**Three fixes shipped:**

**5.5a — device_type detection (lib/device.ts, new file)**
- Replaced async PostHog dependency with synchronous `detectDeviceType()` using `navigator.userAgent`
- Detects "Mobile" | "Tablet" | "Desktop" at cart creation time
- Always unconditionally written to cart as third attribute (alongside `posthog_distinct_id` and `discount_code`)
- Covers add-to-cart on first visit; returning visitors with persisted cartId get null (designed limitation)

**5.5b — Supabase orders schema migration**
- `ALTER TABLE orders ADD COLUMN device_type TEXT;` (manually run in Supabase SQL Editor)
- Column was missing, causing silent upsert failures while webhook still returned 200 to Shopify
- Existing orders stay null; new orders populate correctly

**5.5c — ActivationTracker fixes (components/activate/ActivationTracker.tsx)**
- **Bug 1 (firing on multiple page visits):** `useRef` guard resets on every component remount during navigation. Fixed: localStorage guard persists across navigation. Fires exactly once per device, never again.
- **Bug 2 (10–20 min delay / not firing):** `trackWhenReady()` relied on `posthog.onFeatureFlags()` callback that was hanging. Fixed: simple `setTimeout(500)` + direct `track()` call, scope to localStorage-guarded condition. [2026-06-25: this "hanging onFeatureFlags" is the same init-race later root-caused in 5.7. The setTimeout(500) here was a local workaround for one event. With init-before-mount now shipped at the provider layer, this could in principle be simplified back to `trackWhenReady`, but `device_activated` is the North Star, so leave it untouched unless there is a concrete reason. Logged as a low-priority consideration.]
- **Build errors resolved:** removed `(window as any)` type assertions, removed unnecessary posthog loaded check.
- **Result:** event fires ~500ms after `/activate` load on first visit with `is_first_activation: true`, never fires again. Console logs cleaned for production.

**End-to-end verified:** device_type now captures correctly on new purchases (Desktop/Mobile, not null/unknown), orders sync to Supabase with the field populated, and device_activated fires and reaches PostHog.

**Cart-attribute pipe now carries THREE values:**

| Attribute | Source | Destination |
|---|---|---|
| `posthog_distinct_id` | `posthog.get_distinct_id()` (device UUID) | PostHog + Supabase |
| `discount_code` | `sessionStorage.litsaber_discount` | Supabase |
| `device_type` | `detectDeviceType()` (userAgent sync) | PostHog + Supabase |

**Files changed:**
- `lib/device.ts` — new file, `detectDeviceType()` → `"Mobile" | "Tablet" | "Desktop"` via userAgent
- `lib/cart/store.ts` — removed `posthog.get_property("$device_type")`, replaced with `detectDeviceType()`, unconditional push
- `app/api/webhooks/orders/route.ts` — reads `device_type` from `note_attributes`, adds to PostHog purchase event + Supabase insert
- `lib/supabase/client.ts` — `device_type: string | null` added to `OrderRow`/`OrderInsert`
- `components/activate/ActivationTracker.tsx` — refactored to localStorage guard + setTimeout + direct track

**Story beats captured**

| ID | Beat | Tag |
|---|------|-----|
| P5-1 | "PostHog's $device_type is computed after an event fires, so a cart read at creation time gets undefined. The whole cart-attribute pipe was silently failing — the webhook returned 200 to Shopify anyway, but the attribute never wrote. I replaced the async dependency with a synchronous userAgent read at the exact moment the cart exists. Same cart, same three attributes now; Shopify is the source of truth for money, userAgent is the source for device. The pattern: when an integration point doesn't fire, read the artifact (the webhook response, the cart row) to see what actually landed, not what the code intended." | `integration-depth`, `analytics-rigor` |
| P5-2 | "The ActivationTracker fired on every page visit and hung for 10 to 20 minutes because useRef resets on component remount — navigation remounts the component and triggers another fire, and trackWhenReady() waits on an async callback that sometimes never resolves. Switched to localStorage (persists across navigation) and a timeout (always fires, doesn't wait). The fix had a name — localStorage guard + setTimeout — that made it obvious once I stopped reasoning about the code and started reasoning about the test behavior: 'fires on every visit' + 'resets on navigation' = useRef is the wrong guard. The North Star event is too important to ship guessing." | `analytics-rigor`, `integration-depth` |

---

#### 5.6 — Channel attribution reworked: synchronous derivation through the cart-attribute pipe (2026-06-21) ✅

**Supersedes the 5.1 person-based channel approach for the purchase event.** 5.1 assumed channel should be read off the PERSON (`$virt_initial_channel_type`) and that identify-on-email would resolve it. Live inspection disproved the premise: on a direct typed-URL test, the pageview event stored `Referrer URL = $direct` and carried NO readable `$channel_type` property at all, and `window.posthog.get_property('$channel_type')` returns nothing client-side. Confirmed against the PostHog docs: channel type is COMPUTED AT QUERY TIME from referrer + UTM inputs, never persisted on the event, never exposed for a client read. So neither the event nor a cart-time client read can pull `$channel_type` directly. The whole `posthog.get_property('$channel_type')` path was dead and always fell back to "unknown."

**Decision (locked): derive channel ourselves, synchronously, and pass it through the cart like device_type.** Same architecture as 5.5: read the raw inputs that ARE available synchronously at cart-create (`document.referrer` + the URL's UTM params), classify them into a channel with our own logic mirroring PostHog's default rules, write the result plus the raw inputs as Shopify cart attributes, read them back in the webhook, and attach them directly as properties on the purchase event. Channel now rides on the EVENT, not the person, so it is immune to the identified_only / identity-gap problem that 5.1 was fighting. "Direct" is definitionally "no referrer and no UTM," which is always derivable with certainty, so the value is never "unknown" for a real visit.

**Why our own derivation and not PostHog's `$channel_type`:** PostHog's classification is only available in queries, after the fact, and only where the event carried browser context. The purchase event is born server-side in the webhook (`$is_server: true`) with no referrer, no URL, no session. The only way to get a true channel onto it is to capture the inputs in the browser at cart-create and carry them forward. The UTM fields ride along verbatim, so sub-source granularity (which social platform, which ambassador, which dropship partner) lives in `utm_source`, NOT in the coarse `channel_type`.

**The two-source split (decision):**
- **Sessions by channel (`XQQXrJ0N`, web board):** stays on PostHog's computed session-level `$channel_type`. Browser pageview events carry `$referrer` / `$referring_domain`, so PostHog computes channel correctly at query time. No change needed; this tile was always fine.
- **Acquisition Channel / purchases (`lo1DdHbT`, conversion board):** repoint to break down by the NEW `channel_type` EVENT property the webhook now attaches, NOT `$initial_channel_type`. This is our derived value, populated on every stitched purchase regardless of identify state.

**Files:**
- NEW `lib/analytics/channel.ts` — `getChannelAttribution()` returns `{ channel_type, utm_source, utm_medium, utm_campaign, referrer }`. Reads UTMs from `URLSearchParams(window.location.search)` and `document.referrer`, then `deriveChannel(referrer, utmSource, utmMedium)` classifies: paid medium → "Paid"; known social/search `utm_source` → "Organic Social"/"Organic Search"; any other tagged source → "Campaign"; empty referrer → "Direct"; else referrer-hostname match → Organic Search / Organic Social / "Referral". No PostHog dependency, no "unknown" default. (Initial Bolt version still read `$channel_type` from posthog-js; that read was removed in this rework.)
- `lib/cart/store.ts` — `addItem` cartCreate path pushes the five new attributes (`channel_type`, `utm_source`, `utm_medium`, `utm_campaign`, `referrer`) into the SAME attributes array as `device_type` and `posthog_distinct_id`. Attributes written at cart creation only (first `addItem`); `cartLinesAdd` does not re-send them, same constraint as device.
- `app/api/webhooks/orders/route.ts` — reads the five keys off `note_attributes` (mirroring the `device_type` read) and adds them to the `posthog.capture` purchase event `properties`. Supabase `insertOrder` intentionally NOT extended (channel not persisted to the orders table; PostHog event is the only consumer for now).

**Cart-attribute table (extends the 5.5 device row):**

| Attribute | Source | Lands on |
|---|---|---|
| `device_type` | `detectDeviceType()` (userAgent sync) | PostHog + Supabase |
| `channel_type` | `deriveChannel()` (referrer + UTM sync) | PostHog event only |
| `utm_source` / `utm_medium` / `utm_campaign` | URL query, sync | PostHog event only |
| `referrer` | `document.referrer`, sync | PostHog event only |

**Stale-cart washout (banked, same class as device).** Attributes write at cart CREATION and the cart persists in localStorage. Any cart created before this shipped has no `channel_type`, so the webhook fallback writes "unknown" on those orders. Early post-launch weeks therefore carry an Unknown channel bucket from pre-existing carts; it self-heals as carts cycle. The agent must treat early channel-on-purchase Unknown as expected washout, NOT a finding, exactly as it already does for device revenue. Clear localStorage (`litsaber-cart`) or use incognito when testing, or you re-place orders against the old attribute-less cart and keep seeing "unknown" with a mismatched distinct_id.

**Verification gotchas surfaced (banked):**
- A purchase event reading `channel_type: "unknown"` with a distinct_id that does NOT match the cartCreate payload = stale cart, not a webhook bug. Match the distinct_ids first before suspecting the code.
- `window.posthog` is undefined in the console because the module is not aliased to `window`; this does NOT mean PostHog failed to load. Confirm load via the Network tab (`/e/` requests to `us.i.posthog.com`), not the global.
- "Desktop shows Mobile" during testing was DevTools device emulation (UA reported `Pixel 9`); `detectDeviceType()` was correct. Not a bug. (Separately noted: the Tablet branch in `lib/device.ts` is effectively dead code — Android tablets are caught by the Mobile rule first and modern iPads report a desktop UA — left unfixed, low priority.)

**Story beats captured (5.6)**

| ID | Beat | Tag |
|---|------|-----|
| P5-3 | "Spent the back half of a session trying to read PostHog's channel type onto the purchase event, off the person, off the cart, before the docs settled it: $channel_type is computed at query time and never stored, so there was nothing to read. The fix wasn't a better read, it was to stop reading PostHog and start deriving the channel myself from the raw referrer and UTM inputs at the one moment they exist client-side, then carry it through the cart exactly like device. The lesson: when a platform property won't materialize where you need it, check whether it's stored at all before building three mechanisms to fetch a thing that was always computed on demand. The coarse channel rides as our own event property; the UTM source carries the granularity the channel never could." | `integration-depth`, `analytics-rigor` |
| P5-4 | "Three 'bugs' in a row were all environment, not code: a purchase reading the wrong channel was a stale localStorage cart (mismatched distinct_id was the tell), a console error was PostHog not being aliased to window (it was loading fine, visible in the Network tab), and desktop reading as Mobile was DevTools emulating a Pixel 9. Reading the artifact, the actual distinct_id, the actual network calls, the actual userAgent, beat reasoning about the code every time." | `analytics-rigor`, `pm-discipline` |

---

#### 5.7 — Init-before-mount: root cause and durable fix for the near-mount race (2026-06-25) ✅
 
Pre-launch promo testing reopened the near-mount event problem from 5.2. Despite the
onFeatureFlags patch, promo_code_captured and product_viewed were still missing on
real visits. Reading the exact event timestamps on the LIVE project (480206) settled
it: on a TEST10 landing, $pageview fired at 11:08:58 and product_viewed +
promo_code_captured did not fire until 11:13:58, exactly 5 minutes later. A separate
15-second visit recorded zero of those events. This was delayed FIRING (capture
timestamps), not the live-feed display lag seen in earlier sessions.
 
**Root cause.** posthog.onFeatureFlags() only invokes its callback if posthog.init()
has already been called. PostHogProvider calls init() in its own useEffect, and the
child components (the discount hook, the PDP tracker) mount in the same render pass,
so their onFeatureFlags callbacks register BEFORE init() runs and miss the initial
fire. They only resolve when flags later reload (about 5 minutes), so any session
shorter than that loses the event entirely. Events that fire after init
(promo_popup_shown at about 12s) were always fine, because by then __loaded is true
and trackWhenReady takes its immediate path. This is the same "hanging onFeatureFlags"
the 5.5c ActivationTracker fix worked around locally with setTimeout(500); here it is
root-caused rather than patched per-event.
 
**The fix (three changes, two files).**
1. providers.tsx: run posthog.init() before children mount, via useLayoutEffect.
   Chosen over module-scope init for minimal blast radius: useLayoutEffect keeps init
   client-only (no SSR or build-time execution, so no need to wrap a module-scope
   init() in a typeof window guard) and still runs before child effects. This makes
   __loaded true at mount, so near-mount events take trackWhenReady's immediate path
   instead of the onFeatureFlags fallback.
2. useDiscount.ts: route promo_code_captured through trackWhenReady (it had been
   rolling its own onFeatureFlags call); drop the now-unused posthog import (the
   unused import had previously broken the build under no-unused-vars).
3. trackWhenReady stays the rule. It just now resolves immediately because init has
   already run by the time near-mount effects fire.
 
**Verified.** After the fix, on staging the PDP product_viewed and promo_code_captured
fire within about 1ms of the pageview, not 5 minutes later. The init race is closed.
 
Two follow-on fixes fell out of the same testing.
 
**Duplicate product_viewed on the PDP (RESOLVED).** Two components were emitting
product_viewed: ProductDisplay.tsx (surface from a prop: "pdp" on the PDP,
"homepage_buy" on the homepage) and PdpViewTracker.tsx (hardcoded surface "pdp").
Both mount on the PDP, so every PDP load fired product_viewed twice. Confirmed in
PostHog: two distinct event uuids, identical surface, window_id, and session_id,
about 1ms apart, while homepage_buy fired once. Both components were individually
correct (ref guard, empty deps). The bug was two correct emitters on one page, not a
bad dependency array or a re-render. Fix: deleted PdpViewTracker.tsx and removed its
import and usage from app/shop/litsaber-og/page.tsx. ProductDisplay is the single
source of truth and distinguishes surface by prop. Grep confirmed PdpViewTracker had
no other consumers before deletion.
 
**product_viewed false positive on the homepage (RESOLVED, closes the 5.2 fidelity
gap).** With the init race fixed, product_viewed fired correctly at mount, which
exposed that mount is the wrong trigger on the homepage: the buy section sits below
the fold, so a bare page load recorded a "view" that never happened. Switched
ProductDisplay.tsx from a mount useEffect to an IntersectionObserver that fires once
on first viewport entry: threshold 0 and rootMargin "0px 0px -15% 0px". Threshold 0
because the product block can be taller than the viewport, where a high threshold can
never be satisfied and the event would silently never fire; the bottom inset makes it
fire when the section is genuinely on screen, not from a 1px clip. Keeps the existing
ref guard, disconnects on fire and on cleanup, and falls back to a mount fire where
IntersectionObserver is unavailable. On the PDP the block is at the top, so it still
fires effectively on load (funnel step 3 timing unchanged); on the homepage it fires
only once the buy section is scrolled into view.
 
**Expected metric effect.** homepage_buy product_viewed counts will step DOWN after
this ships, on purpose, because the mount-fired false positives are gone. This is the
measurement getting honest, not a regression. Flag it so the next weekly report does
not read as a cliff. Open decision for later: whether homepage_buy product_viewed
should sit in the same funnel as the PDP view at all, now that it means "actually saw
the section" rather than "loaded the homepage."
 
**Method note (re-learned, cost real cycles).** Confirm the ACTIVE PostHog project
before reading "live" data. Most of the early debugging queried the test project
(445005) while the site under test reports to the live project (480206). A
switch-project call that hit a permission error silently fell back to test, and empty
results read as "the event never fired" when they only meant "wrong project." Treat
empty live results as a possible project reversion: re-assert the project and confirm
the returned name reads "Litsaber - Live" before trusting a query.
 
**Status at time of writing.** init-before-mount is shipped and verified (immediate
fire on staging). The PdpViewTracker deletion and the IntersectionObserver swap are
implemented; final confirmation is one clean incognito pass: homepage load with no
scroll equals no product_viewed, scroll the buy section equals exactly one (surface
homepage_buy), PDP load equals exactly one (surface pdp).
 
**Component inventory change.** components/product/PdpViewTracker.tsx is deleted.
product_viewed is now emitted from exactly one place, ProductDisplay.tsx, on viewport
entry, with surface set by prop.
 
**Story beats captured**
 
| ID | Beat | Tag |
|---|------|-----|
| P5-5 | "The promo and product-view events 'fired, just five minutes late.' Reading the exact capture timestamps on the live project showed a page load at 11:08:58 and the two events at 11:13:58, exactly five minutes later, and a fifteen-second visit that recorded neither. The cause: a posthog.onFeatureFlags callback registered before posthog.init() runs never fires, so it only resolves on a much later flag reload. The earlier onFeatureFlags 'fix' was a patch over the race, not a fix for it. The durable fix was to initialize PostHog before any child component mounts, so the ready path is taken at mount instead of the flaky fallback. A five-minute delay on a funnel step is not a slow event, it is a broken one, because almost no real visitor stays that long." | `analytics-rigor`, `integration-depth` |
| P5-6 | "A doubled product_viewed on the PDP looked like a bad dependency array or a re-render, but both components that fired it were individually correct. There were simply two of them: a generic product display that stamps the surface from a prop, and a dedicated PDP tracker that hardcodes the same surface, both mounting on the same page. The data proved it: two distinct event ids, identical surface and session, a millisecond apart, while the homepage fired once. The fix was deletion, not another guard. Two correct emitters on one page is still a bug, and the answer is one source of truth, not two guards fighting." | `analytics-rigor`, `integration-depth` |
| P5-7 | "Fixing the init race made product_viewed fire on time at mount, which immediately exposed a worse problem: on the homepage the buy section is below the fold, so 'mounted' was never 'seen.' Moved the event to an IntersectionObserver that fires on first viewport entry, with a zero threshold because the block is taller than the screen and a high threshold would never trip. The count will drop when this ships, and that drop is the measurement getting honest. The event finally means what its name says." | `analytics-rigor`, `pm-discipline` |
| P5-8 | "Half a debugging stretch went to querying the wrong analytics project: the test project while the live site reported to the live one. A failed project switch had silently fallen back to test, so empty results read as 'the event never fires' when they only meant 'wrong project.' The guardrail is cheap and easy to relearn the hard way: confirm the active project before trusting a single live query, and treat empty live results as a reversion signal, not a verdict." | `analytics-rigor` |

---

### Phase 5 — COMPLETE ✅

Phase 5 instrumentation is now complete end to end:
- PostHog identity: identify-on-email + server-side webhook identify ✅
- Promo funnel: popup shown / submitted / dismissed / code captured ✅
- Device detection: type at cart creation, persisted through purchase ✅
- North Star: device_activated fires once per device on first activation ✅
- Funnel complete: age_gate_confirmed → product_viewed → add_to_cart → checkout_started → device_activated
- Near-mount event race root-caused and closed at the provider layer (init-before-mount); product_viewed moved to viewport entry and the PDP duplicate emitter removed (2026-06-25, see 5.7). Init fix verified; dedup and viewport swap shipped, pending one final incognito confirmation. ✅
- Daily flagged sessions pipeline: flags and summarizes friction signals ✅
- Weekly agent: reads both streams (deterministic funnel tiles + qualitative session evidence) ✅

All events firing, all data flowing, all sources of truth locked. Ready for Phase 7 cutover.

---

### Phase 6 — Production Agent (building, 2026-06-14 to 2026-06-21)

**Goal:** A weekly n8n cron that reads PostHog, judges the business against stored targets using the Improvement Kata frame, writes a narrative report plus structured fields, stores both deterministically, and delivers. The agent *proposes* experiments, never *runs* them, and never writes its own numbers into storage.

**Governing principle (locked):** deterministic spine, agent as a single reasoning island. Anything that must happen every run, in order, idempotently, is a node. The agent only does the open-ended part: read numbers plus prior context, produce prose and proposals. Numbers in storage are always the parsed truth, never retyped by the model.

#### Phase 6.1 — Data layer (PostHog) ✅

**Stale-knowledge corrections banked (Shopify, verified against current docs):**
- Shopify custom-app flow changed 2026-01-01. The old admin "Develop apps > reveal `shpat_` token" path is LEGACY. Current path: Dev Dashboard > Create app > create a version > set scopes, Release, Install.
- New apps do NOT expose a copyable `shpat_` token. Internal automation uses the **client credentials grant**: POST `/admin/oauth/access_token` with `grant_type=client_credentials` + client_id + client_secret, returns a 24h access token. Fine for a weekly cron (mint fresh each run).

**Shopify abandoned-checkout pull: DEAD on Basic plan (decision).** `abandonedCheckouts` requires Protected Customer Data (Level 2 PII) access, gated behind Grow plan or higher. Both Shopify n8n nodes DISABLED (kept, not deleted). Agent runs on PostHog alone. Only loss is dollar-value-at-risk + abandoned-cart contents; the I5 checkout-abandonment tile still gives the rate and count.

**PostHog read mechanism (decision).** Agent reads SAVED dashboard tiles via the dashboard endpoint, NOT the `/query` endpoint: `GET https://us.posthog.com/api/projects/445005/dashboards/{id}/?refresh=true`, Bearer personal key. `/query` returns `403 personal API key access` even with `query:read` scope. Two dashboards read in parallel: Conversion `1710621`, Web Analytics `1718411`.

**`/query` wall → MCP pivot (decision).** The agent's ad-hoc drill-down uses the PostHog MCP server as a tool. Deterministic spine via dashboard endpoint; agentic investigation via MCP.

**Parser (Code node, verified against real payloads).** One `parseDashboard(json, keyMap)` reads both HTTP nodes by reference and emits `{ posthog_insights, web_analytics }`. Branches on `insight.query.source.kind`: `TrendsQuery` → `parseTrends`; `FunnelsQuery` → `parseFunnel`; `HogQLQuery` → `parseSql(result, insight.columns)` (dashboard endpoint shape is `result` = array of row-arrays, `columns` = sibling array of names — NOT nested `result.results`/`result.columns`). KEY_BY_SHORT_ID maps short_ids → stable semantic keys so week-over-week survives insight renames.

**Web vitals fix (banked).** The four vitals tiles were misconfigured as daily-average line graphs (read ~7x inflated). Rebuilt all four as single-value **p75** Number tiles. Now correct: p75 LCP ~1036ms, FCP ~746ms, INP ~40ms, CLS ~0.00004. short_ids preserved by editing in place.

**Two-dashboard split (decision).** Conversion board stayed the 7-section conversion spine. New Web Analytics board (`1718411`) holds Overview / Pages / Audience / Performance. The two channel tiles split by denominator: `XQQXrJ0N` "Sessions by channel" (traffic → web) vs `lo1DdHbT` "Acquisition Channel" = purchases by channel (outcome → conversion).

**Bounce + duration (SQL tiles, decisions).** Bounce rate reads `$is_bounce` from the sessions table (canonical, the same field the native tile uses). Avg session duration SQL returns only a display string ("32m 47s"), so the agent quotes it and does no math on it.

**Template tiles swept (decision).** Kept Sessions/Pages Per User on the board but marked DORMANT in the parser map (sample + test-distorted) so the agent ignores them during calibration.

#### Phase 6.2 — Storage layer (Supabase) ✅

**Sheets vs Supabase (decision): Supabase.** A structured, machine-read weekly archive wants a queryable, schema-enforced store. The service-role key bypasses RLS, so for this private server-only table RLS can stay enabled with no policies.

**Memory architecture (decision): two layers, one database, deterministic now.**
- Deterministic week-over-week: a Supabase row per week, exact `SELECT ... ORDER BY report_week DESC LIMIT 1`.
- Associative recall (pattern-matching over past narratives/hypotheses) is DEFERRED until ~8 to 12 real weekly reports exist. When built, it is pgvector IN THE SAME SUPABASE, embedding the narrative + hypotheses, never the metric rows.

**Report storage shape (decision): one combined JSON object per week.** `report_json` holds the whole parsed `{ posthog_insights, web_analytics }`. The narrative lives in `report_markdown`; the agent's full structured output lives in `report_data`. A PDF mirror of the markdown is rendered and stored.

**Table (created):**
```sql
create table litsaber_weekly_reports (
  report_week     text primary key,        -- "2026-W25", zero-padded so text-sort = chrono-sort
  report_json     jsonb not null,          -- deterministic parsed metrics, exact recall
  report_markdown text not null,           -- agent narrative
  report_data     jsonb,                   -- agent full structured output (grading + future embeds)
  created_at      timestamptz default now()
);
```

#### Phase 6.3 — Orchestration spine ✅

**Topology correction (decision).** The Supabase read was moved from an agent TOOL to a deterministic upstream node. Storage is a node AFTER the agent, never a tool. The agent's only tools are PostHog MCP and Supabase MCP, both read-only.

**Linear chain (not branch-and-merge):**
```
Schedule Trigger (weekly Mon 8am)
  ├─ Get Conversion Insights ─┐
  └─ Get Web Analytics ───────┤
        Parse Insights  (one node, reads both HTTP nodes by reference)
        Date Context    (Code: report_week, week window, ISO week math)
        Read Targets     (Supabase Get Many, active=true, limit 1, Always Output Data)
        Read Last Week   (Supabase Get Many, report_week < this week, Always Output Data)
        Assemble Context (Code: merges parsed + date + targets + last week + scorecard)
        AI Agent         (Anthropic claude-sonnet-4-6; tools: PostHog MCP + Supabase MCP read-only)
        Write This Week  (Supabase upsert report_week/report_json/report_markdown/report_data)
        Render PDF (PDFBolt) + mirror to Google Drive
        Deliver (Gmail)
```
Date Context must precede Read Last Week and Read Targets. "Always Output Data" on the Supabase reads keeps the chain alive when a query returns zero rows.

**Date Context (Code node, ISO 8601 week math).** Computes `report_week` ("2026-W25"), `week_start`/`week_end`, zero-padded week number. ISO week math is in code, not an n8n expression.

**Recurred 2026-06-27 on Read Targets, as a datetime leak (PGRST100).** A "now"-style timestamp resolved into the `order=` param; PostgREST returned "failed to parse order (2026-06-26T17:24:45.844-07:00)", choking on the first `:` (the time separator at column 14). Root cause is the same: the Order By field was in expression mode, which lets a VALUE substitute where a column name belongs. Deeper rule: Order By must be a static column identifier or empty, never an expression. Fix on Read Last Week is the literal `report_week.desc`; fix on Read Targets is to CLEAR Order By entirely, since it returns the single `active = true` row and has nothing to sort.

#### Phase 6.4 — Kata / targets frame (decision)

**The reporting frame is the Improvement Kata:** business outcome → strategic initiative → target condition → current condition → weekly learning goal → prediction → grade-last-week's-prediction. Stored deterministically and read in.

**Targets are set from the current condition, NOT from thin air (load-bearing decision).** Pre-launch at zero real sales, hardcoding "20 orders/week" poisons every grade. Two-phase plan:
- **Phase one (first 2 to 4 weeks of real traffic):** NO numeric targets. The agent runs in "establish current condition" mode. Scorecard status is "calibration".
- **Phase two (week 3 to 4 of real traffic, Matt in the loop):** set targets as a defined improvement over the MEASURED baseline. Industry DTC ranges are sanity rails, not adopted blindly.

**`watch` band defined.** Three-band status: on_track / watch (amber, drifting) / off_track.

**Orders source reconciled (decision).** Three sources disagree: primary funnel terminal, promo pipeline, revenue. Revenue is the commerce source of truth: $0 revenue → 0 real orders. Assemble forces `orders_per_week` to 0 when revenue is 0; the agent flags the discrepancy in prose. (A dedicated standalone `count(purchase)` "Orders" tile is the clean long-term source; not yet built.)

**Report structure (decision): strictly top-down, executive → granular.**
1. Executive Snapshot · 2. Strategic Frame (kata) · 3. Scorecard · 4. Traffic & Audience · 5. Conversion Funnel · 6. Buying Behavior · 7. Session Signals · 8. Promo & Capture · 9. Revenue & North Star · 10. Performance · 11. Proposed Experiments · 12. Data Caveats

**Agent node config (decision, updated 2026-06-21).** Anthropic `claude-sonnet-4-6`, temp 0.4, **max tokens 8000** (raised from 4000 after truncated agent JSON cut off mid-output). Memory: empty. Tools: PostHog MCP + Supabase MCP, both read-only. **Structured Output Parser REMOVED** — the agent emits raw JSON under `.output` and a downstream node parses it with a salvage-catch (slice first `{` to last `}` on a failed parse, fall back to a numbers-only render if even that fails). Sonnet 4.6 reaffirmed over Opus/Haiku as the effectiveness-per-dollar fit for structured analytical writing against a fixed schema. House style enforced in prompt: no em-dashes, ranges as "X to Y", $59.99 never $60, never "light show", lifestyle-accessory framing.

**Output schema (decision, updated 2026-06-21):** `executive_summary`, `verdict` (enum), `key_findings[]`, `scorecard_assessment[]` (status + note, NO retyped numbers), `weekly_learning_goal`, `expectation`, `prediction_grade` (nullable), `proposed_experiments[]`, `data_caveats[]`, and `email_body`. (`report_markdown` is NO LONGER emitted by the agent — the markdown is built deterministically downstream by the Render Report node from the agent's structured fields plus the precomputed numbers; the agent supplies judgment, not layout.)

**Cover email (`email_body`, NEW 2026-06-21).** The agent writes a 3-to-5-sentence cover note, the "here's the week, look at X" message a teammate would send the founders with the attached PDF. Leads with the single most important takeaway, flags one or two things worth attention, points to the PDF for detail; no number dumps, no status-verdict restatement. The greeting ("Hi team,") and sign-off are hardcoded in the MD-to-HTML node, not the agent, so they stay consistent. The Gmail node sends `email_body` as the message body (HTML variant) with the PDF attached. The executive_summary prompt was also tightened to NOT open by restating the status verdict, killing a duplicate-status render bug (also stripped defensively in Render Report).

**Calibration reality (in the agent prompt).** All current numbers are test traffic under a ~7-visitor / ~24-session weekly ceiling until ~2 weeks past Phase 7 cutover. Known artifacts the agent must name: checkout abandonment 100%, cart abandonment 0%, 30-min+ session duration, funnel dropping to 0 after product_viewed, channel all-Unknown, geography 1 to 2 countries.

#### Phase 6.5 — Weekly agent live end to end + Flagged Sessions subsystem + schedule / week-boundary (2026-06-21) ✅

The weekly spine runs through delivery (agent node, Write This Week, PDF render via PDFBolt, founder email all built and firing), and a daily flagged-sessions subsystem feeds qualitative session-replay evidence into the weekly agent.

**Weekly workflow is live end to end.** AI Agent (Anthropic, house-style prompt, structured output) produces narrative plus structured fields, Write This Week upserts the row, the markdown renders to a Chrome PDF via PDFBolt, and the PDF is emailed to the founders. First full runs verified, producing the W25 report off live calibration traffic.

##### Phase 6.5a - Daily flagged-sessions pipeline (NEW subsystem) ✅

A second, separate n8n workflow runs daily and writes session-level friction/intent evidence into Supabase. Seven nodes:

1. **Schedule Trigger** (daily, 06:00 UTC).
2. **PostHog Flagging Query** (httpRequest POST `/query/`, Header Auth). HogQL flags one row per session in the trailing window on any of `$exception` / `$rageclick` / `$dead_click` / `checkout_started`, with a `converted` boolean from a LEFT JOIN of the server-side `purchase` event by `distinct_id` within a 2-hour window. Excludes `-git-` staging URLs. Production uses `INTERVAL 1 DAY`; test runs used `30 DAY` and must be reverted before cutover.
3. **Shape Rows** (Code) zips columns and results, coerces `converted` via `String()`, computes `week_of`.
4. **Upsert Flagged** (httpRequest POST PostgREST `?on_conflict=session_id`, `Prefer: resolution=merge-duplicates,return=minimal`).
5. **Summarize Sessions** (MCP Client node, PostHog MCP OAuth2, tool `session-recording-summarize`, ~600000ms timeout).
6. **Merge Summaries** (Code) reads `item.json.structuredContent`, skips keys starting with `_`, folds all MCP items into one dict keyed by `session_id`.
7. **Patch Summaries** (httpRequest PATCH `?session_id=eq.{{ $json.session_id }}`, `Prefer: return=minimal`).

**Supabase table (created):**
```sql
create table flagged_sessions (
  session_id    text primary key,
  distinct_id   text,
  start_url     text,
  start_time    timestamptz,
  duration_secs int,
  flag_reason   text,            -- comma-joined when a session trips more than one signal
  metric_value  numeric,
  summary       jsonb,           -- full session-recording-summarize payload
  summarized_at timestamptz,
  reviewed      boolean default false,
  notes         text,
  week_of       date,
  converted     boolean default false,  -- ground truth: server-side purchase joined by distinct_id + window
  created_at    timestamptz default now()
);
```

**Instrumentation state banked.** `purchase` is captured SERVER-SIDE, so every purchase carries `$session_id = null` and is unflaggable directly. The correct conversion signal to flag on is `checkout_started` (client-side, has session id and recording). posthog-js init updated: `capture_dead_clicks: true` added, `capture_exceptions` added (still 0 events, no real exceptions yet), `$rageclick` already live. The PostHog internal/test-account filter is NOT yet set (deferred to cutover).

**PATCH-not-POST bug (banked, bit twice).** Patch Summaries was first written as POST, which PostgREST treats as INSERT, failing the not-null constraint. Fixed to PATCH. The identical bug reappeared later on the weekly Mark Reviewed node.

##### Phase 6.5b - Wiring flagged sessions into the weekly report ✅

**Assemble Context compaction.** Reads the unreviewed flagged rows and emits, per session: `{ session_id, start_url, start_time, duration_secs, flag_reason, converted, disposition, outcome, segment_summaries }`. A `flagged_summary` rollup carries `{ count, converted, by_reason }`.

**`disposition` field (decision: binary).** Derived at compaction: `converted: true` → `"converted"`, `converted: false` → `"lost"`. The three-way split was dropped because the narrative cannot reliably distinguish "purchased this visit" from "purchased later." Surfacing disposition as a render-table column is a cutover task.

**Agent prompt.** A trimmed "Flagged sessions" reference block defines the fields and how to read `flag_reason`, instructs the agent to render the table and interpret the pattern. A converted-is-ground-truth note was added.

**Render Report.** New `## 08 - Session Signals` section beneath Buying Behavior (07), with downstream renumber: Promo & Capture 09, Revenue & North Star 10, Website Performance 11, Proposed Experiments 12, Data Caveats 13.

**Mark Reviewed (decision: scope to the week, not all unreviewed).** PATCH, filtered to the exact session_ids the report read (not `reviewed=eq.false`), so sessions the daily flagger writes between the weekly read and this node aren't buried before being reported.

##### Phase 6.5c - The converted-but-abandoned investigation (decision: converted is ground truth) ✅

In the first live run, four of five flagged sessions read `converted: true` while every one of their `outcome` narratives described abandonment. Pulled the full event timeline for one session via PostHog MCP: the `purchase` fired server-side about 34 seconds after `checkout_started`, INSIDE the recorded session window, but with `$session_id = null`, so it never appears in the recording. A second converted session showed the identical signature.

Mechanism, now banked: because all purchases are server-side with a null session id, the purchase is structurally invisible to the summarizer, so any converting visitor who keeps browsing after checkout is narrated as abandonment. `converted: true` plus an abandonment narrative is the GUARANTEED fingerprint of a completed purchase. Decisions: (1) prompt note telling the agent `converted` is ground truth and overrides the narrative; only `converted: false` are genuine drop-offs. (2) the binary `disposition` field. (3) Disposition column deferred to cutover.

##### Phase 6.5d - Schedule + week boundary (decisions)

**Weekly fires Monday 08:00 UTC.** The daily flagger runs 06:00 UTC; the two-hour gap clears the daily summarize window. The dependency is held by the schedule (n8n does not enforce it across two workflows).

**Week starts Monday (PostHog setting + Date Context).** PostHog project "Week starts on" set to Monday so weekly tile bucketing matches the report's window math.

**Date Context node rewritten.** The old logic computed a trailing seven days ending yesterday, which produced a correct Monday-to-Sunday week only because the job happened to fire on a Monday. Replaced to anchor to the most recently COMPLETED Monday-to-Sunday week, regardless of run day:

```javascript
const now = new Date();
const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
const dow = (today.getUTCDay() + 6) % 7;                 // Mon=0 .. Sun=6
const thisMonday = new Date(today);
thisMonday.setUTCDate(today.getUTCDate() - dow);         // 00:00 this Monday

const weekStart = new Date(thisMonday);
weekStart.setUTCDate(thisMonday.getUTCDate() - 7);       // prior Monday
weekStart.setUTCHours(0, 0, 0, 0);

const weekEnd = new Date(thisMonday);
weekEnd.setUTCDate(thisMonday.getUTCDate() - 1);         // prior Sunday
weekEnd.setUTCHours(23, 59, 59, 999);
```

Cadence: a Monday Jun 22 run reports Jun 15 to 21 (W25); a Monday Jun 29 run reports Jun 22 to 28 (W26). A manual Sunday run would resolve to the wrong week (no guard added, scheduled path only).

> **Status (2026-06-22):** Today is the first scheduled Monday. By the Date Context logic the run now produces the **W25 report (Jun 15–21)**. This is the first real scheduled run, not a pending item.

---

##### Phase 6.5e — PDF renderer rebuilt for Golden-Sample fidelity (2026-06-21) ✅

**The Google Docs export path was abandoned.** The report PDF had been HTML → Google Doc → PDF export. The Docs importer strips CSS (header fills wash to near-white, borders reinterpret as full-width page rules, fonts flatten), so the output could never match the Golden Sample. Replaced the three Google Docs nodes (Create Doc, Update content, Drive Download) with a single PDFBolt HTTP step. PDFBolt is Chrome-powered and hosted, which fits the cloud-hosted n8n instance (no VPS/tunnel as a self-hosted Gotenberg would need) and honors all CSS. Free tier (100 docs/month, 2MB cap) covers the weekly-report volume with room to spare. Chain is now Render Report → MD to HTML → PDFBolt → Gmail; the editable Google Doc is optional and out of the PDF critical path.

**Render split (decision).** Render Report builds markdown for everything EXCEPT the funnel tables, which markdown cannot express (colspan, two-row headers). For the nine funnels it emits a `{{FUNNEL:key}}` token and attaches a structured `funnels` object to its output. MD to HTML swaps each token for a real colspan two-row-header HTML table (step-group names across the top, ENTERED / DROPPED OFF / CONVERTED beneath, one row per breakdown — the Golden's signature layout). A `pretty()` label map converts raw event names (`cart_add_to_cart` → "Add to Cart") so the tables read in plain language.

**CSS lessons banked (Chrome / PDFBolt print rendering):**
- **`print-color-adjust: exact` (+ `-webkit-` prefix) plus `!important` on every background is mandatory** — Chrome's print path strips background colors otherwise, which is why early cyan header fills silently vanished.
- **An explicit `border: 1px solid #000` on the base `table` rule** fixes a faint/thin right-edge border caused by `border-collapse` rounding at `width:100%`; the collapsed model under-renders the outer right edge without it.
- **Two-column tables get class `kv` (fixed 70/30 layout), wider tables get `grid` (auto layout).** MD to HTML picks the class by header column count (`header.length === 2 ? 'kv' : 'grid'`). This makes all the 2-col key/value tables align identically down the page without crushing the 3-col (Exec Snapshot, Revenue) and 5-col (Traffic) tables.
- Arial throughout; sizes locked: body 11pt, h2 18pt underline, h3 14pt underline, h4 12pt, table headers/funnel step row 10pt, funnel sub-header 8pt, table body 10pt. Headings underlined, NOT cyan border-bottom (the border read as a floating rule). Conversion % in dark cyan `#0891b2` (bright `#00E5FF` is unreadable on white).

**Dashboard + insight documentation (2026-06-25, housekeeping).** Wrote descriptions for every insight on both boards (Conversion `1710621`, Web Analytics `1718411`) and dashboard-level descriptions for both, so the agent and any human reader have per-tile context. Also reviewed five SEO/organic-search insights (Top Website Pages Overall/via-Google, Website Unique Users Breakdown, Organic SEO Unique Users Total/Breakdown): the first three duplicate existing tiles and were excluded; the two Organic SEO tiles are the only genuinely new metrics and belong on a future acquisition view, not these two boards. Separately fixed the Bounce Rate SQL insight to use `{filters}` in its WHERE clause so the dashboard date control reaches it (it had a hardcoded 7-day window that ignored the global filter).

#### Phase 6 — what's done vs pending

**Done:** PostHog data layer (both dashboards — Conversion `1710621`, Web Analytics `1718411`; parser verified across trends/funnel/sql; web-vitals p75 rebuild). Supabase tables `litsaber_weekly_reports`, `litsaber_targets`, `flagged_sessions` (service-key access). Full weekly spine live end to end: Parse → Date Context → Read Targets → Read Last Week → Assemble → AI Agent → Write This Week → PDF (PDFBolt) → founder email; first runs produced the W25 report off calibration traffic. Daily flagged-sessions pipeline live end to end (flag → shape → upsert → MCP summarize → merge → patch). Flagged sessions wired into the weekly report (Assemble compaction, agent prompt block, Session Signals §08 render, scoped Mark Reviewed). Schedule + Monday week-boundary locked.

**Pending:**
- **Error-notification workflow (top pre-launch priority).** Build an Error Trigger to Gmail handler (one shared handler) and set it as the Error Workflow on both the weekly and daily crons. The weekly cron currently fails silently. (MCP access on the Live workflow is now enabled.)
- Surface the `disposition` field as a render-table column (cutover).
- Set the PostHog internal/test-account filter (Matt's distinct_id + matthewtyler1986@gmail.com) (cutover).
- Reconcile the orders discrepancy the agent flagged (`weekly_orders` tile vs `primary_funnel` terminal); build a dedicated `count(purchase)` Orders tile as the clean long-term source.
- Revert the daily flagging query from the `30 DAY` test interval to `INTERVAL 1 DAY` (cutover).
- Confirm `$exception` events appear once real errors occur (capture enabled; 0 events expected pre-traffic).
- Phase-two numeric targets: launch baseline row is set (`litsaber_targets` id 2, active). Remaining is the week 3 to 4 swap to a measured-baseline target version (manual, one transaction: deactivate old, insert new active). Add the `litsaber_targets_one_active` partial unique index first.
- AI-step evaluations on the report agent (post-launch, soft-launch window): seed a Data Table from execution history, score narrative quality and house-style adherence, not numbers (the parser owns those). Not a launch blocker.
- Deferred pgvector associative-recall layer (post-launch, after ~8 to 12 real weeks).
- Rotate the pasted `phx_` (PostHog personal) and `shpss_` (Shopify client secret) keys; both pasted in plaintext during the build session.

**Story beats captured (Phase 6)**

| ID | Beat | Tag |
|---|------|-----|
| P6-1 | "Built the weekly analyst as a deterministic spine with the model as one reasoning island, not an agent that orchestrates everything. Fetch, read last week, write this week, render, deliver are all nodes that run unconditionally and in order. The model only writes prose and proposes tests. The rule that fell out of it: the agent never decides whether to save and never types a number into storage. Numbers are the parser's truth; the model owns judgment. An agent that 'usually' generates the report is worse than a pipeline that always does." | `agent-loop`, `pm-discipline` |
| P6-2 | "Caught myself about to hardcode a 90-day target of 20 orders a week while sitting at zero real sales. A target with no basis poisons every grade after it. The fix was the kata discipline itself: you measure the current condition before you set the target condition. So the agent runs in establish-baseline mode with no numeric targets until real traffic gives it a floor to improve from, then targets get set as a defined delta over what was actually observed. Refusing to invent the number is the senior move, not a gap." | `pm-discipline`, `analytics-rigor` |
| P6-3 | "Three tiles disagreed on the single most important number — orders. The funnel said zero, the promo pipeline said one, revenue said zero dollars. Rather than let the agent silently pick, I made revenue the commerce source of truth (zero dollars means zero orders) and told it to flag the promo discrepancy as a tracking artifact in prose. When sources conflict, name the canonical one and surface the conflict — don't average it away or let the model choose per run." | `analytics-rigor`, `integration-depth` |
| P6-4 | "Verified the SQL-tile result shape against a real payload instead of trusting my own parser assumption. I'd written it to read nested result.results/result.columns; the dashboard endpoint actually returns result as row-arrays with columns as a sibling. One real paste corrected a guess that would have silently dropped both bounce and session-duration into an unparsed blob. The discipline that keeps paying off: pull the real artifact, don't reason about the shape from memory." | `integration-depth`, `analytics-rigor` |
| P6-5 | "A batch of flagged sessions read converted-true while their summaries all said 'abandoned.' The easy call was the agent's: probably test traffic. I pulled the actual event timeline for one instead and found the purchase fired server-side about 34 seconds after checkout, inside the session window but invisible to the recording because server-side events carry no session id. So in this data model every real conversion is narrated as abandonment, every time. The flag is ground truth; the narrative is a partial view of one browser visit. Pull the artifact before you trust the story written about it. It also killed my own first guess, that they came back later in another tab, which the in-window timing disproved." | `analytics-rigor`, `integration-depth` |
| P6-6 | "The same bug bit twice in two nodes: a Supabase write set to POST tries to INSERT, hits the not-null constraint on session_id, and dies. The fix both times was PATCH, an update in place. Then a quieter one on mark-reviewed: filtering on reviewed=false would mark every unreviewed row, including sessions the daily job writes after the weekly read but before the mark fires, burying them before they are ever reported. Scoped it to the exact ids the report read. An update is not an insert, and 'mark everything unreviewed' and 'mark what I just reported' are different sets the moment two workflows share a table." | `integration-depth`, `pm-discipline` |
| P6-7 | "Wired session-replay summaries into the weekly agent as qualitative evidence, walled off from the numbers on purpose. The funnel and trends tiles stay the canonical measurement; flagged sessions are texture the agent reads for the why, never a denominator it counts. Encoded the split in the prompt and in a binary disposition field, converted versus lost, so the agent separates recovered near-misses from genuine drop-offs instead of flattening them into one abandonment story. Evidence and measurement in separate lanes is the same trust rule as parser-owns-numbers, agent-owns-judgment." | `analytics-rigor`, `agent-loop` |
| P6-8 | "The report's week math took a trailing seven days ending yesterday, which gave a correct Monday-to-Sunday week only because the job happened to fire on a Monday. Anchored it to fixed weekdays so the boundary holds no matter the run day, and set PostHog's own week-start to Monday so the tiles and the report window slice the same seven days. A boundary that is right by coincidence of the fire day is a latent bug; pin it to the calendar, and make the two systems that cut the week agree." | `integration-depth`, `pm-discipline` |
| P6-9 | "Almost left every target null until a measured baseline, then caught that the rule was too blunt. Inventory targets and funnel-rate targets ground differently: the $143,250 and the 2,866-unit sell-through come top-down from what we already bought and the price we set, no traffic history needed, while conversion and activation rates are the only things that actually need a baseline. So the launch row commits the outcomes now and leaves the rates in calibration, with weekly pace as informational reference between them. 'No numbers yet' was protecting against inventing funnel rates; it shouldn't have grounded out the commitments we could already stand behind." | `pm-discipline`, `analytics-rigor` |

#### Phase 6.6 — Launch baseline target set + targets-table mechanics (2026-06-27)

**Launch baseline target row inserted and active (`litsaber_targets`, id 2, `active = true`).** First real target row, set the weekend before the getlitsaber.com launch. The kata frame's three text fields plus a structured benchmark scaffold:
- **business_outcome:** "Sell through current D2C inventory of approximately 2,866 units at a blended ASP of $49.99, realizing $143,250 in revenue."
- **strategic_initiative:** "Lead with TikTok organic earned media driving traffic to getlitsaber.com as the launch engine. Add brand ambassador and affiliate sales at nightlife and EDM events as an experiential earned channel, then expand distribution through a dropship program with online retailers. The sequencing is deliberate: prove the TikTok-to-D2C loop first, then scale the other two as they earn it."
- **target_date:** `2026-09-30` (end of summer / start of fall). From a launch this weekend that is ~13.3 weeks, a reference pace of ~215 units and ~$10,750 per week, ~31 units/day. Set as a forcing function; week-one shortfall is NOT graded against it.

**Two-phase rule refined to a three-bucket model (supersedes the binary in 6.4, does not delete it).** "No numeric targets until baseline" was too absolute. The honest split is by how a target grounds:
- **Committed (set now, top-down from inventory and price):** `sell_through_pct` (0 to 100), `cumulative_revenue` (0 to 143250), `asp` (to 49.99). These need no funnel history; they come from units on hand and the price they sell at. Commitments, not predictions.
- **Reference pace (informational, not graded):** `weekly_revenue` reference ~10750/week. Drives a gap-to-pace readout from day one without poisoning the grade.
- **Calibration (baseline-pending until week 3 to 4):** `weekly_orders`, `primary_funnel`, `first_activations`, `aov`, `cart_abandonment`, `checkout_completion`. Funnel mechanics that need observed traffic; inventing them is false precision.

**ASP is not AOV (banked).** $49.99 is the per-unit blended ASP and is a commitment. AOV runs higher because a 2-pack is one order carrying two units at $99.99, so AOV depends on basket mix not yet observed and stays in calibration. Storing $49.99 as an AOV target would be wrong by construction.

**`litsaber_targets` schema (was undocumented):**
```sql
-- columns: id bigint GENERATED ALWAYS AS IDENTITY (pk)
--          active boolean default true
--          business_outcome text not null
--          strategic_initiative text not null
--          target_condition text not null
--          benchmarks jsonb not null      -- array of {metric_key,label,unit,baseline,target,reference,status}
--          updated_at timestamptz default now()
--          target_date date               -- nullable
--          activated_at timestamptz default now()
```

**Versioning is via the `active` flag, append-only (decision).** Exactly one row is active at a time. The week 3 to 4 numeric-target swap is: insert a NEW row with the measured targets, flip it active and the old one to `active = false`, in one transaction. Never overwrite; the deactivated rows are the audit trail of how the target evolved. ids climb by design (GENERATED ALWAYS, sequence never reclaims), so the id value is meaningless and must not be hand-edited.

**The swap is MANUAL, not automated (clarified).** Nothing in either workflow writes `litsaber_targets`; it appears once, in the read-only Read Targets node. The weekly automation rotates `litsaber_weekly_reports` (one row per `report_week`, upserted), which has no active flag. The trap to avoid: conflating the auto-rotating weekly-report table with the rarely-and-manually-swapped target-version table.

**Read Targets uses `returnAll: true`, not `limit 1` (corrects 6.3).** So if two rows were ever active, it returns both and downstream silently takes the first. Guardrail recommended before the week 3 to 4 swap:
```sql
create unique index litsaber_targets_one_active on litsaber_targets (active) where active;
```
With it, forgetting the deactivate-before-insert errors instead of leaving two live targets.

**Live boards + live-only parser (cutover state).** Live project `480206` ("Litsaber - Live"), Conversion board `1747393`, Web board `1747398`. The HTTP nodes must resolve to `/api/projects/480206/dashboards/1747393/` and `.../1747398/` (check `team_id: 480206` on each returned dashboard). Parse node is now live-only: legacy/test short_id maps removed, rich-label passthrough (`name` + `derived_name` + `description` on every insight), multi-breakdown join (array breakdown_values joined with " · " instead of taking [0]), DataVisualizationNode/HogQL handling, and a split map per board for the shared Unique Visitors (`UaiJf1UQ`) and Unique Sessions (`z4LWSA9I`) insights pinned to both boards (CONV map gives `conv_unique_visitors`, WEB map gives `web_unique_visitors`, sessions emits `web_sessions` on both). Consequence banked: if any HTTP node still points at a test board, its test short_ids fall through to raw keys and the matching `{{FUNNEL:key}}` tokens go blank.

---

### Pre-Phase-7 — Media migration to Vercel Blob + video wiring (2026-06-11) ✅ 

*Note: this work ran in parallel with Phases 5–6 (it's dated 2026-06-11) but is filed here as a pre-launch bucket because it's a launch-readiness concern rather than a numbered build phase.*

**Goal:** Get media off the GitHub `public/` folder and onto a CDN-decoupled single store before launch, then wire the first real videos (hero, ThreeModes, Activate). Governed by ADR-007.

**The decision (ADR-007):** Vercel Blob as the SINGLE media store, images and video together. Driven by a stated operational constraint: one system, one workflow, no two-vendor split. Rejected Supabase Storage (second origin, and Supabase is the agent's data surface, not a media CDN — the same one-system-per-job reasoning ADR-006 applies to keeping Supabase out of the customer-record role), Cloudflare Stream (best video delivery but two workflows), and Cloudinary (new vendor). Key reframe surfaced during the decision: `public/` on Vercel is ALREADY edge-CDN delivery and most images go through `next/image`, so this was never a performance rescue. It was decoupling assets from the repo and from deploys, and giving video a home, in one system.

**Migration executed in four chunks (one commit each), `public/` kept as live rollback until the preview verified each step:**
- **Chunk A:** `scripts/migrate-media.ts` uploaded all of `public/images/` to Blob preserving pathnames. Sequential uploads, dotfile skip (`.DS_Store`), one-year cache headers, `addRandomSuffix: false`. Script loads `.env.local` itself. `tsconfig.json` excludes `scripts`.
- **Chunk B:** `lib/media.ts` (`mediaUrl`/`videoUrl`, env-var base with local fallback) created; `remotePatterns` Blob hostname added to `next.config.mjs`; every `/images/` reference swept to `mediaUrl()`.
- **Chunk C:** `public/images/` deleted (recoverable from git history).
- **Chunk D:** hero, ThreeModes (3 clips), Activate clips uploaded under `videos/`. Hero + ThreeModes wired; Activate sections in progress.

**Blob store facts (banked):** `get-litsaber-blob`, store ID `store_0KU6ZB3BoVDlOwuq`, region SFO1, PUBLIC access. Base URL `https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com` (no trailing slash).

**`NEXT_PUBLIC_MEDIA_BASE_URL` lives in THREE isolated environments** with no auto-sync: Vercel dashboard (Production + Preview + Development), local `.env.local`, AND Bolt's own env panel. Bolt's preview sandbox cannot read Vercel's vars, which is why media rendered blank in Bolt's preview until the var was added there too.

**Video standard locked (Blob is progressive download, NOT adaptive bitrate):** H.264 MP4 (never `.mov` — Chrome/Firefox reject it), 1080p max, 2 to 4 Mbps, AAC or no audio, `+faststart`, target under 15MB. The homepage hero arrived as a 110.8MB file and must be compressed before it ships.

**Video element pattern locked:** every autoplay background/loop video carries all of `autoPlay muted loop playsInline preload="metadata"`, a `poster` fallback, `aria-hidden` when decorative, and a `prefers-reduced-motion` branch that renders the static poster. For sizing, a `<video>` with only a width balloons to its intrinsic height: the fix is a constrained-aspect wrapper (`relative` + `aspect-*`) with the video `absolute inset-0 w-full h-full object-cover`.

**Components wired:** Hero device-render swapped from `<Image>` to autoplay video. ThreeModes right panel + mobile cards swapped img to video, paths in `modes.content.ts` via `videoUrl()`. Activate QuickStart, Modes, and Battery media columns fixed for the height-constraint bug.

**Open (Activate media sweep):** the `<video> w-full object-cover` with no height bug exists in EVERY Activate media slot (nine sections). Fixed in QuickStart, Modes, Battery so far; remaining sections pending. Resolution: one sweep to apply the constrained-aspect-wrapper fix everywhere, THEN extract a shared `<ActivateMedia src poster alt />` primitive.

**Considered and rejected: site-wide background music.** Browser autoplay policies block unmuted audio without a gesture, it competes with the product's own draw-reactive light moment, it reads as a dated amateur signal against the premium positioning, and it adds load with no upside. If audio is ever wanted, the on-brand version is an opt-in, off-by-default toggle.

**Feature flags (scoped, not yet built):** promo-popup toggle is a clean PostHog flag (delay-triggered, so no SSR-flash, no init-race) and the right first use. Price A/B testing REJECTED as a flag: underpowered at current traffic, a Shopify source-of-truth problem (a flag changes displayed price but checkout pulls real Shopify price), and same-SKU price discrimination is a fairness/legal gray area. Cleanest experiments at this traffic are high-contrast top-of-funnel changes (hero headline, CTA copy) measured on an engagement event that fires nearly every visit.

**Recurring Bolt lesson (banked again):** Bolt reported the `next.config.mjs` edit as complete when it had NOT applied it. Caught by pulling the literal file. The literal file contents are the only source of truth; the status report is intent.

**Story beats captured**

| ID | Beat | Tag |
|---|------|-----|
| MEDIA-1 | "Pushed back on my own framing before building. The ask was 'get media off the repo onto a CDN for speed,' but the repo folder on Vercel already IS the CDN, and most images already optimize through next/image. So the migration wasn't a speed fix, it was decoupling assets from deploys and giving video a home in one store. Naming what a change actually buys you, instead of accepting the stated reason, is what kept us from adding a second vendor for a problem we didn't have." | `tool-choice`, `pm-discipline` |
| MEDIA-2 | "Honored a one-sentence constraint over the technically-best answer. Cloudflare Stream is the better video host on raw merits (adaptive bitrate, per-view pricing), but 'I don't want images and video living separately' is a real operational cost, and one store with a compression discipline beats two stores with perfect delivery. The right architecture is the one the operator will actually maintain." | `tool-choice`, `pm-discipline` |
| MEDIA-3 | "Migrated in copy-now, repoint-next, delete-last chunks with the old folder live as rollback at every step. Nothing user-facing moved until a preview deploy proved Blob was serving everything. The deletion of the old folder was the LAST commit, not the first, and even then it was one git command from recovery. Risky migrations get sequenced so every step has a working fallback behind it." | `integration-depth`, `pm-discipline` |
| MEDIA-4 | "The same env var had to live in three places that don't talk to each other: Vercel for deploys, local for dev, and the builder's sandbox for its preview. Media rendered blank in the preview not because the code was wrong but because the builder's environment is walled off from Vercel's secrets by design. The lesson is to map where a value is actually read before debugging why it's missing, three environments means three copies, and that wall is a security feature, not a bug." | `integration-depth`, `tool-choice` |
| MEDIA-5 | "A talking-head video ballooned past its column because a video with only a width takes its own intrinsic height. The fix wasn't a magic height value, it was a constrained-aspect wrapper with the video positioned absolutely inside it, so the box defines the size and the video fills it. Then I found the identical bug in every Activate media slot. A defect that appears in nine places is one duplicated component waiting to be extracted, not nine bugs to fix nine times." | `integration-depth`, `pm-discipline` |
| MEDIA-6 | "Said no to background music and no to price A/B testing in the same session, both for the same underlying reason: the obvious-feeling feature collides with a constraint the requester hadn't weighed. Music can't autoplay and fights the product; a price test is underpowered at this traffic and creates a Shopify dual-truth and a fairness problem. The job isn't to build what's asked, it's to surface the cost the ask didn't see and offer the version that actually works." | `pm-discipline`, `discovery` |

---

### Phase 7 — Launch & First Loop (pending)

Soft launch. Two weeks of agent runs before trusting output.

**Cutover checklist (consolidated):**
- DNS flip `getlitsaber.com` WordPress → Vercel (Namecheap A/CNAME → Vercel). 1–2 week parallel period for rollback. ✅ DONE 2026-06-27
- Vercel env vars: live keys in Production, test keys in Preview. `NEXT_PUBLIC_MEDIA_BASE_URL` in all three environments. ✅ Three split vars configured (`NEXT_PUBLIC_POSTHOG_TOKEN`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`); host stays shared. VERIFY deployed + fire-test confirmed both directions. Orphan `NEXT_PUBLIC_litsaber_analytics_POSTHOG_*` integration var present but unreferenced by code — remove.
- Separate PostHog live project (480206) + Supabase live (`otlinkrztvxwhlefqaro`) / test split provisioned. ✅ OPEN DECISION: switch from two PostHog projects to PostHog Environments to avoid recreating all insights in 480206 (insights/dashboards aren't copyable between projects; cheapest to switch while 480206 is empty).
- Flip Authorize.net from test to live before launch. ✅ DONE 2026-06-27
- Enable branch protection on `main` (require a PR before merging) so nothing can push straight to production. Gap identified 2026-06-27 when the `staging` pipeline was set up; not yet enabled. ✅ DONE 2026-06-27
- Confirm `maintenanceMode` is `false` (gate down) before the DNS flip. Use the gate to take the storefront down during the payment and Warehut swap if needed (see Maintenance-mode gate below). ✅ DONE 2026-06-27
- Confirm `MAINTENANCE_BYPASS_TOKEN` is set in Production and marked Sensitive. Rotate it if it was shared widely during testing. ✅ DONE 2026-06-27 
- Decide whether to keep the gate wired after cutover (recommended, it is the cleanest way to take the live store down for future maintenance) or remove the middleware. ✅ DONE 2026-06-27
- Remove `/shopify-check` debug route; remove `console.log("[PDP]")`.
- Repoint the dynamic box QR to `getlitsaber.com/activate?utm_source=packaging&utm_medium=qr&utm_campaign=activation_insert`. ✅ DONE 2026-06-27
- Brand the customer-account subdomain `account.getlitsaber.com` (CNAME → `shops.myshopify.com`); swap navbar account link from the default URL via `NEXT_PUBLIC_ACCOUNT_URL`. ✅ DONE 2026-06-27
- Revert daily flagging query `30 DAY` → `INTERVAL 1 DAY`. 
- Set PostHog internal/test-account filter. ✅ DONE 2026-06-27
- Surface `disposition` render-table column. ✅ DONE 2026-06-27
- Rotate pasted `phx_` and `shpss_` keys (and the Shopify credential handed to Warehut, if it was a scoped token vs an installed app). ✅ DONE 2026-06-27

#### Returns policy — re-specified 2026-06-27 (supersedes old RA-based policy)

- **No Return Authorization.** RA step dropped (no system for it). Control is now refund-on-inspection after receipt, not pre-ship approval.
- **Fault-based shipping split:** customer pays return shipping for change-of-mind; Litsaber covers it (sends a label, not prepaid) for damaged / defective / not-as-described / wrong-item.
- **Refund to original payment method** (Authorize.net), not store credit. Set as default on every reason in Return Prime.
- **Exchanges limited to defective/wrong-item only** — single SKU means nothing to swap to until Gold ships.
- **Free USPS shipping confirmed** → all shipping-deduction language removed from policy page + PDP accordion.
- **Return reasons:** kept Damaged/defective, Wrong item, Not-as-described, Changed-my-mind (defensible under unopened/unused), Others. Deleted Size/fit.
- **Unopened-vs-defective carve-out** added: defect/wrong items exempt from the unopened condition (can't find a defect without opening).
- **Return Prime portal:** canonical URL is `checkout.getlitsaber.com/apps/return_prime` (app proxy on the Online Store primary domain). Return Prime has NO custom-domain field; `returns.getlitsaber.com` redirect was attempted and SCRAPPED. Use the checkout-subdomain URL behind friendly link text; do not re-attempt the subdomain redirect without a Vercel edge rewrite.
- **Still pending:** publish redirect theme (`instantcommerce/shopify-headless-theme`) for checkout logo / back-links; confirm Warehut generates the return labels the fault path promises.


#### Phase 7a — Maintenance-mode gate (coming-soon toggle) ✅ built pre-cutover

A site-wide maintenance gate that takes the public storefront down to a branded "We are recharging" page while leaving the team on the live site. Built to cover the domain, payment, and Warehut swaps during the parallel period, and reusable for any future maintenance window.

**Architecture (decision: Edge Config, not a PostHog flag).** The on/off state is a single boolean key `maintenanceMode` in a Vercel Edge Config store (`litsaber-flags`, id `ecfg_2nmiqjlqn6hiup9qnk15hj5hky5e`). `middleware.ts` reads it at the edge on every request and rewrites non-exempt routes to `/maintenance`. Edge Config over a PostHog flag because it evaluates natively in Edge middleware with no external network call per request, so storefront uptime is not coupled to PostHog being reachable. PostHog stays for product flags; Edge Config is the kill switch. The flag read is wrapped in try/catch and fails OPEN, so a transient Edge Config error can never take the store down.

**Toggle (decision: dashboard, not a deploy).** Flip `maintenanceMode` between `false` and `true` in the Edge Config Items editor; propagates globally in seconds, no redeploy. Value must be a real boolean, not the string "true" / "false" (middleware checks `=== true`).

**Team bypass (decision: secret-token cookie).** Visiting any URL with `?preview=<MAINTENANCE_BYPASS_TOKEN>` sets an httpOnly `ls-preview` cookie that passes that browser straight through while the gate is up. Token is a server-only env var (`MAINTENANCE_BYPASS_TOKEN`, no `NEXT_PUBLIC_` prefix, marked Sensitive in Vercel). Workflow during cutover: bypass your own browser, watch the customer view in incognito. Cookie is per-browser and per-domain, so set it once on each domain under test.

**Exemptions.** Middleware matcher leaves `/api/*` open (so the Shopify order webhook keeps recording in-flight orders during downtime), plus `/maintenance`, static assets, and `_next/*`.

**Page.** Two-column branded page at `app/maintenance/page.tsx`, copy in `maintenance.content.ts` (typed, no hardcoded strings). Logo and product photo served from Vercel Blob via `NEXT_PUBLIC_MEDIA_BASE_URL`; plain `<img>` (not next/image) to avoid a `remotePatterns` change to `next.config.mjs`. Headline "We are recharging." uppercased in CSS while the content string stays sentence case. Support CTA is a `mailto:hello@innovapeconcepts.com`. Soft purple `#4B2F81` blurred ellipse sits behind the photo.

**Env vars (three places per house rule):** `EDGE_CONFIG` (auto-added on store connect) and `MAINTENANCE_BYPASS_TOKEN` in Vercel (all environments) plus `.env.local` plus the Bolt env panel. `maintenanceMode` lives only in Edge Config Items, it is not an env var and is not mirrored anywhere.

**Build note.** Shipped as two Bolt prompts: page first (net-new `app/maintenance/` files), then the gate (dependency `@vercel/edge-config` plus `middleware.ts`). Sequencing matters: the page alone renders at `/maintenance` but nothing routes to it until the middleware is in and deployed. First build ran the page only, so the toggle did nothing until the gate prompt was run separately.

**Caveat banked.** The gate covers only routes served by the Vercel app. If any checkout step lands on a Shopify-hosted domain, that page is outside the gate and must be paused separately in Shopify.

**Story beats captured (Phase 7)**

| ID | Beat | Tag |
|---|------|-----|
| P7-1 | "Built the pre-launch maintenance gate on Vercel Edge Config instead of a PostHog feature flag, even though the flag system was already wired and the easy move was to reuse it. A flag would have put a network call to PostHog inside middleware on every request, coupling storefront uptime to a third party being reachable; Edge Config evaluates natively at the edge with no external call. Then made the flag read fail OPEN, so a transient Edge Config error serves the real store rather than the maintenance page. The principle that fell out: a kill switch must not depend on something more fragile than the thing it protects, and when the dependency does fail it should fail toward the store being up. Also re-learned the sequencing lesson the hard way: the page and the gate are two artifacts, and a beautiful maintenance page with no middleware in front of it is just an orphan route nothing links to." | `tool-choice`, `integration-depth` |
| P7-2 | "Post-launch, the contact form started getting spammed. Root cause was a bootstrapping tradeoff nobody logged at the time: HubSpot's native reCAPTCHA had been turned OFF so the custom form → /api/contact → HubSpot Forms API v3 proxy could submit at all (HubSpot's built-in captcha only guards HubSpot-hosted/embedded forms, not server-to-server Forms API submissions). Disabling it removed the only real bot barrier and left just a honeypot + in-memory rate limiter, which bots walked through. Fix: added Cloudflare Turnstile — client widget issues a single-use token, the API route calls siteverify BEFORE forwarding to HubSpot. Chose Turnstile over reCAPTCHA v3/hCaptcha for the free-unlimited + no-image-puzzle + privacy posture. Two deliberate fail directions: fail-OPEN when the secret is unset (local dev / rollback never blocked), fail-CLOSED when it's set but the token is bad or Cloudflare is unreachable (keep spam out even during a siteverify outage). Reusable seam left behind: `lib/security/turnstile.ts` + `<TurnstileWidget>`." | `security`, `integration-depth`, `debugging` |
| P7-3 | "Extended Turnstile from contact to the footer email banner and the wholesale form. The non-obvious catch: the footer banner (`EmailSignupBanner`) and the Gold/Future-Drops waitlist modals (`WaitlistForm`) BOTH POST to the one `/api/subscribe` route. Gating that route server-side without adding the widget to WaitlistForm too would have silently broken the modals the moment the secret went live (fail-closed rejects a tokenless submit). So 'protect the footer' actually meant 'wire every consumer of the shared route.' Also gave the compact/high-conversion forms `appearance=\"interaction-only\"` (invisible unless Cloudflare challenges) vs the full visible widget on the big contact/wholesale forms — one component, two postures by prop. Debugging lesson banked: after a burst of edits the Next dev server pinned a stale SWC 'Unexpected token section' error from a half-saved intermediate state and kept re-emitting it across hard reloads even though tsc passed, the JSX balanced, and SSR fetches returned real rendered markup. The tell that it was wedged-HMR not a real defect: SSR uses the same SWC, so rendered content in the HTML is proof the file parses. Restarting the dev server cleared it. Don't trust a persistent dev-overlay error over a clean tsc + real SSR output." | `debugging`, `integration-depth` |
---

### Shipping surcharge A/B · data piping (2026-07-13) ✅ piping built · flag + Shopify Function deferred

Brief: `docs/shipping-surcharge-ab.md`. Test hypothesis: charge $5.99 shipping on single-unit orders, free on 2+, and win on contribution per exposed visitor (not conversion rate). This pass builds and QA-proves the data piping only · creating the PostHog flag/experiment and the Shopify delivery Function are out of scope and deferred until the QA gate passes.

**Discovery (resolved from the codebase, not guessed):**
- Purchase webhook is a **Next.js API route**, `app/api/webhooks/orders/route.ts` (not n8n) · verifies HMAC, upserts Supabase, fires PostHog server-side via `posthog-node`. So the property additions are a code change here.
- Purchase event name is `"purchase"`, captured at route.ts ~L153. Properties assembled L79 to L119.
- Flag `single-unit-shipping-surcharge` confirmed absent in code (grep · zero hits).
- **Contract deviation banked:** the brief specified a new `_ph_distinct_id` cart attribute, but the repo already stamps and reads `posthog_distinct_id` for the exact same server-side attribution (store.ts ~L225 → route.ts ~L89). Reused the existing stitch · did NOT add `_ph_distinct_id`. Confirmed with Matt.

**Backend (server-side, landed first):**
- Extended `ShopifyOrder` to read `current_subtotal_price`, `total_shipping_price_set.shop_money.amount` (fallback: sum of `shipping_lines[].price`), and `note_attributes._shipping_variant` (same read path as `channel_type`, defaults to `"unknown"`).
- Added `subtotal`, `shipping_amount`, `shipping_variant` to the `purchase` capture props.
- Added `shipping_variant` (text) + `shipping_amount` (numeric) to Supabase `orders` · TS interface in `supabase/client.ts` and the `insertOrder` call · migration `supabase/migrations/20260713163135_005_add_shipping_ab.sql`. **Migration file written · not yet applied to the live DB** (device_type precedent was a manual SQL-Editor run).

**Frontend:**
- `lib/experiments/useShippingVariant.ts` · reads the flag off the **global posthog singleton** via `getFeatureFlag` + `onFeatureFlags`, not `useFeatureFlagVariantKey`. Reason: `app/providers.tsx` inits one global instance and does not mount the `posthog-js/react` context provider, and the brief forbids touching init. Same exported contract: `'control' | 'surcharge' | undefined`. Also exports `readShippingVariant()` for non-React callers.
- Freeze at cartCreate: `store.ts` stamps `_shipping_variant` once in the cartCreate attributes block (underscore-prefixed → suppressed from checkout UI, visible to the Order API). Only stamped there, never on cartLinesAdd, so it cannot flip mid-cart.
- `lib/shipping.ts` · `getDisplayShipping(units, variant)` + `formatDisplayShipping` · display-only mirror. Verified against all arms via tsx: control single → FREE, surcharge single → $5.99, 2+ either arm → FREE, unknown → "Calculated at checkout".
- `components/product/ShippingUpsellNudge.tsx` · shared nudge, renders only for `surcharge` at `units < 2`, else clean null. Wired into PDP (`BundleAndCTA`, taps → select two-pack), cart page (`CartPageBody`, both layouts, taps → `updateQty(silverLine, 2)`) and drawer (`CartDrawer`). Cart shipping rows now mirror `getDisplayShipping`.

**Verification this pass:** tsc strict clean · eslint clean · null path renders on PDP with no new console errors (only the pre-existing local `NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN not set` cart error). Surcharge visual path and the live QA-gate insight (single-unit surcharge purchases must all read `shipping_amount = 5.99`) require the deployed env + the flag + the Shopify Function, and are deferred per the brief.

**Transparency pass (Matt's call, same day) — surcharge is stated up front, not just at checkout:**
- Migration applied to the live DB (`getlitsaber-web-live`, ref `otlinkrztvxwhlefqaro`) via Supabase MCP · `orders.shipping_variant` (text) + `shipping_amount` (numeric) confirmed present.
- **$5.99 folded into the displayed cart Total** (page + drawer): `displayTotal = subtotal + (shippingCost ?? 0)`. When the flag is unresolved, falls back to subtotal (no jump). Reverses the earlier "total excludes shipping" stance · Matt chose the transparent version.
- **Announcement bar** `components/layout/AnnouncementBar.tsx` · surcharge arm only ("Free shipping when you buy 2 or more"). Control ships singles free too, so the bar would mislead them · gated to `surcharge`. Layout: the bar sets `.has-shipping-bar` on `<html>` → `--shipping-bar-h: 40px`; the fixed navbar (`top: var(...)`) and `main` (`padding-top: var(...)`) both shift down by exactly that, so no per-page offset edits. Default 0 → zero gap / no CLS for control / SSR. Verified in-browser: navbar + content shift 40px in lockstep, 0 when absent.
- **PDP shipping note** in `BundleAndCTA` (surcharge arm) states the shipping for the current selection: "Shipping: $5.99 · Free when you buy 2 or more" for a single, "Shipping: FREE" at 2+.
- Gating rationale banked: everything surcharge-visible (bar, folded total, PDP note, nudge) reads `undefined` until the flag exists, so this whole layer is invisible until the experiment launches · consistent with piping-first.

**Companion half — Shopify delivery Function (LOGIC BUILT 2026-07-13, pending deploy):** Brief `shopify-delivery-function.md`. This storefront repo only stamps `_shipping_variant` and mirrors the display · it CANNOT charge. The actual $5.99 is enforced by a Shopify Function that hides the wrong rate per bucket: `itemCount >= 2` → hide $5.99; surcharge single → hide $0; control/unknown single → hide $5.99. Hard rule: never hide every option in a group (Shopify rates-don't-reappear bug) · function skips a group when nothing would remain. Depends on two flat rates in the US zone ("Free Shipping" $0.00, "Standard Shipping" $5.99).

- **Location:** `~/Documents/GitHub/litsaber-shopify-functions/litsaber-checkout-functions` (separate Shopify CLI app, separate deploy · app handle `shipping-surcharge-gate`).
- **Target correction (important):** scaffold used the NEWER target **`cart.delivery-options.transform.run`** (API `2026-04`), NOT the brief's `purchase.delivery-customization.run`. Result shape is `{ operations: [Operation!]! }` where `Operation` is `@oneOf` · the hide op is **`{ deliveryOptionHide: { deliveryOptionHandle } }`** (brief's `{ hide: {...} }` was stale). Export `cart-delivery-options-transform-run`, fn `cartDeliveryOptionsTransformRun`.
- **Rate matching:** `CartDeliveryOption.cost` (MoneyV2) IS exposed → matched by cost in cents (0 vs 599), no title fallback needed.
- **Files written (JS `@ts-check`):** rewrote `src/cart_delivery_options_transform_run.graphql` (fetches `cart.lines.quantity`, `cart.attribute(key:"_shipping_variant").value`, `cart.deliveryGroups.deliveryOptions{handle,title,cost.amount}`) + `src/cart_delivery_options_transform_run.js` (logic). Replaced the starter `no-operations.json` fixture (its input no longer validates) with 5 fixtures: control-single, surcharge-single, two-pack-surcharge, missing-attribute (→ control), surcharge-single-only-free (never-hide-all → `[]`). All 5 pass a deterministic run of the real function; the vitest wasm build (`npm install` + `npm test`) + deploy are Matt's to run (CLI not installed here).
- **Matt still runs:** `npm install` in the extension → `npm run typegen` (regenerate `generated/api.ts` for the new input query) → `npm test` → `shopify app deploy` → create + activate a delivery customization pointing at the function (admin or `deliveryCustomizationCreate`).
- Watch item: confirm the underscore key `_shipping_variant` actually reaches the function at real checkout · if stripped, storefront stamps a duplicate non-underscore fallback key.

**Commit plan (locked):** storefront changes (piping + transparency) stay UNCOMMITTED for now. Everything ships to the `staging` branch together — storefront + Shopify Function + the PostHog flag — for one full end-to-end test, once the Shopify side and flag are set up. Then the QA gate insight (surcharge singles must all read `shipping_amount = 5.99`) runs before the experiment launches.

**Activation-pass findings (2026-07-13, function deployed):**
- **PostHog flag already exists** — id `759944`, key `single-unit-shipping-surcharge`, variants `control`/`surcharge` 50/50. It was auto-created by a PostHog **Experiment** (`383527` "Single-unit shipping surcharge", `is_running: false`). Flag is currently `active: false`, release group at 100% rollout. So it's in experiment-DRAFT state, not the "0% for testing" state. To test both arms without exposing real users: keep the flag inactive and use a client-side PostHog override in the tester's browser (the storefront stamps the cart attribute from the browser-side flag read, so an override flows through to the Function), OR add a tester-targeted 100% condition. Do NOT just flip `active:true` — that launches the 50/50 split to all traffic.
- **Shopify delivery customization CANNOT be activated via MCP** — the "Shopify Claude Connector App" lacks `read/write_delivery_customizations`, and a delivery customization must be created by the app that owns the function anyway. Activation is a Matt task: admin (Settings › Shipping and delivery › Delivery customizations) or the function app's own Admin API.
- **Shipping rates — RESOLVED 2026-07-13.** Matt confirmed the purchasable Silver variant ships from the **Warehut 3PL Fulfillment** profile / North America zone. That zone had only "Free Shipping (USPS Ground)" $0.00, so via `deliveryProfileUpdate` (MCP, write_shipping) added **"Standard Shipping" $5.99**. The zone now holds exactly two rates: Free $0.00 (→ 0¢) + Standard $5.99 (→ 599¢), matching the Function's `FREE_CENTS`/`STANDARD_CENTS`. The General profile's $8/$0/$15 rates serve the other (Gold) variant and don't apply to Silver, so nothing leaks. Profile id `88475861199`, location group `89497043151`, zone `309468070095`.
- **Remaining for Matt:** (1) activate the delivery customization in admin pointing at `shipping-surcharge-gate`; (2) give go-ahead to commit storefront → `staging`; (3) test both arms via a PostHog browser override, verifying the $5.99/Free charge, that `_shipping_variant` reaches the Function, and that the purchase event + Supabase get `shipping_amount`; (4) QA gate insight.

**QA GATE PASSED 2026-07-14.** Three live staging test orders, verified in both PostHog (test project 445005) and Supabase (`getlitsaber-web-live`), agree exactly: #1030 surcharge single → `shipping_amount` 5.99; #1031 control single → 0; #1032 surcharge two-pack → 0. `subtotal` reads 49.99 for the retained single in both arms (the isolation the primary metric needs). All three new event props (`subtotal`, `shipping_amount`, `shipping_variant`) present; Supabase `shipping_variant`/`shipping_amount` populated. The charge-enforcement Function and the storefront piping are proven end to end.

**PRE-LAUNCH GOTCHA — PostHog project routing.** Staging posts purchase events to project **445005 "Litsaber - Test"**, but the flag + experiment `383527` live in **480206 "Litsaber - Live"**. Before launching, confirm PRODUCTION env points at 480206 (both the client `NEXT_PUBLIC_POSTHOG_TOKEN` that reads the flag AND the webhook that captures `purchase`), or the live experiment will not see its own conversion events. Test data staying in 445005 is correct and should NOT be launched from. Note: client and server use the SAME `NEXT_PUBLIC_POSTHOG_TOKEN`, so they can't diverge — confirming one confirms both; Vercel Preview (staging) uses the 445005 token, Production should use 480206.

**Surcharge transparency UI revamp 2026-07-14 (uncommitted).** Three display-only changes, all still gated to the existing surcharge variant (reused `useShippingVariant`). (1) Deleted the announcement bar entirely: removed `AnnouncementBar.tsx`, its `SiteChrome` mount, the Navbar `top` var, and the `--shipping-bar-h`/`.has-shipping-bar`/`main padding-top` block in globals.css. (2) PDP `BundleAndCTA`: deleted the `ShippingUpsellNudge` box and the redundant "Shipping: $5.99 · Free…" line; recolored the SAVE badge to magenta (#EC5793 text on rgba(236,87,147,0.12)); added a cyan FREE SHIPPING badge on the 2+ tiles (twopack AND more), surcharge-only. Both badges Space Mono 10.5px / 0.5px / 5px radius / 3px 8px. Verified at 380px: badges wrap under the title, price uncrowded. (3) Cart page + drawer: replaced the nudge box with `ShippingUnlockMeter` (new component) under the Shipping row — 6px #14142c track, cyan fill = itemCount/2 (→50% for a single), label "ADD 1 TO UNLOCK FREE SHIPPING · SAVE $5.99". Shows only surcharge && itemCount<2. Deleted the now-orphaned `ShippingUpsellNudge.tsx`. Token: corrected `magenta-alpha-10` from rgba(255,0,229,.1) to rgba(236,87,147,.1) (the only #FF00E5-based token). Left 4 unrelated scattered `#FF00E5` literals in policies/TikTok untouched (out of scope). tsc + lint clean; grep-confirmed zero refs to the removed pieces. NOTE: `lib/shipping.ts` (getDisplayShipping/formatDisplayShipping) is still used by the cart Shipping row + folded total, so kept. The static PDP TRUST_LINE still says "FREE US SHIPPING" in all arms — flagged, not changed (out of scope).

**Unlock-meter tappable + copy 2026-07-14 (uncommitted).** Three follow-ups to `ShippingUnlockMeter`: (1) copy now "ADD 1 MORE TO UNLOCK FREE SHIPPING · SAVE $5.99" (added the missing MORE). (2) The whole meter (track+label) is now a `<button>` with `aria-label="Add one more to unlock free shipping"`, cursor-pointer, and a hover affordance (brightened fill + subtle cyan ring). On click it calls `onUnlock`, which the cart page and drawer supply as `updateQty(silverLine.id, 2)` — reuses the existing cart-quantity action (store `updateQty` → `cartLinesUpdate`), targets the Silver line by GID `gid://shopify/ProductVariant/45098118316239` (const `SILVER_VARIANT_ID`, `items[0]` fallback), no navigation. After the mutation itemCount hits 2 and the meter self-hides via its `itemCount < 2` guard; shipping recalculates free. (3) Added a thin `#1a1a30` top divider on the meter (borderTop + paddingTop) so it groups under the Shipping row without colliding with Estimated Tax; still directly under Shipping, not under Total. Applied in both `CartPageBody` (mobile + desktop summaries) and `CartDrawer`. tsc + lint clean. Live click-through (qty→2, free shipping, meter hides, total = two-pack) is a staging check — local dev has no Shopify cart or PostHog arm to render it.

**Contribution as native primary metric 2026-07-15.** Acted on Signals Scout report `019f628b` (valid: the primary `Subtotal per exposed` omits shipping recovery + costs, so it under-credits the surcharge and could read flat/down while true contribution is up). PostHog experiment metrics can only aggregate ONE property, so added a baked `contribution` number to the `purchase` event in the webhook: `contribution = subtotal - 13.33*item_count + shipping_amount - 7.50` (COGS $13.33 landed/unit, postage $7.50 = midpoint of the $6-9 range, both documented constants in route.ts). Sanity: control single $29.16, surcharge single $35.15, surcharge two-pack $55.83. Repointed experiment `383527` PRIMARY → `Contribution per exposed` (mean); demoted Subtotal to a secondary alongside conversion/units/shipping. Aligned insight `Z3bd3MOm` to the same formula (recomputes from subtotal/units/shipping so it works pre-deploy AND cross-checks the event's baked value). **The webhook change is UNCOMMITTED — needs commit → merge to main → deploy before the native `contribution` property flows; until then the experiment's primary reads ~0 but the insight already shows the number.** Left the report state alone (pipeline-managed); Matt can mark it resolved. Changed the experiment metric only ~a day after launch (~8 exposures), so negligible pre-change data.

**EXPERIMENT LAUNCHED 2026-07-14 18:25 UTC.** `experiment-launch 383527` → status `running`, flag `single-unit-shipping-surcharge` now active, 50/50 control/surcharge to 100% of traffic (project 480206). Primary = Subtotal per exposed; secondaries = Purchase conversion, Units per exposed, Shipping collected per exposed. Bayesian. Low volume (~1 order/wk) → expect months to read; decide on the contribution insight + breakeven (single-unit conversion drop < ~17%), not on early significance. OPEN: the surcharge UI revamp (badges + tappable meter, announcement bar removed) is still UNCOMMITTED / not deployed, so surcharge-arm users currently see the earlier committed transparency UI until the revamp is committed → merged to main → deployed. Experiment validity is UI-agnostic (charge is constant), but deploy the revamp soon for the intended UX.

**Contribution insight 2026-07-14.** Built the true decision metric as a saved HogQL insight in 480206: "Shipping A/B · Contribution per exposed visitor" (short_id `Z3bd3MOm`). Per arm it computes `contribution = 0.74*subtotal + shipping_collected - 7.50*orders` (g=gross margin, k=postage constants — EDIT to real numbers) divided by exposed visitors (`$feature_flag_called` uniq persons per `$feature_flag_response`). Numerator splits purchases by their own `shipping_variant` prop. The two `timestamp >= '2026-07-14'` filters must be reset to the LAUNCH date so pre-launch test orders drop out. Caveat: raw SQL does not apply PostHog's filter-test-accounts, so internal/test orders show until real traffic dominates. Decision rule: surcharge wins if its `contribution_per_visitor` >= control's; equivalently, single-unit conversion drop < ~17%.

**Metric fix + token check 2026-07-14.** Caught before launch: experiment `383527`'s primary metric was `mean(sum(order_value))` ("Revenue per exposed") — but `order_value` INCLUDES the $5.99 surcharge, so it would mechanically inflate the surcharge arm and rig the result (exactly what the brief forbade). Repointed primary to **`mean(sum(subtotal))` "Subtotal per exposed"** and added three secondaries: Purchase conversion (funnel), Units per exposed (`item_count`), Shipping collected per exposed (`shipping_amount`). Experiment left in `draft`. Token check via `read-data-schema` on 480206: the `purchase` event there already carries `subtotal`/`shipping_amount`/`item_count`/`shipping_variant`, which means production's webhook is on 480206 with the new code (and since client+server share one token, the client flag reads are 480206 too). Launch is gated only on Matt's final confirm of the Vercel Production env, then `experiment-launch 383527`.

**Live test — surcharge charge CONFIRMED 2026-07-13.** Committed to `staging` (`4486d53`), pushed by Matt, Vercel deployed. Delivery customization activated. Function repo initial commit `9a84594` (branch `main`, no remote yet). First checkout test showed Free on a surcharge single = the Function ran and hid $5.99 because the cart's `_shipping_variant` was not `surcharge`. **Root cause was the test procedure, not code:** (a) a persisted cart freezes `_shipping_variant` at its original cartCreate and never re-stamps, and (b) `posthog.featureFlags.override()` does NOT survive `location.reload()`, so overriding-then-reloading stamped `control`. Correct manual-test recipe: `localStorage.clear()` + reload (re-accept age gate) → set the override → verify `getFeatureFlag` prints the arm → add to cart WITHOUT reloading (fresh cartCreate stamps the arm) → checkout. With that, a surcharge single now shows **$5.99** at checkout. Note this gotcha is manual-override-only; when the experiment is live the bucketed variant loads on first page load and stamps correctly with no reload dance.
---

### Rebate landing page — "Show It Off, Get $5 Off" (`/show-it-off`) (2026-07-17)

New campaign landing page for the $5 post-and-share rebate. A customer posts their Litsaber lit up on TikTok/Instagram (tagged `@getlitsaber` + `#Litsaber`), submits the form with their order number + post link, and gets $5 refunded to their original payment method. Figma: desktop `4472:668`, mobile `4476:1065`. Distinct offer from the $10 `WELCOME` promo — do not conflate.

**4-step delivery plan (Matt's framing).** (1) front-end, (2) HubSpot submission + success toast, (3) PostHog instrumentation, (4) ops reporting (pending/approved/complete) + confirmation email.

**Step 1 — front-end ✅ (2026-07-17).** Route `app/show-it-off/page.tsx`. Components in `components/rebate/`: `RebateHero`, `HowItWorks` (4 numbered steps left + `RebateForm` right, mirrors the wholesale two-column CTA layout), `RebateForm`, `RebateFaq` (plus-icon accordion, no numbers), `RebatePageTracker`. Copy/options in `rebate.content.ts`. Reused wholesale conventions verbatim (tokens, FIELD_BASE, motion EASE, pink CTA). Verified at mobile + desktop, full DOM renders, no runtime errors (the transient `NotFoundErrorBoundary` console lines were stale Fast-Refresh-full-reload buffer entries, not live — server log was clean 200s; only 404s were the local-dev Blob images).
- **Brand-voice fix:** Figma step /04 copy ended "That's all you need to do!" (banned exclamation) → rewritten to "That's all there is to it."
- **Mobile "Festival Drop List" section is FREE** — it's the global `EmailSignupBanner`, which `EmailSignupBannerGuard` already renders on every route except `/` and `/policies/*`. Nothing to build; it appears on `/show-it-off` automatically (desktop too, consistent with wholesale/contact).
- **Hero image:** reused `mediaUrl("home/rave.jpg")` (Figma layer was literally `raves_where_it_lives`). Renders blank in local dev (no `NEXT_PUBLIC_MEDIA_BASE_URL`); resolves on Vercel.
- **Design-fidelity pass (2026-07-17, Matt's Figma review):** (1) hero background is `linear-gradient(180deg,#000000 0%,#150C2D 100%)` (was a radial glow); (2) full-width horizontal cyan divider at the hero→section-2 boundary — `linear-gradient(90deg,#150C2D,#00E5FF 48%,#150C2D)`, `h-[2px]`, rendered as the last child of the hero section so it spans edge-to-edge (corrected from an earlier misread that placed it vertically in the gutter); (3) blurred ellipse behind the form in section 2 — 600×600, `#4B2F81` @ 50% opacity, `filter: blur(300px)`, top 238 / right −30; (4) step /04 uses `#EC5793` for its box stroke AND the `/04` number (other steps stay cyan); (5) mobile hero stacks image BELOW the copy+button (`flex-col`, was `flex-col-reverse`); (6) `**bold**` emphasis in the step bodies now renders via a `renderBold` splitter in `HowItWorks` (brighter/semibold white).
- **Popups suppressed on the page (2026-07-17):** added `/show-it-off` to `isSuppressedRoute()` in `lib/hooks/usePromoPopup.ts` so the floating $10 promo popup does not fire on this campaign page. Toasts (form success) intentionally stay.
- **Age gate suppressed on `/show-it-off` (2026-07-17, Matt's call).** Added `/show-it-off` alongside `/activate` in the early-return in `AgeGateModal.tsx`. Rationale + precedent: `/activate` already skips the gate because it's reached by post-purchase customers via the QR on their box; the rebate page is the SAME audience/entry — Matt confirmed the rebate URL only lives on the box QR (not shared publicly), so every visitor is a completed purchaser already 21+ verified at checkout. Same trust model as `/activate`, no wider exposure. The gate still protects every other route (navigating from here to /shop etc. still gates if no cookie).
- **Two more tweaks (2026-07-17):** form name fields reordered to First Name / Last Name (was Last/First); added a second full-width cyan divider (same 90deg gradient) between section 2 and section 3, appended as the last child of the HowItWorks section.

**Step 2 — HubSpot submission ✅ COMPLETE + live-verified (2026-07-17).** `app/api/rebate/route.ts` cloned from `app/api/wholesale/route.ts` (rate-limit → honeypot → Turnstile → v3 submit). Form: portal `244547358`, form `44b281f3-f679-4531-967b-9d9a70062d08` (region na2, Matt-created 2026-07-17). `firstname`/`lastname`/`email` are standard props. The 3 CUSTOM contact-property internal names — **CONFIRMED by Matt**: Order # = `order_number`, Platform = `social_media_platform`, Post URL = `add_link` (env-overridable via `HUBSPOT_REBATE_ORDER_FIELD` / `HUBSPOT_REBATE_PLATFORM_FIELD` / `HUBSPOT_REBATE_POST_URL_FIELD`). ⚠️ A wrong internal name 400s the WHOLE v3 submit. **Live end-to-end submit returned `{ok:true}` / HubSpot 200** — a test contact `rebate.test@getlitsaber.com` was created (delete it in HubSpot). Validation branches tested (missing field → 400, honeypot → silent ok). Env in `.env.example`. This is a NEW embed-type form, so its field defs are not publicly fetchable (v2/v3 form-def endpoints reject it).

**Step 3 — PostHog instrumentation ✅ (2026-07-17).** Added typed events to `lib/analytics/events.ts`: `rebate_page_viewed` (`{source}`), `rebate_form_started` (`{}`), `rebate_form_submitted`, `rebate_submit_error` (`{reason, source}`). `RebatePageTracker` fires page-view once/session via `trackWhenReady` (sessionStorage guard `litsaber_rebate_viewed`). Form fires started on first interaction (`startedRef`), submitted on success (after `identifyByEmail`), error on failure. Funnel = viewed → started → submitted. Events only fire when `NEXT_PUBLIC_POSTHOG_TOKEN` is set (no-op locally).
- **`rebate_form_submitted` enriched (2026-07-17):** now carries the full submission — `{first_name, last_name, email, order_number, platform, post_url, source}` — plus `identifyByEmail(email)` so PostHog stitches the person.
- **`rebate_refund_granted` (server-side, NEW):** fired from the refunds webhook (see Step 4) so PostHog can report total rebates granted (event count) and total value (`sum(refund_amount)`). Not in the client `EVENTS` registry — it's a server event via `posthog-node`, same pattern as the `purchase` event in `orders/route.ts` (raw string name).

**Step 4 — ops reporting + confirmation email (DECIDED 2026-07-17; HubSpot config, no repo code).** Both choices locked by Matt:
- **Status tracking = HubSpot Tickets pipeline.** Stages **Pending → Complete**, plus a **Rejected** stage. (The "Approved" stage was DROPPED 2026-07-17 — approving and refunding happen in one motion, so it added a step with no distinct customer message.) One ticket per submission, opened by a HubSpot workflow on form submission (associate to contact; carry order #, platform, post URL). Ops flow: review the post → if valid, issue the $5 refund in Shopify and move to Complete; if invalid, move to Rejected. "Complete" = the Shopify refund is actually issued.
- **Emails (3, all HubSpot; copy in `docs/rebate-confirmation-email.md`, BRAND.md-compliant):** Email B = submission acknowledgment (HubSpot form follow-up email, immediate). Email A = "$5 refunded" on **ticket → Complete** (workflow). Email C = "could not verify" rejection — sent MANUALLY as a saved template with a fill-in `[REASON]` (reviewed one at a time; reason snippets in the doc), since there's no review agent to auto-render a verdict. Optional later: semi-automate C via a "rejection reason" dropdown property + workflow on ticket → Rejected.
- **Rebate Tickets pipeline ID = `2430290680`** (Matt, 2026-07-17).
- **The refund→email bridge (the open design question).** Completion trigger = Matt refunds the $5 on the Shopify order. HubSpot cannot *hear* a Shopify refund on its own — something must tell HubSpot by moving the ticket to Complete; the email then fires off the stage change. Two paths:
  - **v1 (now, ZERO code):** Matt refunds in Shopify → manually drags the rebate ticket to **Complete** in pipeline 2430290680 → a HubSpot workflow (enrollment: "ticket entered stage Complete") sends the "$5 sent" email. Pragmatic at launch volume. The email's trigger is the HubSpot stage change, which Matt performs alongside the refund.
  - **v2 (later, automated ticket-move):** register a Shopify **`refunds/create`** webhook → match the rebate ticket by order number/email → move it to Complete via the HubSpot CRM API (`PATCH /crm/v3/objects/tickets/{id}`, `hs_pipeline_stage`=Complete stage id). Same workflow fires the email. **Needs a NEW HubSpot private-app token with `tickets` write scope — none exists in the codebase today** (the site only uses HubSpot's public form-submit endpoint). Also needs the Complete stage id. NOT yet built (this is the HubSpot-side automation of the manual drag).
- **Refunds webhook + `rebate_refund_granted` event ✅ built (2026-07-17).** `app/api/webhooks/refunds/route.ts` — HMAC-verified (`SHOPIFY_WEBHOOK_SECRET`, cloned from `orders/route.ts`), listens on Shopify topic **`refunds/create`**. Treats a refund as a rebate payout when its **note contains "rebate"** (preferred, explicit) OR its amount equals **$5.00** (`REBATE_AMOUNT`, catches un-noted refunds but also any unrelated exactly-$5 refund — note it to be safe). Enriches via `getOrderByShopifyId` (new Supabase getter) to recover the stitched `distinct_id` + email from the mirrored order, then fires server-side PostHog `rebate_refund_granted` `{order_id, order_number, refund_amount, currency, matched_by, email, source}`. ⚠️ **Ops must register the `refunds/create` webhook in Shopify → `/api/webhooks/refunds`** (the `orders/create` one is already registered; this is a separate topic). This event is independent of the HubSpot ticket move — it only powers the PostHog rebate-count + total-value reporting Matt asked for.
- **Email copy ✅ drafted** in `docs/rebate-confirmation-email.md` (Email A = "$5 on the way" on ticket→Complete; Email B = optional submission acknowledgment). Brand-voice compliant.
- **Build owner:** HubSpot pipeline/workflow config by Matt in-portal. v2 HubSpot ticket-move webhook is repo code (build when requested; blocked on the HubSpot private-app token + Complete stage id).

**Also (2026-07-17): write-path reversed.** CLAUDE.md updated — Claude Code is now the primary write path, Bolt secondary (was "Bolt is the single write path, 2026-05-23"). The "only one tool writes at a time" invariant is unchanged.

---

### Affiliate landing page (`/affiliates`) (2026-08-09)

Recruitment page for the online affiliate program. Built from a supplied UI kit (`~/Desktop/ui_kits/affiliates`, a standalone React/JSX prototype with its own mini design system). Marketing only, no form: every CTA hands off to **GoAffPro**, which owns accounts, links, codes and payouts. Signup `https://affiliate-litsaber.goaffpro.com/create-account`, login `https://affiliate-litsaber.goaffpro.com/login`. Note the kit's JSX had the older host `litsaber.goaffpro.com`; Matt's URLs (the `affiliate-` subdomain) are the ones shipped.

**Structure.** `app/affiliates/page.tsx` + `components/affiliates/`: `AffiliatesHero`, `AffiliateEarnings` (3 stat cards), `ConversationStarter` (image band), `SampleKit` (pitch + 4-step milestone ladder), `WhoItsFor` (fit / not-a-fit cards), `ProgramTerms` (definition list + lifestyle frame), `AffiliatesFaq` (plus-icon accordion), `AffiliatesCta`, plus `AffiliateCta` (shared pink/outline link button), `AffiliatesAtmosphere` (glow field) and `affiliates.content.ts` for all copy. Follows the wholesale/rebate conventions: content file, `EASE = [0.16,1,0.3,1]`, `useReducedMotion`, `max-w-content px-content`.

**Palette drift resolved toward the token system.** The kit shipped its own page-scoped values (`#050510` bg, `#0A0A1A` card, `#1E1E2E` hairline, `#8A8A99` muted) that sit a shade darker and less purple than v0.3.0. Per the CLAUDE.md precedence rule (tokens beat any incoming design source), the page uses `background-primary` / `surface-card` / `border-pill` / `text-muted` instead, so it reads as the same site rather than a fork. Only the FAQ band, the final-CTA radial and the three glow pools carry literal values.

**Kit primitives that do not exist in this repo.** The JSX imported `Button`, `EyebrowLabel`, `SectionStarfield`, `FilmGrain`, `GlowOrb` from a prototype-only bundle. No equivalents here, so: CTAs became a small local `AffiliateCta`, and the starfield/grain/orb layer became `AffiliatesAtmosphere` — three CSS radial gradients rather than blurred solids or a canvas, since the blur filter would repaint on every scroll frame for no visual gain.

**Kit placeholders replaced with real brand-library shots** (the kit's README flagged all three as needing real photography). `home/litsaber-festival.jpg` for the 4:5 hero — it is literally the brief's ask, device glowing cyan held in one hand against a near-black crowd. `home/rave.jpg` for the conversation-starter band (group mid-laugh, device lit). `home/house_party.jpg` for the terms column (the magenta-lit frame the kit asked for). No new uploads needed.

**Dead link avoided.** The kit's "what this isn't" card linked `/ambassadors`, which does not exist in the site map. That line now points at `/contact` instead; `/wholesale` was kept as-is.

**Verification friction worth remembering.** Local dev has no `NEXT_PUBLIC_MEDIA_BASE_URL` in `.env.local` (only `BLOB_STORE_ID` + `BLOB_READ_WRITE_TOKEN`), so every Blob asset 404s site-wide, logo and footer included — not a page bug, but it makes visual checks useless until the var is exported for the dev process. Separately, when the Browser pane is hidden the tab reports `document.visibilityState === "hidden"`, rAF stops, and every framer-motion entry animation freezes at `opacity: 0` — the page looks blank and screenshots come back empty while the DOM is perfectly fine. Diagnose with `visibilityState` before hunting for a CSS bug. Verified instead via computed grid columns (single-column at 375, 1fr+400px / 3-col / 2-col at 1440, no horizontal overflow), `get_page_text`, image `naturalWidth`, and a clean production build (`/affiliates` 8.31 kB, 151 kB first load).

**Vertical-rhythm pass (2026-08-09, Matt's review of the first render).** Three fixes, all alignment: (1) hero top padding 190 → 130px, since it only needs to clear the 90px fixed navbar and 190 left the block bottom-weighted; (2) the getting-started grid gained `lg:items-center` so the four-step ladder centers against the pitch column instead of top-aligning; (3) the terms grid gained `lg:items-stretch` and the image dropped its fixed `lg:h-[470px]` for `lg:h-auto`, so the photo now matches the terms table's height exactly (both 547px) rather than guessing at it. The image is `next/image` with `fill`, so the stretched grid row supplies the height and nothing collapses.

**Real affiliate photography landed (2026-08-09).** Matt uploaded three purpose-shot images under a new `images/affiliate/` Blob prefix, replacing the brand-library stand-ins: `hero-shot-blue.jpg` (630×942, device held toward camera, cyan), `conversation-starter.jpg` (1925×869, crowd with Litsabers raised), `litsaber-hand-fushcia.jpg` (604×517, magenta in hand). Note the Blob filename misspells "fuchsia" as `fushcia` — matched verbatim in `affiliates.content.ts` with a comment, since renaming the asset would 404 the page. Framing adjusted to the new sources: the conversation band moved from a fixed `lg:h-[400px]` to `lg:aspect-[16/7]`, which is within a hair of the source's own 2.215:1 so the shot lands essentially uncropped (was cropping ~30%); both below-fold images dropped their tuned `object-[50%_x%]` for plain `object-center`, since the new crops are shallow enough not to need nudging.

**Open:** the commercial terms all came from the supplied brief (20% commission, 30-day window, $50 fast-start bonus, $20 sample credited back, $25 minimum, PayPal, monthly by the 5th). They are copy on the page but contracts in GoAffPro — the portal's actual config has not been checked against them. Also unlinked: `/affiliates` is not in the navbar or footer yet.

---

### Conversion review: the buy button was never broken (2026-10-05)

Three weekly agent reports (W38–W40) all read "product views, zero adds" and blamed a variant- or stock-conditional add failure. For four weeks running the agent's goal was the same manual add matrix, and nobody ran it. This session ran it on the live site with PostHog capture opted out: all five quantity tiers added at the exact Shopify ladder ($49.99 / $89.99 / $119.99 / $149.99 / $179.99), and Buy Now reached checkout. No code had shipped since Aug 12, and adds happened in August with the same code. At ~8 product viewers a week, four zero-add weeks happen about 1 time in 5 even at a healthy 5% add rate. **Small-n zeros are not a defect signal.** The agent should not grade below ~30 viewers.

**The real leak was reach.** A session-level query (Aug 24 to Oct 5) showed 113 of 151 sessions start on `/`, and **1** clicked through to the PDP. Only 19 scrolled to the embedded buy section, which sits behind nine `LazyMount` sections (~13,200px on a phone). The hero's "Get yours" was an outline button, and its framer-motion reveal SSR'd it at `opacity: 0`, so on a phone it stayed invisible until hydration.

**Other findings:** `/product/litsaber` (old WordPress PDP, still in social links) and `/products/litsaber-og` (Shopify checkout's back-to-store link) both 404'd. The promo popup went full screen 12s into the first page (2 signups from 68 views). 18 of 45 PDP dead clicks hit gallery videos that autoplayed 10–12MB clips on selection. All 19 orders since June came from warm channels (HubSpot email, referral, direct); the last was Aug 21.

**A wrong turn worth remembering.** The live popup showed a visible Cloudflare "Verify you are human" box, and it looked like a CAPTCHA gate killing signups. But `WaitlistForm` already renders Turnstile with `appearance="interaction-only"`. The checkbox was Cloudflare challenging the *automated test browser*. Check the widget config before blaming the widget.

**Shipped as PRs #62–#65:** legacy URL redirects; homepage `QuickBuyStrip` + filled, non-animated hero CTA + linked spec pills + `cta_clicked` event; PDP mobile `StickyBuyBar`; popup gated to the 2nd page, off `/shop`, as a non-modal mobile bottom sheet; gallery clips wait for a tap and show a loading state until `playing`. A PostHog "Buy-path reach" dashboard tracks homepage → buy surface → add.

**Verification gotcha (again):** with the Browser pane hidden, IntersectionObserver callbacks don't fire, so the sticky bar looked permanently hidden. A screenshot forces a render and the observer catches up. Same family as the frozen framer-motion note under Affiliates.

---

### Shipping locked, failed adds surfaced, weekly agent retuned (2026-10-05)

**Shipping.** Matt's call: charge shipping on a single unit. The surcharge A/B (experiment `383527`) had run since Jul 14 on about a dozen orders and could never read, so it was ended in PostHog with `surcharge` shipped at 100% (conclusion: inconclusive, business decision). In code the flag read was removed entirely (#67). Every cart now stamps `_shipping_variant=surcharge`, which the existing Shopify Function already charges $5.99 on singles, so **no Function redeploy was needed**. Carts frozen as `control` during the test are re-stamped on hydrate. The PDP trust line said "FREE US SHIPPING" while half of singles paid $5.99; it now reads "FREE US SHIPPING ON 2+".

**Failed adds were invisible (#68).** `addItem` caught Shopify errors but restored the *post*-optimistic items, so the line stayed in the drawer, and every caller fired `cart_add_to_cart` anyway. Proof it was real: local dev has no `NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN`, so every local add had been failing while the drawer looked fine. That also means earlier local "verifications" of cart flows only exercised display state. `addItem` now returns `added | capped | failed`, rolls back to a pre-add snapshot, retries once with a fresh `cartCreate` when the persisted cart is dead, and callers show a toast and fire `cart_add_failed`. The same PR removed the July warehouse notice and fixed tier savings to the cent ($29.98, not $29.99).

**Weekly agent (n8n `YAuS2fAQiJBWE67K`).** Why it kept saying "the button is broken": (1) no sample-size sense; (2) no view of homepage reach; (3) its prompt said the site was "separate desktop and mobile components" ("both builds"); (4) the scorecard silently read `b.metric` while benchmarks store `metric_key`, so every line was null and "calibration" for months. Fixes: five new insights pinned to the Conversion dashboard it already reads (`buy_path_reach`, `cta_clicks`, `cart_add_failures`, `off_route_pageviews`, `purchases_by_channel_12w`), a precomputed `sample_guard` (product viewers, gradeable at 30+, chance of zero adds at 5%), `recent_learning_goals` so it stops reissuing the same goal, the alias map for the scorecard, and prompt rules for all of it, plus MSRP $49.99 and a site change log. Verified with a pinned test run (no email, no writes), then published.

**Target reset.** `litsaber_targets` row 2 (2,866 units by Sep 30) set inactive; new active row: by 2026-11-30, 50% of homepage sessions reach a buy surface (baseline 34%) and 2 paid orders a week. Matt can edit the row directly.

### The SDK fix that never shipped, and the build that depended on Google (2026-10-06)

**SDK Health still said 1.409.0.** The PostHog bump (#61) had merged into `staging`, and `staging` was never promoted, so production kept the old SDK and the warning came back the next day. PostHog reads the version off production events, so a fix only counts once it is on `main`. Re-applied on a branch off main (#75, posthog-js 1.438.1, posthog-node 5.55.0, lockfile regenerated as v6.0 with pnpm 8).

**Then the build failed, in `next/font`, not PostHog.** `Cannot read properties of null (reading '1')` at the Google Fonts loader: a regex that expects the downloaded font URL to end in `.woff2` got a bad response from Google on the Vercel build machine. It looked like the bump caused it (both failures landed on bump commits), so the exact commit was built locally with the exact lockfile: clean. A retry fixed it, same as `staging` the day before. Two failures in two days is a pattern, not luck, and it could just as easily hit a production deploy. Fix: self-host Monoton, Orbitron, Inter and Space Mono in `public/fonts/` through `next/font/local`, same as Stellar. Orbitron and Inter are variable fonts; the one file is declared at 400 and 700, mirroring Google's CSS, so in-between weights keep snapping instead of rendering new weights. Same CSS variables, same rendering, zero build-time network calls for fonts.

---

### Spec pills relabelled; materials confirmed (2026-10-06)

Matt set the six pill labels: 41 ADDRESSABLE LEDS · 10 SELECTABLE COLORS · 3 INTERACTIVE MODES / 800 MAH BATTERY · ALUMINUM + BRASS BUILD · WARRANTY INCLUDED. The first brief said "ALUMINUM + STEEL"; Matt then confirmed the materials are **aluminum, brass, plastic and silicone (no steel)**, so steel was taken back out before merge. Comparison table rows follow ("Addressable LEDs", "Selectable colors", "Interactive modes", Build "Aluminum + brass"). Tech Specs now lists the confirmed materials verbatim instead of "Aluminum body, brass internals", which contradicted the FAQ's "polycarbonate body". "NeoPixel" is now a banned word in `storefront-copy.test.ts` (it immediately caught a code comment that named it).

**Layout catch.** The longer labels broke the hero at a true 375px: the mobile hero laid three pills per row, and a pill's floor is its longest word ("ADDRESSABLE" ~130px with padding), so the row ran from -25px to 400px and widened the page to 420px. The `mobile` viewport preset hid it (it reports 420 wide); a custom 375×812 exposed it. Mobile hero is now 2 columns (3 from `sm`), desktop hero a 3×2 grid (one row of six gave 142px pills, labels need up to 242px). Measured at 375 / 768 / 1024 / 1440: no overflow, one line at 1024+ on both the hero and PDP.

---

### Blob read-write token retired for OIDC (2026-10-06)

Vercel flagged `BLOB_READ_WRITE_TOKEN` (a "readable secret") for revocation now that the project has OIDC. The audit was shorter than expected: the storefront never calls the Blob SDK at all. Every image and video is a public URL built by `lib/media.ts`, so the token was only ever used by `scripts/migrate-media.ts`, the one-off ADR-007 upload. No GitHub Actions exist and the repo has no Actions secrets.

The catch was the SDK. `@vercel/blob` 0.27.3 has no OIDC path; it reads `BLOB_READ_WRITE_TOKEN` or throws. OIDC landed in 2.4.0 and the expired-token refresh in 2.5.0, so it went to ^2.8.1 (lockfile kept at v6.0 via pnpm 8). The two majors in between were safe here: 1.0 made `addRandomSuffix` default false and overwrites opt-in, and the script already passed both explicitly; 2.0 only changed client-upload callbacks, which we don't use.

**The subtle part is the fallback order.** 2.8.1 tries OIDC first (`VERCEL_OIDC_TOKEN` + `BLOB_STORE_ID`), but if the OIDC token is missing or expired it quietly falls back to `BLOB_READ_WRITE_TOKEN`. A stale `.env.local` would keep "working" on the old token until the day it is revoked, then fail with a generic "no credentials" error. The script now deletes any `BLOB_READ_WRITE_TOKEN` from its environment and checks the pulled JWT's `exp` before uploading, so an expired pull says "re-run `vercel env pull`" instead.


### Pinch to zoom on the PDP gallery (2026-10-31)

Shopper feedback: on a phone, pinching the gallery photo did nothing. You had to tap to open the lightbox, then tap again for a fixed 2.5x. The cause was one CSS line. The viewer carries `touch-action: pan-y` so one finger can still scroll the page while horizontal moves become our swipe, and `pan-y` silently excludes `pinch-zoom`. The browser was told not to pinch, and no code handled two fingers, so the gesture just vanished.

Now a pinch on the gallery photo zooms it in place under the fingers. Let go above 1.15x and the lightbox opens already zoomed on that spot; let go near 1x and it springs back. Tap still opens the lightbox, and the lightbox itself now pinches anywhere up to 4x on top of its tap toggle.

**The math stayed in the existing model.** The lightbox zooms with `transform-origin` + `scale`, and re-anchoring the origin mid-zoom normally makes the photo jump. Since a photo point p sits on screen at s·p + (1 - s)·O, solving for the origin that keeps the pinched point under the fingers' midpoint gives O = (mid - s·p) / (1 - s). That single formula zooms about the fingers and pans with them, from 1x or from an existing zoom, so no transform refactor was needed. The gallery-to-lightbox handoff maps the origin as a point on the photo (object-cover in the gallery, object-contain in the lightbox) and rescales so the photo looks about as large as it did under the fingers. The pinch also blocks the browser's own scroll and Safari's page zoom (non-passive `touchmove`, `gesturestart`), and a second finger cancels any swipe in progress, so a pinch never changes the slide.

---

### HubSpot blog at /blog through the middleware (2026-10-24)

The blog for the AEO push is hosted in HubSpot but served at www.getlitsaber.com/blog (ADR-010). The first attempt nearly took the storefront down: HubSpot's standard "connect a domain" flow wanted to replace the www CNAME and apex A record (both Vercel) and warned it couldn't be undone. Matt stopped at that screen. The right path is HubSpot's reverse-proxy mode (CDN switch off), which only adds two verification records and leaves traffic on Vercel.

**The matcher catch.** The existing middleware matcher skips anything ending in an image, CSS or JS extension, which would have left HubSpot's blog images and theme files 404ing on our domain while the HTML loaded fine. HubSpot paths get their own matcher entries, and the proxy branch runs before the maintenance-mode check.

**Superseded the same night (ADR-011).** The proxied pages rendered in HubSpot's default theme with no Navbar, Footer, cart or age gate. Rather than copy the header and footer into a HubSpot template (a dead second copy that drifts), the storefront now pulls posts from the HubSpot API and renders /blog inside the real layout, which also closed the age-gate gap for free. Two gotchas on the way: HubSpot's verify screen suggested `getlitsaber.com` for `X-HS-Public-Host`, which passes `/_hcms/status` but 404s every real page; it must be the connected `www.getlitsaber.com`. And HubSpot's post slugs include the blog path (`blog/my-post`), so the site strips it.


### The "empty" full-screen viewer was a slow photo, not a broken one (2026-10-31)

The W43 weekly report flagged sessions where shoppers opened the full-screen photo, saw nothing, and clicked at it before leaving. The agent proposed removing the viewer. It wasn't broken: the lightbox asks for a much larger copy of the photo (sized for 2.5x zoom), and on a phone connection that takes a couple of seconds, during which the overlay sat solid black with no spinner. The fix keeps the viewer and shows the gallery-size copy underneath, which is already cached because the gallery (or its neighbour preloads) asked for the same file with the same `sizes`, so it paints instantly and the sharp copy swaps in when it lands. Same week: the old WordPress gift-guide URL was 404ing, and the post had already moved to the HubSpot blog under the same slug, so it now redirects there instead of to the PDP the agent suggested.


### PageSpeed: the hero video that loaded before anyone saw it (2026-10-31)

PageSpeed had the homepage at 70 on mobile with a 9.1s LCP, and a 10MB desktop page. Two causes, both invisible from the code alone. First, the hero video is `<video autoPlay preload="metadata">`, and `autoPlay` overrides `preload`: the 3.8MB clip downloaded the moment the element existed. On a phone it sits below the headline and buttons, yet it was competing for a slow-4G connection with the hero photo, the LCP element. Second, `ResponsiveMount` renders the mobile tree on first paint and swaps to the desktop tree after hydration (to avoid mounting both, the earlier iOS crash fix). Each tree has its own `<video>`, so desktop started the clip twice, which PageSpeed counted as 3.8MB twice.

Fix: the clip now mounts only after the window `load` event and when it is near the viewport (`useNearViewportAfterLoad`), over an optimized `next/image` of its still frame. Waiting for `load` also outlasts the mobile-to-desktop swap, so one tree, one download. The hero and Be Seen photos went through `ResponsiveImage`, which pointed a `<picture>` at the original Blob JPGs; it now runs both sources through `getImageProps`, so they ship as AVIF/WebP at screen width (the 358KB phone hero and 767KB desktop hero were PageSpeed's top image savings). PostHog's survey bundle (36KB, no surveys run) is off.

### PageSpeed round four: the frames come once a second (2026-11-01)

After #112, PageSpeed mobile showed LCP 3.1s. Locally, two of three Lighthouse
runs still paint nothing until about 2.5s, while the page has finished loading
by 0.5 to 0.6s. The trace pins it down further than round three did. The page
is laid out at 0.47s, and the renderer's main frame starts at 0.54s, ~1.47s and
~2.49s: roughly one frame per second. Across all threads only ~300ms of work
happens in the 1.9s gap. That is Chrome throttling the renderer's frame rate,
not the page being slow.

We tested the one page-side suspect that touches the compositor, the age
gate's full-screen `backdrop-filter: blur(12px)` over the hero photo, by
removing it on a preview build. It still stalled exactly like production (both
paint at about 2.5s), so we put the blur back. Without it, the headline behind
the gate also read through and competed with the gate text.

The only change kept was removing the PostHog preconnect, now unused because
PostHog starts after the page settles. Real-user mobile LCP p75 stays at about
2.0s (PostHog `$web_vitals`). Lesson: when a lab trace shows idle threads and
evenly spaced ~1s frames, stop changing page code. The cause is the lab
browser's frame scheduling.

### PageSpeed round three: a blank screen with nothing running (2026-11-01)

Mobile PageSpeed reported LCP 4.9s and Speed Index 4.9s, yet the hero photo had finished downloading by about 0.5s; the rest was "render delay." Local Lighthouse runs reproduced it about half the time. In those traces every request was done by 0.8s, the main thread sat idle, and the renderer's compositor kept asking for frames that never came, so the screen stayed white until about 2.5s. The build from before the last round showed the same thing, so did example.com once, and a local production build never did (6 of 6 runs). That points at the lab browser at least as much as at the page. Real users don't see it: PostHog's field data for the homepage over 14 days shows a mobile LCP of 2.0s at p75 (small sample).

The stall still costs score, because Lantern charges everything requested before the observed paint to LCP. So the fix moved what we control out of that window. PostHog (107KB) and its session recorder (66KB) now start after load plus two drawn animation frames (which can't run while the page isn't rendering), or at the first interaction, and `track()` queues events instead of dropping them. In stalled runs the preview's simulated LCP fell from about 7.1s to 5.3s. The hero copy was also SSR'd at opacity 0 by framer-motion's `initial="hidden"`, invisible until hydration, so the hero lost its entrance animation. The 14KB render-blocking stylesheet stays: Next 14's App Router can't inline CSS (`optimizeCss` is Pages Router only).

### PageSpeed round two: a hero that waited for React, and a JPEG cut at 512KB (2026-10-31)

After the first pass, mobile scored 97 and desktop only 85, the reverse of what you'd expect. Desktop's LCP breakdown showed the hero photo waiting 1.1s to paint after it had downloaded. The cause was `ResponsiveMount` again: it server-renders the mobile hero and swaps in the desktop one after hydration, so on desktop the LCP element was a brand-new `<img>` that could only paint once React had run. The hero now server-renders both variants and CSS shows one. That's the only section where this is safe: the hidden copy's photo is the same `<picture>` URL, its lazy poster is never fetched under `display:none`, and its video never mounts because a hidden element never intersects.

Also: posthog-js (105KB compressed, the largest script on every page) is now imported after first paint instead of at module load, with `lib/analytics/posthogClient.ts` handing the instance to `track()`. The footer logo lost `priority`, which had it competing with the hero at high priority. The PostHog host gets a preconnect. On phones the hero video waits until its zone is actually on screen (it started 60px below the fold, inside the old 200px margin).

Dead end worth remembering: preloading the hero's two `<picture>` sources from `<head>` with `ReactDOM.preload({ media })`. The React build bundled with Next 14.2 silently drops `media`, so every screen would have fetched both files, and a hand-written `<link rel="preload">` is not hoisted into `<head>` there either.

The "Be Seen" photo PageSpeed flagged (512KB, "use a modern format") was a different bug. `litsaber-festival.jpg` on Blob is exactly 524,288 bytes with no JPEG end marker. A Bolt commit in May (`5f473dc6`) truncated 19 images to power-of-two sizes, and this is the one that was never re-uploaded intact. Vercel's optimizer can't decode it, so it serves the raw file instead of WebP. The intact original is in git at `8c87e3e4`.

### The sitemap that didn't exist (2026-10-31)

The replatformed site had no sitemap and no robots.txt at all: `/sitemap.xml` 404'd, so Google only knew the new build through links and the old WordPress URLs. Now `app/sitemap.ts` and `app/robots.ts` build both from `lib/seo/sitemap.ts`. Decisions worth keeping:

- **Every URL is www** (`https://www.getlitsaber.com`), the host the apex redirects to, matching the blog canonicals.
- **No fake lastmod.** Static pages have no trustworthy edit date, and a lastmod that changes on every deploy teaches Google to ignore it, so they carry none. Policies use their effective date; blog posts use HubSpot's `updated`; `/blog` uses its newest post.
- **Blog posts are live from HubSpot** (rebuilt hourly), so a new post is listed without a code change. Drafts, duplicate slugs and redirects (`/policies`, `/policies/shipping`, `/policies/refunds` all redirect to `/policies/shipping-returns`) stay out.
- **A test walks `app/`** and fails when a page is neither in `STATIC_ROUTES` nor in `EXCLUDED_ROUTES` with a reason, so a new page can't silently miss the sitemap.
- `/cart` is now `noindex` (it is per-visitor) instead of blocked in robots, since a robots block would stop Google from seeing the noindex. robots.txt blocks only `/api/` and the debug `/shopify-check`.
- robots.txt and sitemap.xml skip maintenance mode in the middleware, so crawlers never get the maintenance page in their place.
- No image entries: Next 14.2's sitemap API has no `images` field (it arrived in 15), and the product photos are already discoverable on-page.

### PostHog SDK bump: 1.438.21 to 1.447.3 (2026-11-07)

PostHog's SDK Health page flagged the Web SDK as outdated: 1.438.21 had captured more than 20% of events in the last seven days, with 1.447.3 the latest release. The bump is routine but worth a note on how it is checked, since the site configures posthog-js unusually (deferred import after the page settles, `before_send` filters, `capture_pageview: "history_change"`, `internal_or_test_user_hostname`, `disable_surveys`). All of those are typed options, so `tsc --noEmit` is the real compatibility check: a renamed or removed option fails the build rather than silently doing nothing. posthog-node moved 5.57.1 to 5.63.1 in the same commit so the server-side webhook mirror stays on a current client. tsc, vitest (364 tests), lint and `next build` all pass. The version PostHog reports lags a deploy by however long old tabs stay open, so the dashboard keeps showing 1.438.21 for a while after this ships.

---

### Meta Pixel for the ad launch (2026-11-15)

Meta ads start Wednesday 2026-11-18, so the storefront got its own Meta Pixel
("Litsaber OG", id in `NEXT_PUBLIC_META_PIXEL_ID`) alongside PostHog, which
is untouched. Four standard events, four call sites, one helper module
(`lib/metaPixel.ts`), every event carrying a UUID `eventID` so the same
events can later be sent through the Conversions API and deduplicated.
Purchase is deliberately not sent from the front end: Shopify's Facebook &
Instagram app sends it from checkout.

Three things worth remembering:

- **PageView once per navigation, not twice on load.** Meta's snippet
  normally fires PageView itself. Here the inline base code only runs
  `fbq('init')`; a small client component keyed on `usePathname()` sends every
  PageView, so the first load and each client-side route change fire exactly
  once. The pathname key also means Next's own `replaceState` on load is not
  a second view, the same trick PostHog's `history_change` relies on.
- **The snippet runs after hydration, so early effects queue.** `next/script`
  (afterInteractive) injects the base code in an effect, which can run after
  the product page's own effects. Rather than depend on React's effect
  order, ViewContent and the first PageView go through
  `whenMetaPixelReady()`, flushed from the Script's `onReady`. Same shape as
  `whenPosthogReady()`, for the same reason.
- **AddToCart is valued from Shopify's answer, not the PDP's quote.** The
  store's `addItem` now returns the units actually added (after the 5-unit
  cap) and what they cost from the line total the mutation returned, so a
  Black Friday price change in Shopify flows into the pixel with nothing to
  edit here.

- **Meta's library tracks SPA route changes itself, then drops yours.**
  Verified over the Chrome DevTools Protocol: fbevents.js hooks `pushState`
  and fires its own PageView on every client-side navigation (no `eid`), and
  separately sends a `track PageView` only once per document, silently
  dropping every later one. So a plain `fbq('track','PageView')` on route
  change never reaches Meta. Two switches fix it: `fbq.disablePushState =
  true` in the base code turns the automatic one off, and `trackSingle`
  (which the library does not deduplicate) carries ours, with its eventID, on
  every navigation. The capture that proved each step lives in the session
  scratchpad (`capture.mjs`): headless Chrome driven over CDP, logging every
  `facebook.com/tr` request body.
- **Headless Chrome sends nothing.** fbevents.js checks `navigator.webdriver`
  and `/HeadlessChrome/` in the user agent and then counts events without
  sending them, which looked exactly like a broken integration until the
  capture script set a normal user agent. The in-app browser pane hit the
  same wall after its first event.
- **React creates the noscript image.** With the `<img>` rendered as React
  children inside `<noscript>`, hydration created a real image on the client
  (a browser with JS parses noscript content as text, which React then
  "repairs"), and that fetch is a second, untagged PageView. The fallback is
  now a `dangerouslySetInnerHTML` string.

Attribution across the domain hop: `utm_*` and `fbclid` from the landing URL
are kept for 7 days (`lib/analytics/landingParams.ts`) and appended to every
checkout URL next to the affiliate `?discount=` code, through one
`buildCheckoutHref()` the drawer, cart page and Buy Now all use.

Open: `content_ids` is the numeric Shopify variant id. If the Meta catalog
synced by Shopify keys items as `shopify_US_<product>_<variant>`, change
`contentIdFor()` in `lib/metaPixel.ts`; it is the one place.

### Copy sweep for ad review (2026-11-15)

Meta and TikTok review the landing page as well as the ad, and the storefront
named concentrates (rosin, live resin, distillate, liquid diamonds), dispensaries,
vapor, clouds and smoke on most pages. A competitor running Meta ads to its main
domain (Smyle Labs) uses none of those words: "510", "cart", "battery",
"discreet". So the sweep replaced sector vocabulary with "510 battery", "cart",
heat levels and "thinner / thicker formulas", and swapped vapor imagery in copy
for breath and light ("Where light meets breath"). The three compliance
disclaimers keep "cannabis" on purpose. `storefront-copy.test.ts` now guards the
new vocabulary so it cannot drift back, with two exceptions it had to learn:
"smoke shops" is a retail channel and `icons/cloud.png` is a filename.

Two judgment calls flagged in the PR: the founder pull quote ("smoke a
glowstick?" became "light up a glowstick?") and Matt's compatibility statement
(concentrate names became "thin or thick"). A second domain for ad landing pages
was considered and set aside: the competitor evidence says the page content is
what gets reviewed, not the domain.

### Nav to Shop only, Tech hidden, age gate down, two new policies (2026-11-15)

Four owner decisions in one PR, all for the ad launch and the review that
comes with it:

- **Top nav is Shop only** (desktop and the mobile drawer). About moved to
  the footer, where it already was; Home is the logo. (Revised the same day:
  Matt asked for Home, Shop, Contact in that order once he saw the lone Shop
  link live, so both navs now carry the three.)
- **The Tech page is hidden for now.** A temporary redirect in
  `next.config.mjs` sends `/the-tech` to `/`, the hero spec pills and the
  blog's empty state point at the product page instead, and the sitemap
  lists it as excluded. The page's code stays so it can come back.
- **The age gate is gone.** The hard-wall modal, its head script, the cookie
  env vars, the UI-store state, the `age_gate_confirmed` event and the
  Playwright check script are all removed. The 21+ rule now lives on the new
  Age Policy page and in the Terms (the footer paragraph was removed the same
  day, once the Disclaimer and Age Policy pages carried it), and a purchase
  certifies age. PostHog funnels that started at `age_gate_confirmed` need a
  new first step.
- **Disclaimer and Age Policy pages** at `/policies/disclaimer` and
  `/policies/age-policy`, linked from the footer and the policy sub-nav,
  modeled on the coverage a competitor's pages have (as-is information,
  adults only, FTC material-connection disclosure, reviews, struck-through
  pricing, lithium battery handling, limitation of liability) but written in
  our words and our numbers. The pricing section explains the $49.99 MSRP
  anchor as a reference price, not a former price.

### FAQs rewritten around "aroma cartridges" (2026-11-15)

The homepage Common Questions and the Contact FAQ still read like a cannabis
accessory: "carts", "hits", "oil", "heater". A competitor running Meta ads
frames the same product as an aromatherapy device and never uses those words:
"aroma cartridges", "sessions", "temperature settings". Both FAQ sets, the
shared compatibility statement, the PDP spec accordion and the homepage
Under the Hood cards now use "aroma cartridge" or "cartridge" for the thing
that screws on, "draw" for what the user does, and "heating element" for what
the device does. The compliance line ("we do not distribute cannabis or any
oil") is unchanged.

The homepage set also grew from six questions to seven, borrowing two of the
competitor's most useful ones: "How do I use it?" (the button sequence, pulled
from the activation guide) and "What's in the box?" (from the PDP accordion,
no cable by design), plus "Can I use it without the lights?" for Stealth
Mode, which is the discretion question their shoppers ask.

### Footer paragraph out, sticky buy bar clearance (2026-11-15)

Two owner notes from a phone screenshot. The footer's compliance paragraph is
gone: the Disclaimer and Age Policy pages now say it, and the paragraph was
itself a cannabis signal on every page. And on the product page the mobile
sticky buy bar sat over the copyright line and the policy links. The bar now
toggles `has-sticky-buy` on `<body>` while it is showing, and the footer gets
bottom padding under 1024px when that class is present, so the last line
scrolls clear of the bar.

### Age rule to 18, and "cartridge-agnostic" retired (2026-11-15)

Owner call: the stated age is 18 (or the local legal age if higher), not 21,
matching the competitor's age policy and their position that a 510 battery
sold without nicotine is not a tobacco product. Changed everywhere the site
said 21: Age Policy, Disclaimer, Terms, Privacy, the PDP safety spec, the
Contact FAQ, the blog description and the affiliate terms. Note for later:
federal Tobacco 21 applies to nicotine vaping products, which this device is
sold as not for; the choice is the owner's.

"Cartridge-agnostic" on the PDP features bullet was engineer-speak. The
competitor's product page says "Compatible with 1g and 0.5g aroma
cartridges" and "Fits almost all 0.5g and 1.0g cartridges", so the lead is
now "Fits almost any 510 cartridge." followed by the compatibility statement.

### Everything a reviewer can click: Shopify listing, blog, legal pages, footer (2026-11-15)

The website copy was clean, but three things outside the page components
were not. The Shopify product (which feeds the Meta catalog and the Facebook
Shop) carried tags like "LED vape battery", "light up vape pen battery",
"lightsaber vape pen" and "cart battery", and a description that said it
"lights up like a lightsaber". Rewritten through the Shopify connection with
the site's vocabulary; tags are now 510 battery, aroma cartridge battery,
festival and rave accessory, and so on. The HubSpot blog had a cannabis
accessory gift guide (unpublished, with its old URLs redirected to the blog
index) and two comparison posts that said carts, vape, dispensaries, resin and
clouds throughout; both were rewritten and republished with cartridges,
formulas and breath. The Terms said "vape-related products" and "LED vape
battery device"; Shipping & Returns listed cannabis in its return rules. The
footer copyright now reads "Litsaber" rather than the LLC name (which has
"vape" in it); the LLC name stays on the legal pages. The Activate link is
gone from the footer and the policy pages' related resources, since owners
reach the guide by QR code. Still open: the visuals (owner is handling them
separately) and the Meta Business Manager setup, which only the owner can do.

### The 2-Pack becomes a variant, and a stamp that would have charged it (2026-12-17)

Matt's call: the Holiday Sale's $69.99 two-pack stays as a regular price, sold as
its own Shopify variant (`LTS-OG-SLV-2`) so TikTok Shop and the Meta catalog can
list it. Shipping moved to order value: $6.99 under $50, free at $50+. ADR-013.

- **The trap in the shipping Function.** The `shipping-surcharge-gate` Function
  counts line quantities, not units. A lone 2-Pack is quantity 1, so under the
  old `surcharge` stamp it would have hidden the free rate and charged $6.99 on a
  $69.99 order. Fix without touching the Function: stamp `threshold`, a value it
  ignores, and let Shopify's $50 rate condition decide.
- **Two variants, one pile of boxes.** Shopify can't share stock between
  variants. Native Bundles can, but it doesn't reach TikTok or Meta and splits
  the box at fulfillment. So the 2-Pack is a plain tracked variant, and the
  orders webhook takes two Singles per 2-Pack sold and resets the 2-Pack to
  floor(Singles / 2), compare-and-set with idempotency keys so a webhook
  redelivery can't double-count.
- **Deployable before Shopify catches up.** If the 2-Pack variant isn't there,
  the card falls back to two Singles on one line at $79.98. The code can ship
  first; the catalog change switches it on.
- **Analytics meaning shift.** `offer_selected: two_pack` used to mean "two
  Singles". It now means one 2-Pack line; two Singles are `custom_qty`. Any
  chart comparing two_pack across Dec 17 needs that footnote.
- **No more admin tokens to copy.** Shopify stopped creating admin custom
  apps, so there was no `shpat_` token to paste for the inventory sync. The
  existing Dev Dashboard app (the one that ships the shipping Function) got
  two inventory scopes instead, and `lib/shopify/admin.ts` swaps its client ID
  and secret for a 24-hour token (client credentials grant), caches it, renews
  it five minutes early and retries once on a 401. One app now covers checkout
  and stock; uninstalling it would stop both.
- **The nightly run was hiding a broken order step (found 2026-12-27).** The
  resync had been proven live; the step that takes two Singles per 2-Pack had
  not. Shopify has required `changeFromQuantity` on every
  `inventoryAdjustQuantities` change since 2026-04, and ours left it out, so
  the first 2-Pack sale would have failed and the nightly resync would have put
  the sold pack back. Found with a zero-unit change on the live store, before
  any order hit it. The test stand-in for Shopify now enforces the same rule.

### Product page redesign prototype at /shop/litsaber-og-v2 (2026-12-28)

Matt's brief: a shorter gallery, then feature sections in live text instead of
28 plain photos. Built at a separate noindex route; the live page is unchanged.

- **Slots, not a copy.** The buy box lives inside `ProductDisplay`. Copying it
  would have forked pack selection and analytics, so the shared components took
  optional props (galleryItems, details, items, rows) whose defaults are the
  live page. The live page's server-rendered markup was compared before and
  after and is identical.
- **The first comparison lied.** An old server still held the port, so the old
  build was compared with itself. Check the raw HTML differs (build hashes)
  before trusting "identical".
- **Numbers** for the new page live in `lib/productSpecs.ts`. Charge time, color
  count and capacity are marked TODO(confirm).
- **Gallery filter, three tries.** All/Photos/Videos tabs on the rail fought with
  scrolling it, and tabs on top added a row. Matt pointed at Amazon: the rail now
  ends in a "4 VIDEOS" tile that swaps the set. The six spec pills are off here.
- **One product section, not three (2026-12-30).** The videos tile and the
  spec-pill removal first shipped as prototype-only props, so the homepage did
  not match. They now live in `ProductGallery` and `ProductDisplay`, which the
  homepage, the live product page and the prototype all render. The prototype
  only swaps in its own photo list and copy.
- **Sticky buy bar removed (2026-12-30, Matt's call).** The mobile Add to Cart
  bar is gone from the homepage and product pages, with its footer padding and
  the `home_strip` / `pdp_sticky` analytics sources. Mobile add-to-cart rate
  is the number to watch after this ships.
- **Open:** the brief's copy uses words the 2026-11-15 ad-review sweep banned
  ("vape", "carts", "rosin", "vapor", "cloud"). Settle before it goes live.

### PDP gallery follows the Figma "Website" column (2026-12-29)

- 17 new square images (3413px) uploaded to Blob under `images/product/litsaber-*.jpg`. `GALLERY_IMAGES` now opens with the 22 images in the "Website" column of the TikTok Shop Images Figma file, in that order (17 new, 5 already on the site). The specs card is the last photo; the 19 older photos came out the same day (still in Blob). The four clips stay behind the videos tile.
- Checking that a name is free with a HEAD request right before uploading it left a cached 404 at the edge: three good uploads looked missing for under a minute. List the store instead, or recheck before re-uploading.
- Open before release: the voltage card's subhead is missing a word (its red 2.4V was fixed to 3.2V the same day, as `voltage-card.jpg`), the overview card says 10 modes (there are 3), and the breath card has two typos. The voltage, breath, controls and 510 cards also print words the ad-review sweep bans. The copy test reads text files, so it cannot catch words inside an image. Fixed versions need new filenames.
- The near-black images melted into the page, so the gallery viewer and thumbnails carry a thin light border.
- The viewer arrows covered the words on the new cards, so they show only while a mouse is over the photo (or on keyboard focus). Touch screens swipe or tap thumbnails.

### Product page copy follows Shopify, without "510" (2027-01-01)

Matt asked for the product page to match the Shopify product description and to
drop "510". The page says "standard thread" so the cartridge fit is still
stated, and keeps the fit sizes Shopify leaves out. The homepage shares the
product section, so its copy changed too; the hero, FAQ and contact page still
say 510. `specs.test.ts` guards it. Cost to watch: search traffic on "510".

## 2027-01-01 — MSRP dropped (ADR-014)

TikTok Shop refused the $49.99 / $99.98 list prices as a strikethrough: its
policy needs a sale at that price inside 90 days, and the last $49.99 order was
Aug 21. The proof form's date picker greys out anything before Oct 4, so the
August orders could not even be submitted. Matt: "we're never going to sell
$49.99 anymore." The website had the same unprovable anchor, labeled MSRP, so
it came out everywhere: Single shows $39.99 alone, 2-Pack shows ~~$79.98~~
(two Singles) with no label. Shopify compare-at cleared on the web product;
the TikTok/Meta product carries the same prices with compare-at $39.99 /
$79.98 (the 2-Pack's as-Singles figure), which the TikTok app syncs as the list
price; TikTok verifies it against order #1052 (2 x $39.99).

## Open Questions (rolling)

**Build-Phase-3 remainder — RESOLVED (built in the Commerce phases; Phase 3 handoff verified):**
All four items were built during the decoupled commerce build and confirmed at the Phase 3 verification:
1. ~~Gold waitlist modal (wraps `WaitlistForm list="gold"`) — triggered by Editions Box 2~~ → built in Commerce-Phase 3c
2. ~~Future Drops modal (wraps `WaitlistForm list="general"`) — triggered by Editions Box 3~~ → built in Commerce-Phase 3c
3. ~~Editions box action wiring: Box 1 → `/shop/litsaber-og`; Box 2 → Gold modal; Box 3 → Future Drops modal~~ → wired in Commerce-Phase 3c (confirmed at WhatWereShipping build)
4. ~~"FESTIVAL DROP LIST" signup on `/cart` page (deferred from Commerce-Phase 3b)~~ → built via the reusable `WaitlistForm` + HubSpot seam in Commerce-Phase 3c-1

**Carry-forward items from Commerce-Phase 3c-1:**
- Confirm WaitlistForm border is cyan-20% per Figma node `3703:7914` — verify it didn't inherit a drifted value
- ~~Reconcile offer-amount copy ($5 vs $10)~~ → RESOLVED: $10 locked (ADR-004)
- Decide rate-limit durability: current in-memory Map resets on cold start; upgrade to Upstash Redis if real abuse appears

**Resolved (kept for traceability):**
- ~~Email ReviewInfra to confirm read API / AI summary~~ → MOOT: provider is Judge.me (see Commerce-Phase-4 Reviews closeout)
- ~~AI Summary final approach (pending ReviewInfra response)~~ → resolved under Judge.me
- ~~ReviewInfra Path A vs Path B~~ → resolved (Judge.me widget)
- ~~Floating promo trigger logic + frequency cap~~ → RESOLVED: 12s + exit-intent; 72h dismiss / 365d subscribe; offer $10; ADR-004
- ~~Section 6 empty frame~~ → RESOLVED: Editions + commerce display (node `3312:2`)
- ~~2-Pack "SAVE $20" badge math~~ → RESOLVED: quantity discount — exact tier prices ($99.99/$134.99/$169.99/$199.99), display badges round to nearest dollar
- ~~REVIEWINFRA placeholder needs real provider name~~ → RESOLVED: Judge.me
- ~~Flip Authorize.net from test to live before launch~~ → DONE 2026-06-27 (Phase 7 cutover)
- ~~Repoint the dynamic box QR to the production `/activate` URL~~ → DONE 2026-06-27 (Phase 7 cutover)
- ~~Brand the customer-account subdomain `account.getlitsaber.com`~~ → DONE 2026-06-27 (Phase 7 cutover)

**Inconsistencies flagged for resolution:**
- **ADR-006 numbering conflict** → RESOLVED: ADR-006 is the Customer Data Architecture ADR (HubSpot CRM + three-destination order flow), a real file-backed decision. The "one-system-per-job" references in the media/ADR-007 context were using it as shorthand for a general design principle, not claiming a separate ADR. No renumber needed; citations corrected to stop implying a distinct ADR-006 "one-system-per-job" decision exists.

**Pre-launch (non-blocking until later):**
- **Footer price bug:** `$49.99` (MAP) rendering where `$59.99` (MSRP) belongs. Grep repo for `49.99`; confirm it's not on other surfaces (product cards, meta/structured data).
- **"Light-show first" PDP headline** violates the locked never-say-"light show" rule. Decide replacement lead-in.
- Build promo box frontend (Figma `3770:1315`) — bundled pre-launch with the ADR-004 backend, on top of Phase 5 instrumentation. Design the error state first (absent in Figma); consider auto-apply via `?discount=` checkout URL.
- Remove `console.log("[PDP]")` from `app/shop/litsaber-og/page.tsx`
- Remove `/shopify-check` debug route before Phase 7
- Venue card photography sourcing
- FAQ #3 placeholder copy (homepage)
- Contact page FAQ body copy (mostly placeholder)
- "Danksaber" direct competitor mention — keep, reframe, or remove
- "LITSABER OG +" title — verify `+` is intentional
- Mix-and-match UI revisit when Gold ships
- Engineering kinetic animation system spec

**Post-launch (outreach materials — target spec confirmed):**
- `Litsaber_Wholesale_Pricing_2026.pdf` rewrite → **MOQ 5, 80 case pack, 4 tiers** (Initiate / Knight / Archon / Legend), MSRP $59.99. Currently prints MOQ 25 / 100 case pack / 9 tiers — out of date, must be replaced to match the locked web wholesale page.
- `Litsaber_Business_Competence_Cheat_Sheet.pdf` rewrite → **41 LEDs, 10 colors, MSRP $59.99, landed cost $13.33**. Currently prints 31 LEDs / 10–12 colors / MSRP $100 / $18 landed cost.
- Sweep CLAUDE.md + any pitch copy so nothing still describes the Two Pack as a separate $99.99 SKU/variant (the model is a quantity discount on a single SKU).

---

## Glossary

- **Repositioning thesis:** The single-sentence strategic claim driving the rebuild.
- **Production agent:** The weekly automated analyst that proposes A/B tests from observed data.
- **Tool-per-phase:** The principle that no single tool owns the whole build.
- **Human-in-the-loop:** The agent proposes; the human approves and ships.
- **ADR:** Architecture Decision Record.
- **Phase 1.5:** Mid-phase reconciliation between Phase 1 and Phase 2.
- **Plan-review pattern:** Reviewing the builder's written plan as if it were a pull request — catching bugs at the paragraph stage, before any code is written.
- **Build track vs Commerce sub-phase track:** See Track Map at top. Build = Phase 1…7; Commerce = the decoupled cart build (1a/1b … 4a/4b/4c) running inside build-Phases 2 and 4.