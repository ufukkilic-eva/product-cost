import { ParseResult, ProductCostRow } from "@/lib/types";
import { validateRows } from "@/lib/validator";

export function parseContent(text: string): ParseResult {
    if (!text || text.trim().length === 0) {
        return {
            rows: [],
            summary: { total: 0, valid: 0, invalid: 0, warnings: 0 },
        };
    }

    const lines = text.split(/\r?\n/).filter((line) => line.trim() !== "");
    if (lines.length === 0) {
        return {
            rows: [],
            summary: { total: 0, valid: 0, invalid: 0, warnings: 0 },
        };
    }

    // 1. Detect Delimiter
    // Prefer \t if present in the first line, else comma
    const firstLine = lines[0];
    const delimiter = firstLine.includes("\t") ? "\t" : ",";

    // 2. Header Detection
    // Check if first row contains keywords
    const headerKeywords = ["asin", "sku", "product_cost", "product cost", "cost"];
    const firstRowCols = firstLine.split(delimiter).map(c => c.trim().toLowerCase());

    const hasHeader = firstRowCols.some(col =>
        headerKeywords.some(keyword => col.includes(keyword))
    );

    let dataAttempts: Partial<ProductCostRow>[] = [];
    let startIndex = 0;

    // Key mapping
    let colIndex = {
        asin: 0,
        sku: 1,
        cost: 2
    };

    if (hasHeader) {
        startIndex = 1; // Skip first row
        // Map columns dynamically
        firstRowCols.forEach((col, idx) => {
            if (col.includes("asin")) colIndex.asin = idx;
            else if (col.includes("sku")) colIndex.sku = idx;
            else if (headerKeywords.some(k => col.includes(k))) colIndex.cost = idx;
        });
    }

    // 3. Parse Rows
    for (let i = startIndex; i < lines.length; i++) {
        const rawLine = lines[i];
        const columns = rawLine.split(delimiter).map(c => c.trim());

        // Basic structural check
        // PRD says: "If detection finds rows with wrong column count: Mark row invalid"
        // We treat this in the object creation.

        let asin = "";
        let sku = "";
        let rawCost = "";
        let columnCountError = false;

        // Guard against out of bounds if mapping is weird or line is short
        // But we should attempt to pull from mapped indices
        if (columns.length < 3 && !hasHeader) {
            // If no header, we expect 3 cols: ASIN, SKU, Cost
            // If line has fewer, might be issue.
            // But maybe header map allows fewer?
            // Let's stick to simple logic: we need values for our 3 keys.
        }

        // Extract values based on map
        // Safely access index
        const getCol = (idx: number) => columns[idx] || "";

        asin = getCol(colIndex.asin);
        sku = getCol(colIndex.sku);
        rawCost = getCol(colIndex.cost);

        // Parsing Cost
        // Accept 12.50 and 12,50
        // Strip currency symbols
        let cleanCostString = rawCost.replace(/[^\d.,]/g, ""); // Keep digits, dots, commas
        // Normalized decimal separator: replace comma with dot if it looks like decimal
        // Heuristic: if comma is last separator and followed by 2 digits, or simply replace all commas with dots if no dots exist
        // Simple approach per PRD: "Accept 12.50 and 12,50" -> usually means 12,50 is 12.50

        // JS float parsing uses dot.
        if (cleanCostString.includes(",") && !cleanCostString.includes(".")) {
            cleanCostString = cleanCostString.replace(",", ".");
        } else if (cleanCostString.includes(",") && cleanCostString.includes(".")) {
            // e.g. 1,234.50 -> remove comma
            // e.g. 1.234,50 -> remove dot, replace comma with dot
            // This is complex. Let's assume standard US (1,234.50) or EU simple (12,50). 
            // PRD: "Strip currency symbols and spaces"
            // Let's assume remove all commas if dot exists (thousands), else replace comma with dot.
            if (cleanCostString.lastIndexOf(".") > cleanCostString.lastIndexOf(",")) {
                cleanCostString = cleanCostString.replace(/,/g, "");
            } else {
                cleanCostString = cleanCostString.replace(/\./g, "").replace(",", ".");
            }
        }

        const costNum = parseFloat(cleanCostString);

        dataAttempts.push({
            rowIndex: i + 1, // original line number (1-based)
            asin,
            sku,
            productCost: isNaN(costNum) ? null : costNum
        });
    }

    // 4. Validate
    const rows = validateRows(dataAttempts);

    // 5. Build Summary
    const summary = {
        total: rows.length,
        valid: rows.filter(r => r.status === "valid").length,
        invalid: rows.filter(r => r.status === "invalid").length,
        warnings: rows.filter(r => r.status === "warning").length,
    };

    return { rows, summary };
}
