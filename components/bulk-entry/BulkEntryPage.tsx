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

import GlideVariant from "./GlideVariant";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    Table as TableIcon,
    Sidebar,
    Filter,
    ArrowLeft,
    Check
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
    const [viewMode, setViewMode] = useState<"table" | "glide">("glide");
    const [isReviewOpen, setIsReviewOpen] = useState(false);
    const [rowsToSave, setRowsToSave] = useState<ProductCostRow[]>([]);
    const [hasMounted, setHasMounted] = useState(false);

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
        // If no filters, always return all rows (reactive to edits)
        if (Object.keys(activeFilters).length === 0) return rows;
        // Return rows that are in the whitelist
        return rows.filter(r => filteredAsins.has(r.asin));
    }, [rows, filteredAsins, activeFilters]);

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

    const handleBulkPaste = (text: string, mode: "3-col" | "1-col") => {
        const lines = text.trim().split(/\r?\n/).filter(l => l.trim() !== "");

        const applyUpdates = (newRows: ProductCostRow[], count: number) => {
            setRows(newRows);
            // UX: Bulk Import is treated as an immediate "Commit".
            // We do not set 'source' to 'pasted', so these don't appear in the Floating Bar.
            // They are considered "Saved".
            toast.success(`Successfully imported and saved ${count} products.`);
        };

        if (mode === "3-col") {
            const result = parseContent(text);
            let updatedCount = 0;
            const newRows = [...rows];

            result.rows.forEach(pRow => {
                const matchIndex = newRows.findIndex(
                    r => r.asin === pRow.asin || r.sku === pRow.sku
                );
                if (matchIndex !== -1) {
                    newRows[matchIndex] = {
                        ...newRows[matchIndex],
                        productCost: pRow.productCost,
                        status: pRow.productCost ? "valid" : "invalid",
                        errors: pRow.productCost ? [] : [{ field: "productCost", message: "Missing cost" }],
                        source: undefined, // Clears any previous 'manual' flag too, effectively "Saving" it.
                        originalCost: pRow.productCost
                    };
                    updatedCount++;
                }
            });
            applyUpdates(newRows, updatedCount);

        } else {
            const filteredRows = table.getFilteredRowModel().rows;
            if (filteredRows.length === 0) {
                toast.error("No filtered rows visible to apply costs to.");
                return;
            }
            const costs = lines.map(line => {
                const cleaned = line.replace(/[$€£¥₺]/g, "").replace(/,/g, ".").trim();
                return parseFloat(cleaned);
            });

            const newRows = [...rows];
            let appliedCount = 0;

            for (let i = 0; i < Math.min(costs.length, filteredRows.length); i++) {
                const targetRow = filteredRows[i].original;
                const absoluteIndex = targetRow.rowIndex - 1;

                const cost = costs[i];
                if (!isNaN(cost) && newRows[absoluteIndex]) {
                    newRows[absoluteIndex] = {
                        ...newRows[absoluteIndex],
                        productCost: cost,
                        status: "valid",
                        errors: [],
                        source: undefined, // Immediate Save
                        originalCost: cost
                    };
                    appliedCount++;
                }
            }
            applyUpdates(newRows, appliedCount);
        }
    };

    if (!hasMounted) {
        return null;
    }

    return (
        <TooltipProvider>
            <div className="container mx-auto py-8 max-w-[1400px] h-screen flex flex-col relative">
                <div className="flex items-center justify-between mb-6 shrink-0">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Product Costs</h1>
                        <p className="text-muted-foreground">Manage and bulk update product costs.</p>
                    </div>
                    <div className="flex gap-3 items-center">
                        <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as any)} className="w-[300px]">
                            <TabsList className="grid w-full grid-cols-2">
                                <TabsTrigger value="table" className="flex gap-2">
                                    <TableIcon className="h-4 w-4" />
                                    Table
                                </TabsTrigger>
                                <TabsTrigger value="glide" className="flex gap-2">
                                    <Sidebar className="h-4 w-4" />
                                    Glide
                                </TabsTrigger>
                            </TabsList>
                        </Tabs>


                        <BulkPasteDialog
                            onPaste={handleBulkPaste}
                            filteredRows={table.getFilteredRowModel().rows}
                            allRows={rows}
                        />
                        {/* Header Save Button REMOVED */}
                    </div>
                </div>

                <div className="mb-4 flex items-center justify-between">
                    <StatsSummary total={stats.total} valid={stats.valid} missing={stats.missing} />


                </div>

                <div className="flex-1 overflow-hidden pb-16">
                    {viewMode === "table" ? (
                        <DataTable columns={columns} table={table} />
                    ) : (
                        (() => {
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
                        })()
                    )}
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
