import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";

const trackMock = vi.fn();

vi.mock("@/lib/analytics/events", () => ({
  track: (...args: unknown[]) => trackMock(...args),
  EVENTS: new Proxy({}, { get: (_t, key) => key }),
}));
const buyNowMock = vi.fn();
const appendDiscountMock = vi.fn((url: string) => url);
vi.mock("@/lib/cart/store", () => ({
  useCartActions: () => ({ buyNow: (...args: unknown[]) => buyNowMock(...args) }),
}));
vi.mock("@/lib/hooks/useDiscount", () => ({
  appendDiscountToCheckoutUrl: (url: string) => appendDiscountMock(url),
}));
vi.mock("@/lib/cart/useAddToCart", () => ({
  useAddToCart: () => vi.fn(),
  ADD_FAILED_MESSAGE: "failed",
}));
vi.mock("@/lib/toast/store", () => ({ useToastActions: () => ({ addToast: vi.fn() }) }));
vi.mock("@/components/forms/WaitlistForm", () => ({ default: () => null }));

import BundleAndCTA from "./BundleAndCTA";
import CampaignProvider from "@/lib/campaign/CampaignProvider";
import { setCurrentCampaign } from "@/lib/campaign/runtime";
import { resolvePackOffers, type PackId, type PackOffer } from "@/lib/cart/catalog";

const SINGLE_GID = "gid://shopify/ProductVariant/1";
const TWO_PACK_GID = "gid://shopify/ProductVariant/2";

function liveOffers(singlePrice = "39.99", twoPackPrice = "69.99", twoPackAvailable = true): PackOffer[] {
  return resolvePackOffers([
    { id: SINGLE_GID, sku: "LTS-OG-SLV", availableForSale: true, price: { amount: singlePrice } },
    { id: TWO_PACK_GID, sku: "LTS-OG-SLV-2", availableForSale: twoPackAvailable, price: { amount: twoPackPrice } },
  ]);
}

function Harness({ offers = liveOffers() }: { offers?: PackOffer[] }) {
  const [selected, setSelected] = useState<PackId>("single");
  return <BundleAndCTA offers={offers} selected={selected} onSelect={setSelected} surface="pdp" />;
}

beforeEach(() => {
  trackMock.mockClear();
  buyNowMock.mockReset();
});
afterEach(() => {
  cleanup();
  setCurrentCampaign(null);
});

describe("offer rendering", () => {
  it("renders the Single at $39.99, then MSRP with $49.99 struck, plus $6.99 shipping", () => {
    render(<Harness />);
    const single = within(screen.getByTestId("offer-single"));
    const price = single.getByTestId("price");
    const msrp = single.getByTestId("msrp");
    expect(price.textContent).toBe("$39.99");
    // The MSRP label is visible; only the amount is struck.
    expect(msrp.textContent).toBe("MSRP $49.99");
    expect(msrp.querySelector("s")?.textContent).toBe("$49.99");
    expect(price.compareDocumentPosition(msrp) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(single.getByText("+ $6.99 shipping")).toBeTruthy();
  });

  it("renders the 2-Pack as Most popular at $69.99 against MSRP $99.98, shipping free", () => {
    render(<Harness />);
    const pack = within(screen.getByTestId("offer-two_pack"));
    expect(pack.getByText("2-Pack")).toBeTruthy();
    expect(pack.getByText("Most popular")).toBeTruthy();
    expect(pack.getByTestId("price").textContent).toBe("$69.99");
    expect(pack.getByTestId("msrp").textContent).toBe("MSRP $99.98");
    expect(pack.getByText("Free shipping")).toBeTruthy();
  });

  it("shows exactly two offers, no stepper, and no save, percent-off or sale wording", () => {
    const { container } = render(<Harness />);
    expect(screen.getAllByRole("radio")).toHaveLength(2);
    expect(screen.queryByRole("button", { name: /increase quantity/i })).toBeNull();
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/save/i);
    expect(text).not.toMatch(/%/);
    expect(text).not.toMatch(/\bsale\b/i);
    expect(text).not.toMatch(/\bwas\b/i);
  });

  it("never renders a pack below its regular price, even if Shopify sends one", () => {
    render(<Harness offers={liveOffers("29.99", "49.99")} />);
    const prices = screen.getAllByTestId("price").map((el) => el.textContent);
    expect(prices).toEqual(["$39.99", "$69.99"]);
  });

  it("marks a sold-out 2-Pack and will not select it", () => {
    render(<Harness offers={liveOffers("39.99", "69.99", false)} />);
    const pack = screen.getByTestId("offer-two_pack");
    expect(within(pack).getByText("Sold out")).toBeTruthy();
    expect(within(pack).queryByText("Most popular")).toBeNull();
    fireEvent.click(within(pack).getByRole("radio"));
    expect(within(pack).getByRole("radio").getAttribute("aria-checked")).toBe("false");
  });
});

