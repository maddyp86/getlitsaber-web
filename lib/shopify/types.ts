export interface ShopifyMoneyV2 {
  amount: string;
  currencyCode: string;
}

export interface ShopifyVariant {
  id: string;
  title: string;
  sku: string;
  availableForSale: boolean;
  price: ShopifyMoneyV2;
  compareAtPrice: ShopifyMoneyV2 | null;
}

export interface ShopifyVariantEdge {
  node: ShopifyVariant;
}

export interface ShopifyProduct {
  id: string;
  title: string;
  handle: string;
  variants: {
    edges: ShopifyVariantEdge[];
  };
}

export interface ShopifyProductResponse {
  product: ShopifyProduct | null;
}

export interface ShopifyGraphQLError {
  message: string;
  locations?: { line: number; column: number }[];
  path?: string[];
}

export interface ShopifyFetchResult<T> {
  data: T;
  errors?: ShopifyGraphQLError[];
}

export interface AttributeInput {
  key: string;
  value: string;
}

// ---------------------------------------------------------------------------
// Cart types
// ---------------------------------------------------------------------------

export interface ShopifyCartLineNode {
  id: string;
  quantity: number;
  merchandise: {
    __typename: "ProductVariant";
    id: string;
    /** May be null on a variant with no SKU set. */
    sku: string | null;
  };
  cost: {
    totalAmount: ShopifyMoneyV2;
  };
}

export interface ShopifyCart {
  id: string;
  checkoutUrl: string;
  lines: {
    edges: Array<{ node: ShopifyCartLineNode }>;
  };
  // Cart-level attributes (attribution + shipping stamp). Read back on hydrate
  // so a refresh merges into them instead of overwriting them.
  attributes?: Array<{ key: string; value: string | null }>;
}

export interface ShopifyCartResponse {
  cartCreate?: { cart: ShopifyCart };
  cartLinesAdd?: { cart: ShopifyCart };
  cartLinesRemove?: { cart: ShopifyCart };
  cartLinesUpdate?: { cart: ShopifyCart };
  cartAttributesUpdate?: { cart: ShopifyCart };
  cart?: ShopifyCart | null;
}
