import { format as fmt, formatDistanceToNow, parseISO } from "date-fns";
import { id as localeId } from "date-fns/locale";

const nf = new Intl.NumberFormat("id-ID");
const pf = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const rf = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

export const formatNumber = (n: number): string => nf.format(n);
export const formatPercent = (n: number): string => `${pf.format(n)}%`;
export const formatRupiah = (n: number): string => rf.format(n);
export const formatDecimal = (n: number): string => pf.format(n);

export function formatDate(value: string | Date, pattern = "d MMMM yyyy"): string {
  const d = typeof value === "string" ? parseISO(value) : value;
  return fmt(d, pattern, { locale: localeId });
}

export function formatDateTime(value: string | Date): string {
  return formatDate(value, "d MMM yyyy, HH.mm");
}

export function formatRelative(value: string | Date): string {
  const d = typeof value === "string" ? parseISO(value) : value;
  return formatDistanceToNow(d, { addSuffix: true, locale: localeId });
}

/** Rasio siswa per guru, mis. 18,4 → "1:18,4". */
export function formatRatio(siswa: number, guru: number): string {
  if (guru <= 0) return "-";
  return `1:${pf.format(siswa / guru)}`;
}
