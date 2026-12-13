import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { ExportColumn } from "@/lib/export";

export interface ReportColumn<T> extends ExportColumn<T> {
  align?: "left" | "right" | "center";
  render?: (row: T) => React.ReactNode;
}

/** Tabel statis (tanpa paginasi) dengan baris total opsional. Dipakai rekap, laporan, dan analisis. */
export function ReportTable<T>({ columns, rows, total, caption, className }: { columns: ReportColumn<T>[]; rows: readonly T[]; total?: T; caption?: string; className?: string }) {
  const al = (a?: string) => (a === "right" ? "text-right tabular-nums" : a === "center" ? "text-center" : "");
  return (
    <div className={cn("rounded-lg border bg-card", className)}>
      <Table>
        {caption && <caption className="sr-only">{caption}</caption>}
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {columns.map((c) => <TableHead key={c.header} className={al(c.align)}>{c.header}</TableHead>)}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r, i) => (
            <TableRow key={i}>
              {columns.map((c) => <TableCell key={c.header} className={al(c.align)}>{c.render ? c.render(r) : c.value(r)}</TableCell>)}
            </TableRow>
          ))}
          {total && (
            <TableRow className="bg-neutral-50 font-semibold hover:bg-neutral-50">
              {columns.map((c) => <TableCell key={c.header} className={al(c.align)}>{c.render ? c.render(total) : c.value(total)}</TableCell>)}
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
