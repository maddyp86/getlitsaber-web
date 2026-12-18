import { formatPrice } from "@/lib/cart/pricing";

interface MsrpPriceProps {
  price: number;
  msrp: number;
  className?: string;
  /** Classes for the MSRP label and struck amount. */
  msrpClassName?: string;
  /** Classes for the sell price. */
  priceClassName?: string;
}

/**
 * Sell price first, then the MSRP anchor after it: a visible "MSRP" label and
 * the amount struck through (owner call 2026-12-17, ADR-013: the struck price
 * is labeled MSRP; between 2026-10-05 and then the label was screen-reader
 * only). Only the amount is struck, so the label stays readable. The anchor is
 * hidden entirely when it is not higher than the price. The amount is in the
 * markup once, so search engines and text extractors read one price.
 */
export default function MsrpPrice({
  price,
  msrp,
  className = "",
  msrpClassName = "",
  priceClassName = "",
}: MsrpPriceProps) {
  const showAnchor = msrp > price;
  return (
    <span className={`inline-flex items-baseline flex-wrap gap-x-2 ${className}`}>
      <span data-testid="price" className={priceClassName}>
        {formatPrice(price)}
      </span>
      {showAnchor && (
        <span data-testid="msrp" className={msrpClassName}>
          MSRP <s>{formatPrice(msrp)}</s>
        </span>
      )}
    </span>
  );
}