describe("offer selection", () => {
  it("tracks the 2-Pack with its SKU and checks its card", () => {
    render(<Harness />);
    const [single, pack] = screen.getAllByRole("radio");
    fireEvent.click(pack);
    expect(pack.getAttribute("aria-checked")).toBe("true");
    expect(single.getAttribute("aria-checked")).toBe("false");
    expect(trackMock).toHaveBeenCalledWith("product_offer_selected", {
      offer: "two_pack",
      sku: "LTS-OG-SLV-2",
      quantity: 2,
      line_price: 69.99,
      surface: "pdp",
    });
  });
});

describe("estimated total", () => {
  it("shows product plus shipping before tax for the selected offer", () => {
    render(<Harness />);
    expect(screen.getByTestId("estimated-total").textContent).toBe("Est. total, Single: $46.98 before tax");
    fireEvent.click(screen.getAllByRole("radio")[1]);
    expect(screen.getByTestId("estimated-total").textContent).toBe("Est. total, 2-Pack: $69.99 before tax");
  });
});

describe("Buy Now", () => {
  it("checks out the 2-Pack variant, one of it, and keeps an affiliate code", async () => {
    buyNowMock.mockResolvedValue({ status: "ready", checkoutUrl: "https://checkout.example/c/1", qty: 1, units: 2, lineTotal: 69.99 });
    render(<Harness />);
    fireEvent.click(screen.getAllByRole("radio")[1]);
    fireEvent.click(screen.getByRole("button", { name: "BUY NOW" }));
    await waitFor(() => expect(appendDiscountMock).toHaveBeenCalledWith("https://checkout.example/c/1"));
    expect(buyNowMock).toHaveBeenCalledWith({ variantId: TWO_PACK_GID, sku: "LTS-OG-SLV-2", qty: 1, units: 2 });
    expect(trackMock).toHaveBeenCalledWith(
      "checkout_started",
      expect.objectContaining({ route: "buy_now", item_count: 2, cart_value: 69.99, offer_selected: "two_pack", skus: ["LTS-OG-SLV-2"] })
    );
  });

  it("checks out two Singles on one line while the 2-Pack variant does not exist yet", async () => {
    buyNowMock.mockResolvedValue({ status: "ready", checkoutUrl: "https://checkout.example/c/2", qty: 2, units: 2, lineTotal: 79.98 });
    const fallback = resolvePackOffers([
      { id: SINGLE_GID, sku: "LTS-OG-SLV", availableForSale: true, price: { amount: "39.99" } },
    ]);
    render(<Harness offers={fallback} />);
    fireEvent.click(screen.getAllByRole("radio")[1]);
    fireEvent.click(screen.getByRole("button", { name: "BUY NOW" }));
    await waitFor(() => expect(buyNowMock).toHaveBeenCalled());
    expect(buyNowMock).toHaveBeenCalledWith({ variantId: SINGLE_GID, sku: "LTS-OG-SLV", qty: 2, units: 1 });
  });
});

// A free-shipping campaign (ADR-012) keeps the pack prices and ships all free.
describe("offer rendering during a campaign", () => {
  function CampaignHarness() {
    return (
      <CampaignProvider campaignId="holiday-2026">
        <Harness />
      </CampaignProvider>
    );
  }

  it("keeps both pack prices and MSRP anchors", () => {
    render(<CampaignHarness />);
    const single = within(screen.getByTestId("offer-single"));
    const pack = within(screen.getByTestId("offer-two_pack"));
    expect(single.getByTestId("price").textContent).toBe("$39.99");
    expect(single.getByTestId("msrp").textContent).toBe("MSRP $49.99");
    expect(pack.getByTestId("price").textContent).toBe("$69.99");
    expect(pack.getByTestId("msrp").textContent).toBe("MSRP $99.98");
  });

  it("puts the selected offer's price on the Add to Cart button and totals it with no shipping", () => {
    render(<CampaignHarness />);
    expect(screen.getByRole("button", { name: "ADD TO CART · $39.99" })).toBeTruthy();
    expect(screen.getByTestId("estimated-total").textContent).toContain("$39.99");
    fireEvent.click(within(screen.getByTestId("offer-two_pack")).getByRole("radio"));
    expect(screen.getByRole("button", { name: "ADD TO CART · $69.99" })).toBeTruthy();
    expect(screen.getByTestId("estimated-total").textContent).toContain("$69.99");
  });
});
