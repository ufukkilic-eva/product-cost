"use client"

import * as React from "react"
import {
    ColumnDef,
    flexRender,
    Table as ReactTableInstance
} from "@tanstack/react-table"

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react"
import { DataTableFacetedFilter } from "./DataTableFacetedFilter"

interface DataTableProps<TData, TValue> {
    columns: ColumnDef<TData, TValue>[]
    table: ReactTableInstance<TData>
}

export function DataTable<TData, TValue>({
    columns,
    table,
}: DataTableProps<TData, TValue>) {

    // Compute unique values for facets derived from the full dataset meta
    // In efficient impl, this should be done once or server-side.
    // For 500 rows client side, doing it here is fine.
    const uniqueASINs = React.useMemo(() => {
        const rows = table.getCoreRowModel().rows;
        const set = new Set<string>();
        rows.forEach(row => {
            const val = row.getValue("asin") as string;
            if (val) set.add(val);
        });
        return Array.from(set).map(val => ({ label: val, value: val }));
    }, [table.getCoreRowModel().rows]);

    const uniqueSKUs = React.useMemo(() => {
        const rows = table.getCoreRowModel().rows;
        const set = new Set<string>();
        rows.forEach(row => {
            const val = row.getValue("sku") as string;
            if (val) set.add(val);
        });
        return Array.from(set).map(val => ({ label: val, value: val }));
    }, [table.getCoreRowModel().rows]);

    return (
        <div className="space-y-4">
            {/* Search Header */}
            <div className="flex items-center gap-2">
                {table.getColumn("sku") && (
                    <DataTableFacetedFilter
                        column={table.getColumn("sku")}
                        title="Filter SKU"
                        options={uniqueSKUs}
                    />
                )}
                {table.getColumn("asin") && (
                    <DataTableFacetedFilter
                        column={table.getColumn("asin")}
                        title="Filter ASIN"
                        options={uniqueASINs}
                    />
                )}

                <div className="flex-1" />
                <span className="text-sm text-muted-foreground mr-4">
                    Showing {table.getFilteredRowModel().rows.length} of {table.getRowModel().rows.length} rows
                </span>
            </div>

            {/* Table */}
            <div className="rounded-md border h-[calc(100vh-350px)] overflow-auto relative">
                <Table>
                    <TableHeader className="sticky top-0 bg-muted/90 z-10 backdrop-blur">
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id}>
                                {headerGroup.headers.map((header) => {
                                    return (
                                        <TableHead key={header.id}>
                                            {header.isPlaceholder
                                                ? null
                                                : flexRender(
                                                    header.column.columnDef.header,
                                                    header.getContext()
                                                )}
                                        </TableHead>
                                    )
                                })}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {table.getRowModel().rows?.length ? (
                            table.getRowModel().rows.map((row) => (
                                <TableRow
                                    key={row.id}
                                    data-state={row.getIsSelected() && "selected"}
                                >
                                    {row.getVisibleCells().map((cell) => (
                                        <TableCell key={cell.id}>
                                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={columns.length} className="h-24 text-center">
                                    No results.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Footer Pagination */}
            <div className="flex items-center justify-between px-2">
                <div className="flex-1 text-sm text-muted-foreground">
                    {table.getFilteredSelectedRowModel().rows.length} of{" "}
                    {table.getFilteredRowModel().rows.length} row(s) selected.
                </div>
                <div className="flex items-center space-x-2 lg:space-x-8">
                    <div className="flex items-center space-x-2">
                        <p className="text-sm font-medium">Rows per page</p>
                        <select
                            value={table.getState().pagination.pageSize}
                            onChange={e => {
                                table.setPageSize(Number(e.target.value))
                            }}
                            className="h-8 w-[70px] rounded-md border border-input bg-transparent px-2 py-1 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                        >
                            {[50, 100, 200, 500].map(pageSize => (
                                <option key={pageSize} value={pageSize}>
                                    {pageSize}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex w-[100px] items-center justify-center text-sm font-medium">
                        Page {table.getState().pagination.pageIndex + 1} of{" "}
                        {table.getPageCount()}
                    </div>
                    <div className="flex items-center space-x-2">
                        <Button
                            variant="outline"
                            className="hidden h-8 w-8 p-0 lg:flex"
                            onClick={() => table.setPageIndex(0)}
                            disabled={!table.getCanPreviousPage()}
                        >
                            <span className="sr-only">Go to first page</span>
                            <ChevronsLeft className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="outline"
                            className="h-8 w-8 p-0"
                            onClick={() => table.previousPage()}
                            disabled={!table.getCanPreviousPage()}
                        >
                            <span className="sr-only">Go to previous page</span>
                            <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="outline"
                            className="h-8 w-8 p-0"
                            onClick={() => table.nextPage()}
                            disabled={!table.getCanNextPage()}
                        >
                            <span className="sr-only">Go to next page</span>
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="outline"
                            className="hidden h-8 w-8 p-0 lg:flex"
                            onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                            disabled={!table.getCanNextPage()}
                        >
                            <span className="sr-only">Go to last page</span>
                            <ChevronsRight className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    )
}
