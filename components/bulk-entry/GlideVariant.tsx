"use client";

import React, { useCallback, useMemo, useState, useEffect } from "react";
import {
    DataEditor,
    GridCell,
    GridCellKind,
    GridColumn,
    Item,
    EditableGridCell,
    GridSelection,
    CompactSelection,
    HeaderClickedEventArgs,
    Rectangle
} from "@glideapps/glide-data-grid";
import "@glideapps/glide-data-grid/dist/index.css";
import { ProductCostRow } from "@/lib/types";
import { ColumnFilterContent } from "./ColumnFilterContent";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface GlideVariantProps {
    rows: ProductCostRow[];
    allRows: ProductCostRow[];
    activeFilters: Record<string, string[]>;
    setActiveFilters: (filters: any) => void;
    sorting?: any[];
    setSorting?: (sorting: any) => void;
    onRowUpdate: (rowIndex: number, val: number | null) => void;
    onBulkUpdate?: (updates: { rowIndex: number, val: number | null }[]) => void;
    onFullUpdate?: (newRows: ProductCostRow[]) => void;
}

function GlideVariant({ rows, allRows, activeFilters, setActiveFilters, sorting, setSorting, onRowUpdate, onBulkUpdate }: GlideVariantProps) {
    const columns: GridColumn[] = useMemo(() => [
        { title: "Marketplace", width: 100, icon: activeFilters["marketplace"]?.length ? "filter" : undefined },
        { title: "Image", width: 80, icon: undefined },
        { title: "ASIN", width: 130, icon: activeFilters["asin"]?.length ? "filter" : undefined },
        { title: "SKU", width: 180, icon: activeFilters["sku"]?.length ? "filter" : undefined },
        { title: "Product Name", width: 300, icon: activeFilters["productName"]?.length ? "filter" : undefined },
        { title: "Cost", width: 100, icon: activeFilters["productCost"]?.length ? "filter" : undefined },
        { title: "Updated At", width: 180, grow: 1, icon: undefined }
    ], [activeFilters]);

    const [filterMenu, setFilterMenu] = useState<{ col: number, bounds: Rectangle } | null>(null);

    const getColumnId = (col: number) => {
        switch (col) {
            case 0: return "marketplace";
            case 1: return null; // Image - no filter/sort
            case 2: return "asin";
            case 3: return "sku";
            case 4: return "productName";
            case 5: return "productCost";
            case 6: return "updatedAt";
            default: return null;
        }
    };

    const getFacets = (colId: string) => {
        const values = new Set<string>();
        allRows.forEach(row => {
            const val = (row as any)[colId];
            if (colId === "tags" && Array.isArray(val)) {
                val.forEach(v => values.add(String(v)));
            } else if (val !== null && val !== undefined) {
                values.add(String(val));
            }
        });
        return Array.from(values).sort();
    };

    const handleSort = (colId: string, direction: "asc" | "desc" | null) => {
        if (!setSorting) return;
        if (!direction) {
            setSorting([]);
        } else {
            setSorting([{ id: colId, desc: direction === "desc" }]);
        }
    };

    const onHeaderClicked = useCallback((col: number, event: any) => {
        // event is GridHeaderClickedEventArgs
        const { bounds } = event;
        const colId = getColumnId(col);
        if (colId) {
            setFilterMenu({ col, bounds });
        }
    }, []);

    const getMarketplaceFlag = (marketplace: string | undefined): string => {
        const flags: Record<string, string> = {
            "DE": "🇩🇪",
            "UK": "🇬🇧",
            "FR": "🇫🇷",
            "IT": "🇮🇹",
            "ES": "🇪🇸",
            "US": "🇺🇸"
        };
        return flags[marketplace || ""] || "🏳️";
    };

    const formatUpdatedAt = (date: Date | null | undefined): string => {
        if (!date) return "-";
        const d = new Date(date);
        // Check for 1970 dates (epoch) or very old dates
        if (d.getFullYear() <= 1970) return "-";
        return d.toISOString().replace('T', ' ').substring(0, 19);
    };

    const getCellContent = useCallback((cell: Item): GridCell => {
        if (!cell) return { kind: GridCellKind.Loading, allowOverlay: false };
        const [col, row] = cell;
        const rowData = rows[row];

        if (!rowData) {
            return { kind: GridCellKind.Loading, allowOverlay: false };
        }

        switch (col) {
            case 0: // Marketplace
                const flag = getMarketplaceFlag(rowData.marketplace);
                return {
                    kind: GridCellKind.Text,
                    data: rowData.marketplace || "",
                    displayData: `${flag} ${rowData.marketplace || ""}`,
                    readonly: true,
                    allowOverlay: true
                };
            case 1: // Image
                return {
                    kind: GridCellKind.Image,
                    data: [rowData.imageUrl || ""],
                    allowOverlay: false,
                    readonly: true
                };
            case 2: // ASIN
                return { kind: GridCellKind.Text, data: rowData.asin, displayData: rowData.asin, readonly: true, allowOverlay: true };
            case 3: // SKU
                return { kind: GridCellKind.Text, data: rowData.sku, displayData: rowData.sku, readonly: true, allowOverlay: true };
            case 4: // Product Name
                return { kind: GridCellKind.Text, data: rowData.productName || "", displayData: rowData.productName || "", readonly: true, allowOverlay: true };
            case 5: // Cost
                const cost = rowData.productCost;
                const isChanged = rowData.source === "manual" || rowData.source === "pasted";
                return {
                    kind: GridCellKind.Number,
                    data: cost ?? 0,
                    displayData: (cost ?? 0).toFixed(2),
                    readonly: false,
                    allowOverlay: true,
                    themeOverride: isChanged ? {
                        bgCell: "#3f2c06",
                    } : undefined
                };
            case 6: // Updated At
                return {
                    kind: GridCellKind.Text,
                    data: formatUpdatedAt(rowData.updatedAt),
                    displayData: formatUpdatedAt(rowData.updatedAt),
                    readonly: true,
                    allowOverlay: true
                };
            default:
                return { kind: GridCellKind.Text, data: "", displayData: "", allowOverlay: true };
        }
    }, [rows]);

    const onCellEdited = useCallback((cell: Item, newValue: EditableGridCell) => {
        const [col, row] = cell;
        // Cost is now at index 5
        if (col === 5 && newValue.kind === GridCellKind.Number) {
            const val = newValue.data;
            onRowUpdate(row, val === undefined ? null : val);
        }
    }, [onRowUpdate]);

    const onFillPattern = useCallback((event: any) => {
        const { patternSource, fillDestination } = event;
        if (!onBulkUpdate) return;

        // Check if Cost column (index 5) is in the destination
        if (fillDestination.x > 5 || (fillDestination.x + fillDestination.width) <= 5) return;

        const updates: { rowIndex: number, val: number | null }[] = [];

        // We only care about Cost column.
        // Source value comes from the source range. 
        // For simple fill down, we can take the first row of source.
        const sourceRowIdx = patternSource.y;
        const sourceRow = rows[sourceRowIdx];
        if (!sourceRow) return;
        const sourceValue = sourceRow.productCost;

        // Iterate destination rows
        for (let r = fillDestination.y; r < fillDestination.y + fillDestination.height; r++) {
            updates.push({ rowIndex: r, val: sourceValue });
        }

        if (updates.length > 0) {
            onBulkUpdate(updates);
        }
    }, [rows, onBulkUpdate]);

    const getCellsForSelection = useCallback((selection: GridSelection): (() => GridCell[][]) => {
        const { range } = selection.current || {};
        if (!range) return () => [];

        return () => {
            if (!range) return []; // Guard against undefined range access
            const cells: GridCell[][] = [];
            for (let y = range.y; y < range.y + range.height; y++) {
                const row: GridCell[] = [];
                for (let x = range.x; x < range.x + range.width; x++) {
                    row.push(getCellContent([x, y]));
                }
                cells.push(row);
            }
            return cells;
        };
    }, [getCellContent]);

    return (
        <div className="h-full w-full border rounded-md overflow-hidden bg-background relative">
            <DataEditor
                getCellContent={getCellContent}
                // @ts-ignore
                getCellsForSelection={getCellsForSelection}
                columns={columns}
                rows={rows.length}
                onCellEdited={onCellEdited}
                smoothScrollX={true}
                smoothScrollY={true}
                width="100%"
                height="100%"
                rowMarkers="number"
                headerHeight={40}
                rowHeight={40}
                onFillPattern={onFillPattern}
                fillHandle={true}
                onHeaderClicked={onHeaderClicked}
                theme={{
                    bgCell: "#1e2433", // Brandflow Card BG
                    bgHeader: "#1a1f2e", // Brandflow Secondary BG
                    textDark: "#ffffff", // Foreground
                    textHeader: "#94a3b8", // Muted Foreground
                    textLight: "#ffffff", // Light text
                    borderColor: "#374151", // Brandflow Border
                    accentColor: "#0472FD", // Brandflow Blue
                    bgHeaderHasFocus: "#1a1f2e",
                    bgHeaderHovered: "#2d3548",
                    textHeaderSelected: "#ffffff",

                    // Input / Edit
                    bgBubble: "#2d3548",
                    textBubble: "#e2e8f0",
                }}
            />
            {filterMenu && (() => {
                const colId = getColumnId(filterMenu.col);
                if (!colId) return null;
                const facets = getFacets(colId);
                const currentSort = sorting?.find(s => s.id === colId);
                const sortDirection = currentSort ? (currentSort.desc ? "desc" : "asc") : null;

                return (
                    <Popover open={true} onOpenChange={() => setFilterMenu(null)}>
                        <PopoverTrigger asChild>
                            <div
                                style={{
                                    position: "fixed",
                                    left: filterMenu.bounds.x,
                                    top: filterMenu.bounds.y + filterMenu.bounds.height,
                                    width: filterMenu.bounds.width,
                                    height: 0
                                }}
                            />
                        </PopoverTrigger>
                        <PopoverContent className="w-[200px] p-0" align="start">
                            <ColumnFilterContent
                                title={columns[filterMenu.col].title}
                                columnId={colId}
                                activeFilters={activeFilters}
                                setActiveFilters={setActiveFilters}
                                facets={facets}
                                onClose={() => setFilterMenu(null)}
                                onSort={(dir) => handleSort(colId, dir)}
                                sortDirection={sortDirection}
                            />
                        </PopoverContent>
                    </Popover>
                );
            })()}
        </div>
    );
}

export default React.memo(GlideVariant);