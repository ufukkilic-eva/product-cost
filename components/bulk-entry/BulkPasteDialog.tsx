"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { ClipboardPaste, Info, ArrowLeft, AlertCircle, ChevronDown, Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ProductCostRow, Store } from "@/lib/types";
import { parseContent } from "@/lib/parser";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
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
import { Row } from "@tanstack/react-table";
import { cn } from "@/lib/utils";

interface BulkPasteDialogProps {
    onPaste: (text: string, mode: "3-col" | "1-col", storeId?: string) => void;
    filteredRows: Row<ProductCostRow>[];
    allRows: ProductCostRow[];
    stores?: Store[];
}

export function BulkPasteDialog({ onPaste, filteredRows, allRows, stores = [] }: BulkPasteDialogProps) {
    const [open, setOpen] = useState(false);
    const [step, setStep] = useState<"input" | "preview">("input");
    const [text, setText] = useState("");
    const [analysis, setAnalysis] = useState<{ type: "empty" | "1-col" | "3-col", rows: number, preview: string } | null>(null);
    const [previewData, setPreviewData] = useState<{ asin: string, sku: string, cost: number, currentCost?: number | null, status: "matched" | "unmatched" }[]>([]);
    const [selectedStore, setSelectedStore] = useState<Store | null>(null);
    const [storeOpen, setStoreOpen] = useState(false);

    const analyzeText = (input: string) => {
        if (!input || typeof input !== 'string' || !input.trim()) {
            setAnalysis(null);
            return;
        }
        const lines = input.trim().split(/\r?\n/).filter(line => line.trim() !== "");
        if (!lines || lines.length === 0) return;

        const firstLine = lines[0];
        const separator = firstLine.includes("\t") ? "\t" : (firstLine.includes(",") ? "," : null);
        const parts = separator ? firstLine.split(separator) : [firstLine];
        const isMultiColumn = parts.length > 1;

        setAnalysis({
            type: "3-col",
            rows: lines.length,
            preview: `Matching ${lines.length} rows by ASIN/SKU.`
        });
    };

    const handleChange = (val: string) => {
        setText(val);
        analyzeText(val);
    }

    const handleStoreSelect = (store: Store) => {
        setSelectedStore(store);
        setStoreOpen(false);
        // Re-analyze with new store
        if (text) {
            const lines = text.trim().split(/\r?\n/).filter(line => line.trim() !== "");
            if (lines.length > 0) {
                setAnalysis({
                    type: "3-col",
                    rows: lines.length,
                    preview: `Matching ${lines.length} rows by ASIN/SKU.`
                });
            }
        }
    };

    const handlePreview = () => {
        if (!analysis || analysis.type === "empty") return;

        const previews: typeof previewData = [];
        const result = parseContent(text);

        // Filter by store's country code if selected
        const targetRows = selectedStore
            ? allRows.filter(r => r.marketplace === selectedStore.countryCode)
            : allRows;

        result.rows.forEach(pRow => {
            const match = targetRows.find(r => r.asin === pRow.asin || r.sku === pRow.sku);
            if (match) {
                previews.push({
                    asin: match.asin,
                    sku: match.sku,
                    cost: pRow.productCost ?? 0,
                    currentCost: match.productCost,
                    status: "matched"
                });
            }
        });

        setPreviewData(previews);
        setStep("preview");
    };

    const handleConfirm = () => {
        if (!analysis || analysis.type === "empty") return;
        onPaste(text, "3-col", selectedStore?.id || undefined);
        reset();
    }

    const reset = () => {
        setOpen(false);
        setTimeout(() => {
            setStep("input");
            setText("");
            setAnalysis(null);
            setPreviewData([]);
            setSelectedStore(null);
        }, 300);
    }

    return (
        <Dialog open={open} onOpenChange={(val) => { if (!val) reset(); else setOpen(true); }}>
            <DialogTrigger asChild>
                <Button variant="outline" className="gap-2">
                    <ClipboardPaste className="h-4 w-4" />
                    Bulk Import Options
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
                <DialogHeader className="flex-row items-center gap-4 space-y-0">
                    {step === "preview" && (
                        <Button variant="ghost" size="icon" className="-ml-2 h-8 w-8" onClick={() => setStep("input")}>
                            <ArrowLeft className="h-4 w-4" />
                        </Button>
                    )}
                    <div className="flex-1">
                        <DialogTitle>{step === "input" ? "Import Product Costs" : "Preview Import"}</DialogTitle>
                        <DialogDescription>
                            {step === "input"
                                ? "Paste your ASIN/SKU and Cost data to bulk update product costs for the selected store. Format: ASIN, SKU, Cost (tab, comma or space separated)."
                                : `Review the ${previewData.length} changes that will be applied.`}
                        </DialogDescription>
                    </div>
                </DialogHeader>

                {step === "input" ? (
                    <div className="space-y-4 py-2">
                        {/* Store Selector */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Store</label>
                            <Popover open={storeOpen} onOpenChange={setStoreOpen}>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        className="w-full h-auto py-2.5 px-3 justify-between"
                                    >
                                        {selectedStore ? (
                                            <div className="flex items-center gap-3">
                                                <img
                                                    src={selectedStore.imageUrl}
                                                    alt={selectedStore.name}
                                                    className="w-8 h-8 rounded object-cover"
                                                />
                                                <div className="flex flex-col items-start">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="font-medium text-sm">{selectedStore.name}</span>
                                                        <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                                                            {selectedStore.countryCode}
                                                        </span>
                                                    </div>
                                                    <span className="text-xs text-muted-foreground">{selectedStore.marketplace}</span>
                                                </div>
                                            </div>
                                        ) : (
                                            <span className="text-muted-foreground">Select a store</span>
                                        )}
                                        <ChevronDown className="h-4 w-4 opacity-50 shrink-0" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                                    <Command>
                                        <CommandInput placeholder="Search store..." />
                                        <CommandList>
                                            <CommandEmpty>No store found.</CommandEmpty>
                                            <CommandGroup>
                                                {stores.map((store) => (
                                                    <CommandItem
                                                        key={store.id}
                                                        onSelect={() => handleStoreSelect(store)}
                                                        className="cursor-pointer py-2"
                                                    >
                                                        <div className="flex items-center gap-3 w-full">
                                                            <img
                                                                src={store.imageUrl}
                                                                alt={store.name}
                                                                className="w-8 h-8 rounded object-cover"
                                                            />
                                                            <div className="flex flex-col flex-1">
                                                                <div className="flex items-center gap-1.5">
                                                                    <span className="font-medium text-sm">{store.name}</span>
                                                                    <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                                                                        {store.countryCode}
                                                                    </span>
                                                                </div>
                                                                <span className="text-xs text-muted-foreground">{store.marketplace}</span>
                                                            </div>
                                                            <Check
                                                                className={cn(
                                                                    "h-4 w-4 shrink-0",
                                                                    selectedStore?.id === store.id ? "opacity-100" : "opacity-0"
                                                                )}
                                                            />
                                                        </div>
                                                    </CommandItem>
                                                ))}
                                            </CommandGroup>
                                        </CommandList>
                                    </Command>
                                </PopoverContent>
                            </Popover>
                        </div>

                        <div className="space-y-2">
                            <div className="flex justify-between items-center">
                                <label className="text-sm font-medium">Paste Data</label>
                                {analysis && (
                                    <Badge variant="default" className="gap-1 animate-in fade-in">
                                        {analysis.rows} rows detected
                                    </Badge>
                                )}
                            </div>
                            <Textarea
                                placeholder="Paste your data here..."
                                className="font-mono min-h-[150px]"
                                value={text}
                                onChange={(e) => handleChange(e.target.value)}
                            />
                            {analysis && (
                                <div className="text-sm text-muted-foreground flex items-center gap-2 bg-muted p-2 rounded">
                                    <Info className="h-4 w-4" />
                                    {analysis.preview}
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="flex-1 overflow-hidden border rounded-md relative bg-muted/10 min-h-[300px]">
                        <ScrollArea className="h-[300px] w-full">
                            <Table>
                                <TableHeader className="sticky top-0 bg-background z-10">
                                    <TableRow>
                                        <TableHead>ASIN</TableHead>
                                        <TableHead>SKU</TableHead>
                                        <TableHead className="text-right">New Cost</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {previewData.map((row, i) => (
                                        <TableRow key={i}>
                                            <TableCell className="font-mono text-xs text-muted-foreground">{row.asin}</TableCell>
                                            <TableCell className="text-sm">{row.sku}</TableCell>
                                            <TableCell className="text-right font-medium">
                                                <div className="flex items-center justify-end gap-2">
                                                    {row.currentCost !== undefined && row.currentCost !== null && row.currentCost !== row.cost && (
                                                        <>
                                                            <span className="text-muted-foreground line-through decoration-red-500/50 decoration-2">
                                                                ${row.currentCost.toFixed(2)}
                                                            </span>
                                                            <span className="text-muted-foreground text-xs">→</span>
                                                        </>
                                                    )}
                                                    <span className="text-green-600 font-bold">
                                                        ${row.cost.toFixed(2)}
                                                    </span>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {previewData.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={3} className="h-24 text-center">
                                                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                                                    <AlertCircle className="h-8 w-8" />
                                                    <p>No valid matches found to update.</p>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </ScrollArea>
                        <div className="p-2 border-t bg-muted/20 text-xs text-center text-muted-foreground">
                            Only showing matched rows that will be updated.
                        </div>
                    </div>
                )}

                <DialogFooter className="mt-2">
                    {step === "input" ? (
                        <>
                            <Button variant="outline" onClick={reset}>Cancel</Button>
                            <Button disabled={!analysis || analysis.type === "empty" || !text.trim() || !selectedStore} onClick={handlePreview}>
                                Preview Import
                            </Button>
                        </>
                    ) : (
                        <>
                            <Button variant="outline" onClick={reset}>Cancel</Button>
                            <Button onClick={handleConfirm} disabled={previewData.length === 0}>
                                Confirm Import
                            </Button>
                        </>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
