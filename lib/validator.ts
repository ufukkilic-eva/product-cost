import { ProductCostRow, ValidationError } from "@/lib/types";

export function validateRows(rows: Partial<ProductCostRow>[]): ProductCostRow[] {
    const validatedRows: ProductCostRow[] = [];
    const keyMap = new Map<string, number>(); // Key -> Index in validatedRows

    rows.forEach((row, index) => {
        const errors: ValidationError[] = [];
        const rowIndex = row.rowIndex ?? index + 1;

        // 1. Validation Rules

        // ASIN
        const asin = row.asin?.trim() || "";
        if (!asin) {
            errors.push({ field: "asin", message: "ASIN is required" });
        } else if (asin.length !== 10) {
            errors.push({ field: "asin", message: "ASIN must be exactly 10 characters" });
        } else if (!/^[A-Z0-9]+$/i.test(asin)) {
            errors.push({ field: "asin", message: "ASIN must be alphanumeric" });
        }

        // SKU
        const sku = row.sku?.trim() || "";
        if (!sku) {
            errors.push({ field: "sku", message: "SKU is required" });
        }

        // Product Cost
        let productCost = row.productCost;
        // Note: Parsing happens in parser.ts, here we just validate the numeric constraints
        if (productCost === null || productCost === undefined || isNaN(productCost)) {
            errors.push({ field: "productCost", message: "Product cost is required and must be a number" });
        } else if (productCost <= 0) {
            errors.push({ field: "productCost", message: "Product cost must be greater than 0" });
        }

        // Determine basic status
        let status: "valid" | "invalid" | "warning" = errors.length > 0 ? "invalid" : "valid";

        // 2. Duplicate Handling (Last occurrence wins)
        // Key: (asin, sku)
        if (status === "valid") {
            const key = `${asin.toUpperCase()}|${sku.toUpperCase()}`;
            if (keyMap.has(key)) {
                // Mark previous occurrence as warning
                const previousIndex = keyMap.get(key)!;
                const previousRow = validatedRows[previousIndex];

                // Only override if the previous row was also valid (or warning)
                // If previous was invalid, it's already invalid.
                if (previousRow.status === "valid") {
                    previousRow.status = "warning";
                    previousRow.errors.push({
                        field: "row",
                        message: "Duplicate row overridden by a later entry"
                    });
                }

                // Update map to point to this new row (this is now the "winning" row)
                keyMap.set(key, validatedRows.length);
            } else {
                keyMap.set(key, validatedRows.length);
            }
        }

        validatedRows.push({
            rowIndex,
            asin,
            sku,
            productCost: productCost ?? null,
            status,
            errors
        });
    });

    return validatedRows;
}
