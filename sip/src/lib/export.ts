/** Utilitas ekspor bersama (Excel, PDF, cetak). Pustaka dimuat dinamis agar tidak membebani bundel awal. */

export interface ExportColumn<T> {
  header: string;
  value: (row: T) => string | number;
}

export async function exportToExcel<T>(rows: readonly T[], columns: ExportColumn<T>[], fileName: string, sheetName = "Data"): Promise<void> {
  const XLSX = await import("xlsx");
  const data = rows.map((r) => Object.fromEntries(columns.map((c) => [c.header, c.value(r)])));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, `${fileName}.xlsx`);
}

export async function exportToPdf<T>(
  rows: readonly T[],
  columns: ExportColumn<T>[],
  fileName: string,
  title: string,
  options: { landscape?: boolean; footnote?: string } = {},
): Promise<void> {
  const [{ default: JsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc = new JsPDF({ orientation: options.landscape ? "landscape" : "portrait", unit: "mm", format: "a4" });
  doc.setFontSize(13);
  doc.text(title, 14, 16);
  doc.setFontSize(8);
  doc.text(options.footnote ?? "Sistem Informasi Perencanaan Pendidikan Kota Pontianak", 14, 21);
  autoTable(doc, {
    startY: 25,
    head: [columns.map((c) => c.header)],
    body: rows.map((r) => columns.map((c) => String(c.value(r)))),
    styles: { fontSize: 8, cellPadding: 1.5 },
    headStyles: { fillColor: [10, 107, 173] },
  });
  doc.save(`${fileName}.pdf`);
}

export function printPage(): void {
  window.print();
}
