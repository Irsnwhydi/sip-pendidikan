import { cn } from "@/lib/utils";

/** Bilah progres dengan teks persentase (tidak hanya warna). */
export function Progress({ value, className, tone = "primary", label }: { value: number; className?: string; tone?: "primary" | "success" | "warning" | "danger"; label?: string }) {
  const v = Math.max(0, Math.min(100, value));
  const color = { primary: "bg-primary", success: "bg-success", warning: "bg-warning", danger: "bg-danger" }[tone];
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100} aria-label={label ?? "Progres"} className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-200">
        <div className={cn("h-full rounded-full", color)} style={{ width: `${v}%` }} />
      </div>
      <span className="w-10 text-right text-xs tabular-nums text-neutral-700">{Math.round(v)}%</span>
    </div>
  );
}
