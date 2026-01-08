import { Column, Table } from "@tanstack/react-table"
import { ArrowDown, ArrowUp, ChevronsUpDown, EyeOff, Filter, Check, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Badge } from "@/components/ui/badge"
import { useState, useMemo } from "react"
import { ProductCostRow } from "@/lib/types"
import { ColumnFilterContent } from "./ColumnFilterContent"

interface DataTableColumnHeaderProps<TData, TValue>
    extends React.HTMLAttributes<HTMLDivElement> {
    column: Column<TData, TValue>
    table: Table<TData>
    title: string
}

export function DataTableColumnHeader<TData, TValue>({
    column,
    table,
    title,
    className,
}: DataTableColumnHeaderProps<TData, TValue>) {
    if (!column.getCanSort() && !column.getCanFilter()) {
        return <div className={cn(className)}>{title}</div>
    }

    const [open, setOpen] = useState(false)

    // We use the passed table instance directly
    const meta = table.options.meta as any;
    const activeFilters = meta?.activeFilters || {};
    const setActiveFilters = meta?.setActiveFilters;

    const columnId = column.id;
    const currentFilters: string[] = activeFilters[columnId] || [];

    // Calculate unique values from the table data for this column
    // We use getCoreRowModel to get ALL rows (unfiltered by other columns potentially? Or filtered?)
    // Usually for faceted filters we want all possible values. 
    // Let's use getCoreRowModel for full dataset values.
    const facets = useMemo(() => {
        const values = new Set<string>();
        const allRows = table.getCoreRowModel().rows;
        allRows.forEach((row: any) => {
            const val = row.getValue(columnId);
            if (typeof val === 'string' || typeof val === 'number') {
                values.add(String(val));
            } else if (Array.isArray(val)) {
                val.forEach((v: any) => values.add(String(v)));
            }
        });
        return Array.from(values).sort();
    }, [table, columnId]);

    const handleSort = (dir: "asc" | "desc" | null) => {
        if (dir === "asc") column.toggleSorting(false);
        else if (dir === "desc") column.toggleSorting(true);
        else column.clearSorting();
    };

    const sortDirection = column.getIsSorted() as "asc" | "desc" | null;

    return (
        <div className={cn("flex items-center space-x-2", className)}>
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="-ml-3 h-8 data-[state=open]:bg-accent"
                    >
                        <span className="text-sm font-medium leading-none">{title}</span>
                        {sortDirection === "desc" ? (
                            <ArrowDown className="ml-2 h-4 w-4" />
                        ) : sortDirection === "asc" ? (
                            <ArrowUp className="ml-2 h-4 w-4" />
                        ) : (
                            <ChevronsUpDown className="ml-2 h-4 w-4 text-muted-foreground" />
                        )}
                        {currentFilters.length > 0 && (
                            <Badge variant="secondary" className="ml-2 rounded-sm px-1 font-normal h-5 border border-primary/20 bg-primary/10 text-primary">
                                {currentFilters.length}
                            </Badge>
                        )}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[200px] p-0" align="start">
                    <ColumnFilterContent
                        title={title}
                        columnId={columnId}
                        activeFilters={activeFilters}
                        setActiveFilters={setActiveFilters}
                        facets={facets}
                        onClose={() => setOpen(false)}
                        onSort={handleSort}
                        sortDirection={sortDirection}
                    />
                </PopoverContent>
            </Popover>
        </div>
    )
}
