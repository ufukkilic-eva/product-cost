"use client";

import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { ProductCostRow } from "@/lib/types";
import { generateMockData } from "@/lib/mock-data";
import { parseContent } from "@/lib/parser";

import {
    useReactTable,
    getCoreRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    getFilteredRowModel,
    SortingState,
    ColumnFiltersState,
    VisibilityState,
} from "@tanstack/react-table";

import { Button } from "@/components/ui/button";
import { StatsSummary } from "./StatsSummary";
import { DataTable } from "./DataTable";
import { columns } from "./columns";
import { BulkPasteDialog } from "./BulkPasteDialog";
import { ReviewChangesDialog } from "./ReviewChangesDialog";
import { Save, RefreshCcw, AlertCircle } from "lucide-react";
import { TooltipProvider } from "@/components/ui/tooltip";

import dynamic from "next/dynamic";
const GlideVariant = dynamic(() => import("./GlideVariant"), {
    loading: () => <div className="flex items-center justify-center h-full text-muted-foreground">Loading Grid...</div>,
    ssr: false
});

import {
    Filter,
    ArrowLeft,
    Check,
    ClipboardList
} from "lucide-react";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export default function BulkEntryPage() {
    const [rows, setRows] = useState<ProductCostRow[]>([]);
    const [isReviewOpen, setIsReviewOpen] = useState(false);
    const [rowsToSave, setRowsToSave] = useState<ProductCostRow[]>([]);
    const [hasMounted, setHasMounted] = useState(false);
    const [costFilter, setCostFilter] = useState<"all" | "with-cost" | "missing-cost">("all");

    // Stats Calculation
    const stats = useMemo(() => {
        const validCount = rows.filter(r => r.productCost !== null).length;
        return {
            total: rows.length,
            valid: validCount,
            missing: rows.length - validCount
        };
    }, [rows]);

    // Table State
    const [sorting, setSorting] = useState<SortingState>([])
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
    const [rowSelection, setRowSelection] = useState({})
    const [pagination, setPagination] = useState({
        pageIndex: 0,
        pageSize: 50,
    })

    // Initialize with mock data
    useEffect(() => {
        setHasMounted(true);
        setRows(generateMockData());
    }, []);

    // Derived state for changelog
    const changedRows = useMemo(() => {
        return rows.filter(
            r => (r.source === 'manual' || r.source === 'pasted')
        );
    }, [rows]);

    const hasChanges = changedRows.length > 0;

    // Handlers
    const handleReviewTrigger = () => {
        // Filter for valid changes only for saving
        const validChanges = changedRows.filter(r => r.status === 'valid' && r.productCost !== null);

        if (validChanges.length === 0) {
            // If we have changes but none are valid (e.g. user deleted a cost -> invalid), alert them?
            // Or technically we might want to allow saving "removals" (null costs).
            // For this MVP, we only save valid costs.
            toast.error("You have changes, but none are valid costs to save.");
            return;
        }
        setRowsToSave(validChanges);
        setIsReviewOpen(true);
    };

    const handleDiscard = () => {
        // Confirm? Nah, just do it for now or use simple confirm.
        if (window.confirm("Are you sure you want to discard all changes? This will reset the table.")) {
            setRows(generateMockData());
            toast.info("Changes discarded. Data reset.");
        }
    };

    const handleConfirmSave = async () => {
        // Mock API latency
        await new Promise((resolve) => setTimeout(resolve, 1500));

        toast.success(`Successfully updated ${rowsToSave.length} products.`);
        // In real app: setRows(fetchedNewData) or clear 'source' flags.
        // For mock: clear 'source' flags AND update originalCost to new cost
        setRows(oldResponse => oldResponse.map(r => {
            if ((r.source === "manual" || r.source === "pasted") && r.status === "valid") {
                return {
                    ...r,
                    source: undefined,
                    originalCost: r.productCost
                };
            }
            return r;
        }));
    };


    const updateRowData = (rowIndex: number, columnId: string, value: string) => {
        setRows(old => {
            const newRows = [...old];
            if (columnId === "productCost") {
                const cleaned = value.replace(/[^0-9.,]/g, "").replace(",", ".");
                const num = parseFloat(cleaned);
                const targetRow = newRows[rowIndex];
                const updatedRow = {
                    ...targetRow,
                    productCost: isNaN(num) ? null : num,
                    source: "manual" as const
                };
                const validStatus = updatedRow.productCost ? "valid" : "invalid";
                updatedRow.status = validStatus as any;
                updatedRow.errors = updatedRow.productCost ? [] : [{ field: "productCost", message: "Missing cost" }];
                newRows[rowIndex] = updatedRow;
            }
            return newRows;
        });
    };

    const updateBulkRowData = (updates: { rowIndex: number, columnId: string, value: string }[]) => {
        setRows(old => {
            const newRows = [...old];
            let changed = false;

            updates.forEach(({ rowIndex, columnId, value }) => {
                if (columnId === "productCost") {
                    const cleaned = value.toString().replace(/[^0-9.,]/g, "").replace(",", ".");
                    const num = parseFloat(cleaned);
                    // Only update if changed
                    if (newRows[rowIndex]?.productCost !== (isNaN(num) ? null : num)) {
                        const targetRow = newRows[rowIndex];
                        const updatedRow = {
                            ...targetRow,
                            productCost: isNaN(num) ? null : num,
                            source: "manual" as const
                        };
                        const validStatus = updatedRow.productCost ? "valid" : "invalid";
                        updatedRow.status = validStatus as any;
                        updatedRow.errors = updatedRow.productCost ? [] : [{ field: "productCost", message: "Missing cost" }];
                        newRows[rowIndex] = updatedRow;
                        changed = true;
                    }
                }
            });

            return changed ? newRows : old;
        });
    };

    // --- Filtering Logic ---
    const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>({});

    // Excel-like behavior: Filter whitelist is calculated when filters change or row count changes.
    // It is NOT recalculated when row content (costs) changes, preventing rows from vanishing locally during edits.
    const filteredAsins = useMemo(() => {
        const matchingIds = new Set<string>();
        rows.forEach(row => {
            const matches = Object.entries(activeFilters).every(([key, values]) => {
                if (!values.length) return true;
                let cellValue = "";
                if (key === "productCost") cellValue = row.productCost?.toString() ?? "";
                else if (key === "tags") {
                    return values.some(v => (row.tags || []).includes(v));
                }
                else cellValue = (row as any)[key]?.toString() ?? "";
                return values.includes(cellValue);
            });
            if (matches) matchingIds.add(row.asin);
        });
        return matchingIds;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeFilters, rows.length]);

    const filteredRows = useMemo(() => {
        let result = rows;

        // Apply activeFilters if any
        if (Object.keys(activeFilters).length > 0) {
            result = result.filter(r => filteredAsins.has(r.asin));
        }

        // Apply cost filter
        if (costFilter === "with-cost") {
            result = result.filter(r => r.productCost !== null && r.productCost !== undefined);
        } else if (costFilter === "missing-cost") {
            result = result.filter(r => r.productCost === null || r.productCost === undefined);
        }

        return result;
    }, [rows, filteredAsins, activeFilters, costFilter]);

    const getUniqueValues = (key: string) => {
        const set = new Set<string>();
        rows.forEach(row => {
            if (key === "tags") {
                (row.tags || []).forEach(t => set.add(t));
            } else if (key === "productCost") {
                set.add(row.productCost?.toString() ?? "(Empty)");
            } else {
                set.add((row as any)[key]?.toString() ?? "(Empty)");
            }
        });
        return Array.from(set).sort();
    };

    const [filterOpen, setFilterOpen] = useState(false);
    const [currentFilterCol, setCurrentFilterCol] = useState<string | null>(null);

    // Helper to map view index to real index for updates
    const handleFilteredUpdate = (filteredIndex: number, colId: string, val: string) => {
        const row = filteredRows[filteredIndex];
        if (!row) return;
        // Assuming rowIndex is 1-based index from source
        const realIndex = rows.findIndex(r => r.asin === row.asin);
        if (realIndex !== -1) {
            updateRowData(realIndex, colId, val);
        }
    };

    const handleFilteredBulkUpdate = (updates: { rowIndex: number, columnId: string, value: string }[]) => {
        const realUpdates = updates.map(u => {
            const row = filteredRows[u.rowIndex];
            if (!row) return null;
            const realIndex = rows.findIndex(r => r.asin === row.asin);
            return realIndex !== -1 ? { rowIndex: realIndex, columnId: u.columnId, value: u.value } : null;
        }).filter(u => u !== null) as { rowIndex: number, columnId: string, value: string }[];

        updateBulkRowData(realUpdates);
    };

    const tableMeta = useMemo(() => ({
        updateData: updateRowData,
        activeFilters,
        setActiveFilters
    }), [activeFilters]);

    const table = useReactTable({
        data: filteredRows,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        onSortingChange: setSorting,
        onColumnFiltersChange: setColumnFilters,
        onColumnVisibilityChange: setColumnVisibility,
        onRowSelectionChange: setRowSelection,
        onPaginationChange: setPagination,
        state: {
            sorting,
            columnFilters,
            columnVisibility,
            rowSelection,
            pagination
        },
        meta: tableMeta
    });

    const handleBulkPaste = (text: string, mode: "3-col" | "1-col", marketplace?: string) => {
        const applyUpdates = (newRows: ProductCostRow[], count: number) => {
            setRows(newRows);
            toast.success(`Successfully imported and saved ${count} products.`);
        };

        const result = parseContent(text);
        let updatedCount = 0;
        const newRows = [...rows];

        // Filter target rows by marketplace if specified
        const targetRowIndices = marketplace
            ? rows.map((r, i) => r.marketplace === marketplace ? i : -1).filter(i => i !== -1)
            : rows.map((_, i) => i);

        result.rows.forEach(pRow => {
            // Find match only within target rows (filtered by marketplace)
            const matchIndex = newRows.findIndex((r, i) =>
                targetRowIndices.includes(i) && (r.asin === pRow.asin || r.sku === pRow.sku)
            );

            if (matchIndex !== -1) {
                newRows[matchIndex] = {
                    ...newRows[matchIndex],
                    productCost: pRow.productCost,
                    status: pRow.productCost ? "valid" : "invalid",
                    errors: pRow.productCost ? [] : [{ field: "productCost", message: "Missing cost" }],
                    source: undefined,
                    originalCost: pRow.productCost,
                    updatedAt: new Date()
                };
                updatedCount++;
            }
        });

        applyUpdates(newRows, updatedCount);
    };

    // Get unique marketplaces for the dialog
    const uniqueMarketplaces = useMemo(() => {
        const set = new Set<string>();
        rows.forEach(row => {
            if (row.marketplace) set.add(row.marketplace);
        });
        return Array.from(set).sort();
    }, [rows]);

    if (!hasMounted) {
        return null;
    }

    return (
        <TooltipProvider>
            <div className="container mx-auto py-8 max-w-[1600px] h-screen flex flex-col relative">
                {/* Breadcrumb */}
                <div className="text-sm text-muted-foreground mb-2">
                    Product Analytics <span className="mx-2">›</span> <span className="text-foreground font-medium">Product Cost</span>
                </div>

                {/* Page Header */}
                <div className="mb-6 shrink-0">
                    <h1 className="text-2xl font-bold tracking-tight">Product Cost</h1>
                    <p className="text-muted-foreground">Manage product costs across all marketplaces with spreadsheet-like editing</p>
                </div>

                {/* Search & Stats Row */}
                <div className="mb-4 flex items-center justify-between gap-4">
                    <div className="flex-1 max-w-md">
                        <input
                            type="text"
                            placeholder="Search by product name, ASIN, SKU..."
                            className="w-full px-4 py-2 rounded-md border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                    </div>
                    <StatsSummary total={stats.total} valid={stats.valid} missing={stats.missing} />
                </div>

                {/* Main Card */}
                <div className="flex-1 overflow-hidden pb-16 border rounded-lg bg-card">
                    {/* Card Header */}
                    <div className="flex items-center justify-between px-4 py-3 border-b">
                        <div className="flex items-center gap-4">
                            <h2 className="font-semibold">Product costs</h2>
                            {/* Cost Filter Tabs */}
                            <div className="flex items-center gap-1 bg-muted rounded-md p-1">
                                <button
                                    onClick={() => setCostFilter("all")}
                                    className={cn(
                                        "px-3 py-1 text-sm rounded transition-colors",
                                        costFilter === "all"
                                            ? "bg-background text-foreground shadow-sm"
                                            : "text-muted-foreground hover:text-foreground"
                                    )}
                                >
                                    All
                                </button>
                                <button
                                    onClick={() => setCostFilter("with-cost")}
                                    className={cn(
                                        "px-3 py-1 text-sm rounded transition-colors",
                                        costFilter === "with-cost"
                                            ? "bg-background text-foreground shadow-sm"
                                            : "text-muted-foreground hover:text-foreground"
                                    )}
                                >
                                    With Cost
                                </button>
                                <button
                                    onClick={() => setCostFilter("missing-cost")}
                                    className={cn(
                                        "px-3 py-1 text-sm rounded transition-colors",
                                        costFilter === "missing-cost"
                                            ? "bg-background text-foreground shadow-sm"
                                            : "text-muted-foreground hover:text-foreground"
                                    )}
                                >
                                    Missing Cost
                                </button>
                            </div>
                        </div>
                        <BulkPasteDialog
                            onPaste={handleBulkPaste}
                            filteredRows={table.getFilteredRowModel().rows}
                            allRows={rows}
                            marketplaces={uniqueMarketplaces}
                        />
                    </div>

                    {/* Grid */}
                    <div className="h-[calc(100%-60px)]">
                        {(() => {
                            const sortedRows = table.getPrePaginationRowModel().rows.map(r => r.original);
                            return (
                                <GlideVariant
                                    rows={sortedRows}
                                    allRows={rows}
                                    activeFilters={activeFilters}
                                    setActiveFilters={setActiveFilters}
                                    sorting={sorting}
                                    setSorting={setSorting}
                                    onRowUpdate={(idx, val) => {
                                        const row = sortedRows[idx];
                                        if (!row) return;
                                        const realIndex = rows.findIndex(r => r.asin === row.asin);
                                        if (realIndex !== -1) {
                                            updateRowData(realIndex, "productCost", val?.toString() ?? "");
                                        }
                                    }}
                                    onBulkUpdate={(updates) => {
                                        const realUpdates = updates.map(u => {
                                            const row = sortedRows[u.rowIndex];
                                            if (!row) return null;
                                            const realIndex = rows.findIndex(r => r.asin === row.asin);
                                            return realIndex !== -1 ? { rowIndex: realIndex, columnId: "productCost", value: u.val?.toString() ?? "" } : null;
                                        }).filter(u => u !== null) as { rowIndex: number, columnId: string, value: string }[];
                                        updateBulkRowData(realUpdates);
                                    }}
                                    onFullUpdate={setRows}
                                />
                            );
                        })()}
                    </div>
                </div>

                {hasChanges && (
                    <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 w-full max-w-lg z-50 animate-in slide-in-from-bottom-4 duration-200">
                        <div className="bg-foreground text-background rounded-full shadow-2xl px-6 py-3 flex items-center justify-between border border-border/10">
                            <div className="flex items-center gap-2 text-sm font-medium">
                                <AlertCircle className="h-4 w-4 text-orange-400" />
                                <span>{changedRows.length} unsaved changes</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 text-muted-foreground hover:text-white hover:bg-white/10"
                                    onClick={handleDiscard}
                                >
                                    Discard
                                </Button>
                                <Button
                                    size="sm"
                                    className="h-8 bg-white text-black hover:bg-white/90 font-semibold"
                                    onClick={handleReviewTrigger}
                                >
                                    Review & Save
                                </Button>
                            </div>
                        </div>
                    </div>
                )}

                <ReviewChangesDialog
                    open={isReviewOpen}
                    onOpenChange={setIsReviewOpen}
                    rows={rowsToSave}
                    onConfirm={handleConfirmSave}
                />
            </div>
        </TooltipProvider>
    );
}
