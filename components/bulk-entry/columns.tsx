"use client"

import { ColumnDef } from "@tanstack/react-table"
import { ProductCostRow } from "@/lib/types"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react"
import { cn } from "@/lib/utils"

import { DataTableColumnHeader } from "./DataTableColumnHeader"

interface TableMeta {
    updateData: (rowIndex: number, columnId: string, value: string) => void
    activeFilters?: Record<string, string[]>
    setActiveFilters?: (filters: any) => void
}

export const columns: ColumnDef<ProductCostRow>[] = [
    {
        id: "select",
        header: ({ table }) => (
            <Checkbox
                checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
                onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
                aria-label="Select all"
            />
        ),
        cell: ({ row }) => (
            <Checkbox
                checked={row.getIsSelected()}
                onCheckedChange={(value) => row.toggleSelected(!!value)}
                aria-label="Select row"
            />
        ),
        enableSorting: false,
        enableHiding: false,
    },
    {
        header: "#",
        accessorKey: "rowIndex",
        cell: ({ row }) => <span className="text-muted-foreground font-mono text-xs">{row.index + 1}</span>,
        enableSorting: false,
    },
    {
        accessorKey: "asin",
        header: ({ column, table }) => <DataTableColumnHeader column={column} table={table} title="ASIN" />,
        cell: ({ row }) => (
            <div className="font-mono text-sm">{row.getValue("asin")}</div>
        ),
        // Faceted filter Logic: valid if row value is IN the selected values array
        filterFn: (row, id, value) => {
            // value in this context comes from TanStack's internal state. 
            // But we are managing state externally in BulkEntryPage.
            // HOWEVER, since we pass filteredRows to the table, we don't *really* rely 
            // on TanStack's getFilteredRowModel for the *data*.
            // BUT if we want headers to show active filter state, they read from meta.
            return true;
        },
    },
    {
        accessorKey: "sku",
        header: ({ column, table }) => <DataTableColumnHeader column={column} table={table} title="SKU" />,
        cell: ({ row }) => (
            <div className="text-sm font-medium">{row.getValue("sku")}</div>
        ),
    },
    {
        accessorKey: "productName",
        header: ({ column, table }) => <DataTableColumnHeader column={column} table={table} title="Product Name" />,
        cell: ({ row }) => (
            <div className="text-sm truncate max-w-[200px]" title={row.getValue("productName")}>{row.getValue("productName")}</div>
        ),
    },
    {
        accessorKey: "tags",
        header: ({ column, table }) => <DataTableColumnHeader column={column} table={table} title="Tags" />,
        cell: ({ row }) => {
            const tags = row.getValue("tags") as string[];
            return (
                <div className="flex flex-wrap gap-1">
                    {tags?.map(t => <Badge key={t} variant="secondary" className="text-[10px] px-1 h-5">{t}</Badge>)}
                </div>
            )
        },
    },
    {
        accessorKey: "productCost",
        header: ({ column, table }) => <DataTableColumnHeader column={column} table={table} title="Cost" />,
        cell: ({ row, table }) => {
            const cost = row.original.productCost;
            const meta = table.options.meta as TableMeta;

            return (
                <Input
                    type="number"
                    className="h-8 w-32"
                    placeholder="0.00"
                    value={cost ?? ""}
                    onChange={(e) => meta?.updateData(row.index, "productCost", e.target.value)}
                />
            )
        }
    },
    {
        id: "status",
        header: "Status",
        cell: ({ row }) => {
            const status = row.original.status;
            const errors = row.original.errors;
            const warnings = row.original.warnings;

            if (status === "valid") {
                return (
                    <Badge variant="outline" className="bg-green-50 text-green-700 hover:bg-green-100 border-green-200 gap-1 h-6">
                        <CheckCircle2 className="h-3 w-3" /> Valid
                    </Badge>
                )
            }

            if (status === "invalid") {
                return (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <span className="inline-flex cursor-default">
                                <Badge variant="destructive" className="gap-1 h-6">
                                    <AlertCircle className="h-3 w-3" /> Invalid
                                </Badge>
                            </span>
                        </TooltipTrigger>
                        <TooltipContent className="bg-destructive text-destructive-foreground">
                            {errors?.map((e, i) => <div key={i}>• {e.message}</div>)}
                        </TooltipContent>
                    </Tooltip>
                )
            }

            if (status === "warning") {
                return (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <span className="inline-flex cursor-default">
                                <Badge variant="outline" className="bg-yellow-50 text-yellow-700 hover:bg-yellow-100 border-yellow-200 gap-1 h-6">
                                    <AlertTriangle className="h-3 w-3" /> Warning
                                </Badge>
                            </span>
                        </TooltipTrigger>
                        <TooltipContent className="text-yellow-700 bg-yellow-50 border-yellow-200">
                            {warnings?.map((w, i) => <div key={i}>• {w.message}</div>)}
                        </TooltipContent>
                    </Tooltip>
                )
            }
            return null;
        }
    }
]
