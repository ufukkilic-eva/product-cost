import React, { useMemo } from "react";
import { ArrowDown, ArrowUp, Check, Filter } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";

interface ColumnFilterContentProps {
    title: string;
    columnId: string;
    activeFilters: Record<string, string[]>;
    setActiveFilters: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
    facets: string[];
    onClose?: () => void;
    onSort: (direction: "asc" | "desc" | null) => void;
    sortDirection: "asc" | "desc" | null;
}

export function ColumnFilterContent({
    title,
    columnId,
    activeFilters,
    setActiveFilters,
    facets,
    onClose,
    onSort,
    sortDirection
}: ColumnFilterContentProps) {
    const currentFilters: string[] = activeFilters[columnId] || [];

    const handleSelect = (val: string) => {
        const next = currentFilters.includes(val)
            ? currentFilters.filter(c => c !== val)
            : [...currentFilters, val];

        setActiveFilters((prev: any) => {
            if (next.length === 0) {
                const { [columnId]: _, ...rest } = prev;
                return rest;
            }
            return { ...prev, [columnId]: next };
        });
    };

    const clearFilter = () => {
        setActiveFilters((prev: any) => {
            const { [columnId]: _, ...rest } = prev;
            return rest;
        });
    };

    return (
        <Command className="p-0">
            <CommandInput placeholder={`Filter ${title}...`} className="h-9" />
            <CommandList>
                <CommandEmpty>No results found.</CommandEmpty>

                <div className="p-1">
                    <p className="px-2 py-1.5 text-xs font-medium text-muted-foreground text-foreground/50">Sort</p>
                    <CommandGroup>
                        <CommandItem onSelect={() => onSort("asc")} className="justify-between">
                            <div className="flex items-center">
                                <ArrowUp className="mr-2 h-4 w-4 text-muted-foreground/70" />
                                <span>Ascending</span>
                            </div>
                            {sortDirection === "asc" && <Check className="h-4 w-4 text-primary" />}
                        </CommandItem>
                        <CommandItem onSelect={() => onSort("desc")} className="justify-between">
                            <div className="flex items-center">
                                <ArrowDown className="mr-2 h-4 w-4 text-muted-foreground/70" />
                                <span>Descending</span>
                            </div>
                            {sortDirection === "desc" && <Check className="h-4 w-4 text-primary" />}
                        </CommandItem>
                    </CommandGroup>
                </div>

                <CommandSeparator />

                <div className="p-1">
                    <p className="px-2 py-1.5 text-xs font-medium text-muted-foreground text-foreground/50">Filter</p>
                    <CommandGroup className="max-h-[220px] overflow-y-auto overflow-x-hidden custom-scrollbar">
                        {facets.map(option => {
                            const isSelected = currentFilters.includes(option);
                            return (
                                <CommandItem key={option} onSelect={() => handleSelect(option)}>
                                    <div
                                        className={cn(
                                            "mr-2 flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border border-primary",
                                            isSelected
                                                ? "bg-primary text-primary-foreground"
                                                : "opacity-50 [&_svg]:invisible"
                                        )}
                                    >
                                        <Check className={cn("h-4 w-4")} />
                                    </div>
                                    <span className="truncate">{option === "" ? "(Empty)" : option}</span>
                                </CommandItem>
                            )
                        })}
                    </CommandGroup>
                </div>

                {currentFilters.length > 0 && (
                    <>
                        <CommandSeparator />
                        <CommandGroup className="p-1">
                            <CommandItem
                                onSelect={clearFilter}
                                className="justify-center text-center font-medium text-destructive focus:text-destructive focus:bg-destructive/10"
                            >
                                Clear filters
                            </CommandItem>
                        </CommandGroup>
                    </>
                )}
            </CommandList>
        </Command>
    );
}
