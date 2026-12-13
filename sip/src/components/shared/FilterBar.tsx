"use client";

import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface FilterField {
  key: string;
  label: string;
  options: readonly string[];
  allLabel?: string;
}

/** Bilah filter seragam: pencarian teks + dropdown dinamis. Nilai kosong = semua. */
export function FilterBar({ search, onSearch, searchPlaceholder = "Cari...", fields = [], values = {}, onChange, onReset }: {
  search?: string; onSearch?: (v: string) => void; searchPlaceholder?: string; fields?: FilterField[];
  values?: Record<string, string>; onChange?: (key: string, value: string) => void; onReset?: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
      {onSearch && (
        <div className="relative flex-1">
          <Label htmlFor="filter-search" className="sr-only">Pencarian</Label>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-600" aria-hidden="true" />
          <Input id="filter-search" value={search ?? ""} onChange={(e) => onSearch(e.target.value)} placeholder={searchPlaceholder} className="pl-9" />
        </div>
      )}
      {fields.map((f) => (
        <div key={f.key} className="space-y-1.5">
          <Label htmlFor={`filter-${f.key}`} className="text-xs text-muted-foreground">{f.label}</Label>
          <select
            id={`filter-${f.key}`} value={values[f.key] ?? ""} onChange={(e) => onChange?.(f.key, e.target.value)}
            className="flex h-10 w-full min-w-40 rounded-md border border-input bg-card px-3 text-sm"
          >
            <option value="">{f.allLabel ?? "Semua"}</option>
            {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
      ))}
      {onReset && <Button variant="ghost" onClick={onReset}><X /> Atur ulang</Button>}
    </div>
  );
}
