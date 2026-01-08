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
    DialogClose,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { ClipboardPaste, Info, ArrowLeft, Table2, MousePointerClick, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ProductCostRow } from "@/lib/types";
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
import { Row } from "@tanstack/react-table";

interface BulkPasteDialogProps {
    onPaste: (text: string, mode: "3-col" | "1-col") => void;
    filteredRows: Row<ProductCostRow>[];
    allRows: ProductCostRow[];
}

export function BulkPasteDialog({ onPaste, filteredRows, allRows }: BulkPasteDialogProps) {
    const [open, setOpen] = useState(false);
    const [step, setStep] = useState<"input" | "preview">("input");
    const [text, setText] = useState("");
    const [analysis, setAnalysis] = useState<{ type: "empty" | "1-col" | "3-col", rows: number, preview: string } | null>(null);
    const [previewData, setPreviewData] = useState<{ asin: string, sku: string, cost: number, currentCost?: number | null, status: "matched" | "unmatched" }[]>([]);

    const analyzeText = (input: string) => {
        if (!input.trim()) {
            setAnalysis(null);
            return;
        }
        const lines = input.trim().split(/\r?\n/).filter(line => line.trim() !== "");
        if (lines.length === 0) return;

        const firstLine = lines[0];
        const separator = firstLine.includes("\t") ? "\t" : (firstLine.includes(",") ? "," : null);
        const parts = separator ? firstLine.split(separator) : [firstLine];
        const isMultiColumn = parts.length > 1;

        if (isMultiColumn) {
            setAnalysis({
                type: "3-col",
                rows: lines.length,
                preview: `Matching ${lines.length} rows by ASIN/SKU.`
            });
        } else {
            setAnalysis({
                type: "1-col",
                rows: lines.length,
                preview: `Applying to TOP ${Math.min(lines.length, filteredRows.length)} filtered rows.`
            });
        }
    };

    const handleChange = (val: string) => {
        setText(val);
        analyzeText(val);
    }

    const handlePreview = () => {
        if (!analysis || analysis.type === "empty") return;

        const lines = text.trim().split(/\r?\n/).filter(l => l.trim() !== "");
        const previews: typeof previewData = [];

        if (analysis.type === "3-col") {
            // 3-Col Logic
            const result = parseContent(text);
            result.rows.forEach(pRow => {
                const match = allRows.find(r => r.asin === pRow.asin || r.sku === pRow.sku);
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
        } else {
            // 1-Col Logic
            const costs = lines.map(line => {
                const cleaned = line.replace(/[$€£¥₺]/g, "").replace(/,/g, ".").trim();
                return parseFloat(cleaned);
            });

            for (let i = 0; i < Math.min(costs.length, filteredRows.length); i++) {
                const targetRow = filteredRows[i].original; // Already ProductCostRow
                const cost = costs[i];
                if (!isNaN(cost)) {
                    previews.push({
                        asin: targetRow.asin,
                        sku: targetRow.sku,
                        cost: cost,
                        currentCost: targetRow.productCost,
                        status: "matched"
                    });
                }
            }
        }
        setPreviewData(previews);
        setStep("preview");
    };

    const handleConfirm = () => {
        if (!analysis || analysis.type === "empty") return;
        onPaste(text, analysis.type);
        reset();
    }

    const reset = () => {
        setOpen(false);
        setTimeout(() => {
            setStep("input");
            setText("");
            setAnalysis(null);
            setPreviewData([]);
        }, 300);
    }

    return (
        <Dialog open={open} onOpenChange={(val) => { if (!val) reset(); else setOpen(true); }}>
            <DialogTrigger asChild>
                <Button className="gap-2">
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
                                ? "Choose how you want to update costs below."
                                : `Review the ${previewData.length} changes that will be applied.`}
                        </DialogDescription>
                    </div>
                </DialogHeader>

                {step === "input" ? (
                    <div className="space-y-4 py-2">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="border rounded-md p-4 bg-blue-50/50 border-blue-100 flex flex-col gap-2">
                                <div className="flex items-center gap-2 font-semibold text-blue-900">
                                    <Table2 className="h-4 w-4" />
                                    Option A: Smart Match
                                </div>
                                <p className="text-xs text-blue-700 leading-relaxed">
                                    Paste <strong>3 columns</strong> (ASIN, SKU, Cost). Matches globally.
                                </p>
                            </div>

                            <div className="border rounded-md p-4 bg-orange-50/50 border-orange-100 flex flex-col gap-2">
                                <div className="flex items-center gap-2 font-semibold text-orange-900">
                                    <MousePointerClick className="h-4 w-4" />
                                    Option B: Filter & Fill
                                </div>
                                <p className="text-xs text-orange-700 leading-relaxed">
                                    Paste <strong>1 column</strong> (Cost). Fills filtered visible rows.
                                </p>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <div className="flex justify-between items-center">
                                <label className="text-sm font-medium">Paste Data</label>
                                {analysis && (
                                    <Badge variant={analysis.type === "3-col" ? "default" : "secondary"} className="gap-1 animate-in fade-in">
                                        {analysis.type === "3-col" ? "Smart Match Detected" : "1-Column Detected"}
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
                            <Button disabled={!analysis || analysis.type === "empty"} onClick={handlePreview}>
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
