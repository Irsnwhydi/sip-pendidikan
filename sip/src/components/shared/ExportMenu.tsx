"use client";

import { Download, FileSpreadsheet, FileText, Printer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { exportToExcel, exportToPdf, printPage, type ExportColumn } from "@/lib/export";

/** Menu ekspor seragam (Excel, PDF, cetak). Logika ekspor tunggal di lib/export.ts. */
export function ExportMenu<T>({ rows, columns, fileName, title, landscape }: {
  rows: readonly T[]; columns: ExportColumn<T>[]; fileName: string; title: string; landscape?: boolean;
}) {
  const run = async (task: () => Promise<void> | void, ok: string) => {
    try { await task(); toast.success(ok); } catch { toast.error("Ekspor gagal", { description: "Coba ulangi beberapa saat lagi." }); }
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm"><Download /> Ekspor</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => run(() => exportToExcel(rows, columns, fileName, title), "Berkas Excel diunduh")}><FileSpreadsheet /> Excel (.xlsx)</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => run(() => exportToPdf(rows, columns, fileName, title, { landscape }), "Berkas PDF diunduh")}><FileText /> PDF</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => run(printPage, "Dialog cetak dibuka")}><Printer /> Cetak</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
