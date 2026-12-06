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

function Harness({ basePrice }: { basePrice?: number }) {
  const [qty, setQty] = useState(1);
  return (
    <BundleAndCTA
      qty={qty}
      onQtyChange={setQty}
      variantId="gid://shopify/ProductVariant/1"
      available
      surface="pdp"
      basePrice={basePrice}
    />
  );
}

beforeEach(() => trackMock.mockClear());
afterEach(() => {
  cleanup();
  setCurrentCampaign(null);
});

describe("offer rendering", () => {
  it("renders the regular $49.99 single and $99.98 2-pack with no struck anchor (ADR-013)", () => {
    render(<Harness basePrice={49.99} />);
    const single = within(screen.getByTestId("offer-single"));
    expect(single.getByTestId("price").textContent).toBe("$49.99");
    expect(single.queryByTestId("msrp")).toBeNull();
    expect(single.getByText("+ $5.99 shipping")).toBeTruthy();
    const pack = within(screen.getByTestId("offer-two_pack"));
    expect(pack.getByTestId("price").textContent).toBe("$99.98");
    expect(pack.queryByTestId("msrp")).toBeNull();
    expect(pack.getByText("Free shipping")).toBeTruthy();
  });

  it("renders the single at $39.99 followed by the struck $49.99 MSRP, plus $5.99 shipping", () => {
    render(<Harness basePrice={39.99} />);
    const single = within(screen.getByTestId("offer-single"));
    const price = single.getByTestId("price");
    const msrp = single.getByTestId("msrp");
    expect(price.textContent).toBe("$39.99");
    // The label is visually hidden; the amount is in the markup once (B1).
    expect(msrp.textContent).toBe("MSRP $49.99");
    expect(msrp.tagName).toBe("S");
    // Sell price comes first, the struck anchor after it.
    expect(price.compareDocumentPosition(msrp) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(single.getByText("+ $5.99 shipping")).toBeTruthy();
  });

  it("renders the 2-pack as Most popular at $79.98 with the struck $99.98 MSRP and free shipping", () => {
    render(<Harness basePrice={39.99} />);
    const pack = within(screen.getByTestId("offer-two_pack"));
    expect(pack.getByText("Most popular")).toBeTruthy();
    expect(pack.getByTestId("msrp").textContent).toBe("MSRP $99.98");
    expect(pack.getByTestId("price").textContent).toBe("$79.98");
    expect(pack.getByText("Free shipping")).toBeTruthy();
  });

  it("shows exactly two offers, no stepper, and no save, percent-off or sale badges", () => {
    const { container } = render(<Harness basePrice={39.99} />);
    expect(screen.getAllByRole("radio")).toHaveLength(2);
    expect(screen.queryByRole("button", { name: /increase quantity/i })).toBeNull();
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/save/i);
    expect(text).not.toMatch(/%/);
    expect(text).not.toMatch(/\bsale\b/i);
    expect(text).not.toMatch(/\bwas\b/i);
  });

  it("never renders a price below $39.99 a unit, even if Shopify sends one", () => {
    render(<Harness basePrice={29.99} />);
    const prices = screen.getAllByTestId("price").map((el) => el.textContent);
    expect(prices).toEqual(["$39.99", "$79.98"]);
  });
});

describe("offer selection", () => {
  it("tracks the 2-pack and checks its card", () => {
    render(<Harness basePrice={39.99} />);
    const [single, pack] = screen.getAllByRole("radio");
    fireEvent.click(pack);
    expect(pack.getAttribute("aria-checked")).toBe("true");
    expect(single.getAttribute("aria-checked")).toBe("false");
    expect(trackMock).toHaveBeenCalledWith("product_offer_selected", {
      offer: "two_pack",
      quantity: 2,
      line_price: 79.98,
      surface: "pdp",
    });
  });
});

