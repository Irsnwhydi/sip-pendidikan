import { Loader2 } from "lucide-react";
import { Logo } from "@/components/layout/Logo";

/** Layar tunggu bermerek (logo + indikator) untuk pemeriksaan sesi singkat. */
export function BrandedLoader({ label = "Memeriksa sesi..." }: { label?: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4" role="status" aria-live="polite">
      <div className="flex w-full max-w-xs flex-col items-center gap-4 rounded-lg border border-white/70 bg-white/95 px-6 py-8 text-center shadow-lg">
        <Logo size={64} />
        <p className="flex items-center gap-2 text-sm font-medium text-primary"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />{label}</p>
      </div>
    </main>
  );
}
