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
 * Sell price first, then the reference price after it, struck through, with no
 * visible label (owner call 2027-01-01, ADR-014: the struck figure is what the
 * same units cost bought as Singles, never an MSRP, and the word "MSRP" is
 * gone). Screen readers get the context as hidden text. The anchor is hidden
 * entirely when it is not higher than the price. The amount is in the markup
 * once, so search engines and text extractors read one price.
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
          <span className="sr-only">Bought as Singles: </span>
          <s>{formatPrice(msrp)}</s>
        </span>
      )}
    </span>
  );
}