describe("estimated total", () => {
  it("shows product plus shipping before tax for the selected offer", () => {
    render(<Harness basePrice={39.99} />);
    expect(screen.getByTestId("estimated-total").textContent).toBe("Est. total, Single: $45.98 before tax");
    fireEvent.click(screen.getAllByRole("radio")[1]);
    expect(screen.getByTestId("estimated-total").textContent).toBe("Est. total, Two Pack: $79.98 before tax");
  });
});

describe("Buy Now", () => {
  it("checks out exactly the selected offer and keeps an affiliate code", async () => {
    buyNowMock.mockResolvedValue({ status: "ready", checkoutUrl: "https://checkout.example/c/1", qty: 2, lineTotal: 79.98 });
    render(<Harness basePrice={39.99} />);
    fireEvent.click(screen.getAllByRole("radio")[1]);
    fireEvent.click(screen.getByRole("button", { name: "BUY NOW" }));
    await waitFor(() => expect(appendDiscountMock).toHaveBeenCalledWith("https://checkout.example/c/1"));
    expect(buyNowMock).toHaveBeenCalledWith("gid://shopify/ProductVariant/1", 2);
    expect(trackMock).toHaveBeenCalledWith("checkout_started", expect.objectContaining({ route: "buy_now", item_count: 2, cart_value: 79.98 }));
  });
});

// Holiday Sale 2026 (ADR-012). Everything above renders with no campaign.
describe("offer rendering during the holiday campaign", () => {
  function HolidayHarness() {
    return (
      <CampaignProvider campaignId="holiday-2026">
        <Harness basePrice={39.99} />
      </CampaignProvider>
    );
  }

  it("keeps the single at $39.99 with the $49.99 MSRP and ships it free", () => {
    render(<HolidayHarness />);
    const single = within(screen.getByTestId("offer-single"));
    expect(single.getByTestId("price").textContent).toBe("$39.99");
    expect(single.getByTestId("msrp").textContent).toBe("MSRP $49.99");
    expect(single.getByTestId("offer-contents").textContent).toBe("One Litsaber OG");
    // The sale is stated once, above the rows: no tag on either row.
    expect(single.queryByTestId("sale-badge")).toBeNull();
  });

  it("shows the 2-pack at $69.99 struck from $79.99, $35 each, with no sale tag", () => {
    render(<HolidayHarness />);
    const pack = within(screen.getByTestId("offer-two_pack"));
    expect(pack.getByTestId("price").textContent).toBe("$69.99");
    expect(pack.getByTestId("msrp").textContent).toBe("was $79.99");
    expect(pack.getByTestId("offer-contents").textContent).toBe("Two Litsabers · $35 each");
    expect(pack.getByText("Most popular")).toBeTruthy();
    expect(pack.queryByTestId("sale-badge")).toBeNull();
  });

  it("puts the selected offer's price on the Add to Cart button", () => {
    render(<HolidayHarness />);
    expect(screen.getByRole("button", { name: "ADD TO CART · $39.99" })).toBeTruthy();
    fireEvent.click(within(screen.getByTestId("offer-two_pack")).getByRole("radio"));
    expect(screen.getByRole("button", { name: "ADD TO CART · $69.99" })).toBeTruthy();
  });

  it("totals the selected offer with no shipping charge", () => {
    render(<HolidayHarness />);
    expect(screen.getByTestId("estimated-total").textContent).toContain("$39.99");
    fireEvent.click(within(screen.getByTestId("offer-two_pack")).getByRole("radio"));
    expect(screen.getByTestId("estimated-total").textContent).toContain("$69.99");
  });

  it("states free US shipping once, under Add to Cart", () => {
    const { container } = render(<HolidayHarness />);
    expect(screen.getByTestId("campaign-shipping-line").textContent).toBe(
      "Free US shipping · Ships within 2 business days"
    );
    expect(container.textContent?.match(/free us shipping/gi)).toHaveLength(1);
    expect(container.textContent).not.toContain("ON 2+");
  });
});
