"use client";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { ProductCostRow } from "@/lib/types";
import { Loader2 } from "lucide-react";
import { useState } from "react";

interface ReviewChangesDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    rows: ProductCostRow[];
    onConfirm: () => Promise<void>;
}

export function ReviewChangesDialog({
    open,
    onOpenChange,
    rows,
    onConfirm,
}: ReviewChangesDialogProps) {
    const [isSaving, setIsSaving] = useState(false);

    const handleConfirm = async () => {
        setIsSaving(true);
        await onConfirm();
        setIsSaving(false);
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Review Changes</DialogTitle>
                    <DialogDescription>
                        You are about to update costs for <strong>{rows.length}</strong> items.
                        Please review the details below.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex-1 overflow-hidden border rounded-md relative bg-muted/10">
                    <ScrollArea className="h-[400px]">
                        <Table>
                            <TableHeader className="sticky top-0 bg-background z-10">
                                <TableRow>
                                    <TableHead className="w-[120px]">ASIN</TableHead>
                                    <TableHead>SKU</TableHead>
                                    <TableHead className="text-right w-[120px]">New Cost</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {rows.map((row) => (
                                    <TableRow key={row.rowIndex}>
                                        <TableCell className="font-mono text-sm">{row.asin}</TableCell>
                                        <TableCell className="text-sm">{row.sku}</TableCell>
                                        <TableCell className="text-right font-medium">
                                            <div className="flex items-center justify-end gap-2">
                                                {row.originalCost !== undefined && row.originalCost !== row.productCost && (
                                                    <>
                                                        <span className="text-muted-foreground line-through decoration-red-500/50 decoration-2">
                                                            ${row.originalCost?.toFixed(2) ?? "0.00"}
                                                        </span>
                                                        <span className="text-muted-foreground text-xs">→</span>
                                                    </>
                                                )}
                                                <span className="text-green-700 font-bold">
                                                    ${row.productCost?.toFixed(2)}
                                                </span>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </ScrollArea>
                </div>

                <DialogFooter className="mt-4">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button onClick={handleConfirm} disabled={isSaving}>
                        {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Confirm Update
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
