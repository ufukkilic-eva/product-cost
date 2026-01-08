import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

interface StatsSummaryProps {
    total: number;
    valid: number;
    missing: number;
}

export function StatsSummary({ total, valid, missing }: StatsSummaryProps) {
    return (
        <div className="flex items-center gap-4 text-sm bg-muted/30 p-2 rounded-lg border border-border/40 w-fit">
            <div className="flex items-center gap-2">
                <span className="text-muted-foreground font-medium">Total Products:</span>
                <span className="font-bold">{total}</span>
            </div>
            <Separator orientation="vertical" className="h-4" />
            <div className="flex items-center gap-2">
                <span className="text-muted-foreground font-medium">With Cost:</span>
                <Badge variant="secondary" className="bg-green-500/15 text-green-400 hover:bg-green-500/25 border-green-500/20">
                    {valid}
                </Badge>
            </div>
            <Separator orientation="vertical" className="h-4" />
            <div className="flex items-center gap-2">
                <span className="text-muted-foreground font-medium">Missing Cost:</span>
                <Badge variant="secondary" className="bg-red-500/15 text-red-400 hover:bg-red-500/25 border-red-500/20">
                    {missing}
                </Badge>
            </div>
        </div>
    );
}
