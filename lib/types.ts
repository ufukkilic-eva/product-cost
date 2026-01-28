export type ValidationError = {
  field: "asin" | "sku" | "productCost" | "row";
  message: string;
};

export type RowStatus = "valid" | "invalid" | "warning";

export interface ProductCostRow {
  rowIndex: number;
  asin: string;
  sku: string;
  productCost: number | null;
  status: RowStatus;
  errors: ValidationError[];
  lockedFields?: { asin: boolean; sku: boolean };
  source?: "pasted" | "prefilled" | "manual";
  warnings?: ValidationError[];
  originalCost?: number | null;
  productName?: string;
  imageUrl?: string;
  tags?: string[];
  marketplace?: string;
  updatedAt?: Date | null;
}

export interface ParseResult {
  rows: ProductCostRow[];
  summary: {
    total: number;
    valid: number;
    invalid: number;
    warnings: number;
  };
}

export interface Store {
  id: string;
  name: string;
  imageUrl: string;
  countryCode: string;
  marketplace: string;
}
